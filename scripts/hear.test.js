import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import book from '../content/book.json' with { type: 'json' }
import { matchReply, settle } from '../web/match.js'
import hear from '../api/hear.js'

const c = book.chapters.find((ch) => ch.id === 'auto')
const match = (i, said) => matchReply(c, c.moments[i], said)?.id

test('the book selects all ten outcomes from a transcript or silence', () => {
  for (const [i, q] of c.moments.entries()) {
    assert.equal(match(i, q.you.roman), 'right')
    assert.equal(match(i, q.wrong.said), 'wrong')
    assert.equal(match(i, q.english.said), 'english')
    assert.equal(matchReply(c, q, '  ').outcome, c.silence)
    assert.equal(match(i, 'please take me to the station'), undefined)
  }
})
test('the contrasting word outranks a shared place or phrase', () => {
  for (const word of ['barthira', 'bartira', 'bartheera', 'barthīra'])
    assert.equal(match(0, 'Koramangala ' + word), 'right')
  for (const word of ['beda', 'beDa', 'bēḍa', 'bedaa'])
    assert.equal(match(0, 'Koramangala ' + word), 'wrong')
  assert.equal(match(0, 'koramangala beda barthira'), undefined)
  assert.equal(match(0, 'Koramangla?'), 'english')
  assert.equal(match(1, 'Jasti aaythu guru'), 'right')
  assert.equal(match(1, 'Jasti madi guru'), 'wrong')
  assert.equal(match(1, 'Jaasti guru'), undefined)
  assert.equal(match(1, 'But the app says noora nalavattu rupees.'), 'english')
  assert.equal(match(1, 'But the app says one forty'), 'english')
  assert.equal(match(0, 'Koramangala barteera?'), 'right')
  assert.equal(match(2, 'Swalpa kami madi'), 'right')
  assert.equal(match(2, 'Swalpa dance madi'), 'wrong')
  assert.equal(match(2, 'Swalpa maadi'), undefined)
  assert.equal(match(2, 'Fine, I will walk.'), 'english')
})
test('spoken quantities keep one coffee separate from ten and another from no more', () => {
  const answer = (id, said) => {
    const page = book.chapters.find((chapter) => chapter.id === id)
    return matchReply(page, page.moments[0], said)?.id
  }
  assert.equal(answer('darshini', 'Ondu coffee kodi.'), 'right')
  assert.equal(answer('darshini', 'Hattu coffee kodi.'), 'wrong')
  assert.equal(answer('darshini', 'Coffee kodi'), undefined)
  assert.equal(answer('pg', 'Innondu kodi.'), 'right')
  assert.equal(answer('pg', 'Innondu beda.'), 'wrong')
})

test('a shared haaki can sound like hockey without changing how much to serve', () => {
  const wedding = book.chapters.find((chapter) => chapter.id === 'wedding')
  const serve = (said) => matchReply(wedding, wedding.moments[0], said)?.id
  assert.equal(serve('Innu hockey.'), 'wrong')
  assert.equal(serve('Swalpa hockey'), 'right')
  assert.equal(serve('Hockey'), undefined)
  assert.equal(serve('Swalpa innu hockey'), undefined)
  assert.equal(serve('Innu hockey match'), undefined)
  assert.equal(match(2, 'Swalpa hockey'), undefined)
})

test('preserve one-letter contrasts even between similar words', () => {
  const q = { ...c.moments[0], you: { roman: 'idu namde' }, wrong: { said: 'idu nimde' } }
  assert.equal(matchReply(c, q, 'idu nimde').id, 'wrong')
  assert.equal(matchReply(c, q, 'idu namde').id, 'right')
  assert.equal(matchReply(c, q, 'idu nemde'), null)
  const cricket = book.chapters.find((chapter) => chapter.id === 'cricket')
  assert.equal(matchReply(cricket, cricket.moments[0], 'Ee sala cup nimmade.').id, 'wrong')
  assert.equal(matchReply(cricket, cricket.moments[0], 'Ee sala cup namde.').id, 'right')
})

test('POST only, limited audio, book keyterms, no transcript caching or credential leakage', async (t) => {
  const server = createServer(hear)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const send = globalThis.fetch
  const key = process.env.SARVAM_API_KEY
  process.env.SARVAM_API_KEY = 'test'
  t.after(() => {
    server.close()
    if (key === undefined) delete process.env.SARVAM_API_KEY
    else process.env.SARVAM_API_KEY = key
  })
  const root = 'http://127.0.0.1:' + server.address().port + '/api/hear?chapter=auto&question='
  const post = (type, data, n = 1) =>
    send(root + n, { method: 'POST', headers: { 'Content-Type': type }, body: data })
  const upstream = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ transcript: '  Koramangala beda ', request_id: 'private' }),
  )
  assert.equal((await send(root + 1)).status, 405)
  assert.equal((await post('text/plain', 'test')).status, 415)
  assert.equal((await post('audio/webm', Buffer.alloc(512))).status, 415)
  assert.equal((await post('audio/mp4', Buffer.alloc(530000))).status, 413)
  assert.equal((await post('audio/webm', '', 4)).status, 400)
  assert.equal((await post('audio/webm', '', '1&keyterms=extra')).status, 400)
  assert.equal(upstream.mock.callCount(), 0)
  for (const [i, [type, hex]] of [
    ['audio/webm;codecs=opus', '1a45dfa3'],
    ['audio/mp4; codecs=mp4a.40.2', '0000001866747970'],
    ['audio/ogg', '4f676753'],
  ].entries()) {
    const data = Buffer.concat([Buffer.from(hex, 'hex'), Buffer.alloc(100)])
    const r = await post(type, data, i + 1)
    assert.equal(r.status, 200)
    assert.equal(r.headers.get('cache-control'), 'no-store')
    assert.deepEqual(await r.json(), { transcript: 'Koramangala beda' })
    const calls = upstream.mock.calls.slice(i * 2).map((call) => call.arguments)
    const [url, opts] = calls.find(([, options]) => options.body.has('keyterms'))
    const plain = calls.find(([, options]) => !options.body.has('keyterms'))[1].body
    assert.equal(plain.get('model'), 'saaras:v4')
    assert.equal(plain.get('language_code'), 'kn-IN')
    assert.equal(plain.get('mode'), 'translit')
    assert.deepEqual(Buffer.from(await plain.get('file').arrayBuffer()), data)
    assert.equal(url, 'https://api.sarvam.ai/speech-to-text')
    assert.equal(opts.headers['api-subscription-key'], 'test')
    const terms = [
      ['Koramangala barthira', 'Koramangala beda'],
      ['Jaasti aaytu guru', 'Jaasti maadi guru'],
      ['Swalpa kammi maadi', 'Swalpa dance maadi'],
    ]
    assert.equal(opts.body.get('model'), 'saaras:v4')
    assert.equal(opts.body.get('language_code'), 'kn-IN')
    assert.equal(opts.body.get('mode'), 'translit')
    assert.deepEqual(opts.body.getAll('keyterms'), [JSON.stringify(terms[i])])
    assert.deepEqual(Buffer.from(await opts.body.get('file').arrayBuffer()), data)
  }
  // Each answer is heard twice: with the two lines, and without any hint.
  assert.equal(upstream.mock.callCount(), 6)
  for (const [id, terms] of [
    ['pg', ['Innond kodi', 'Innond beda']],
    ['landlord', ['Family aamele barthare', 'Family beda']],
    ['traffic', ['Aidu nimisha', 'Aidu varsha']],
  ]) {
    const extra = await send(root.replace('chapter=auto', 'chapter=' + id) + '1', {
      method: 'POST',
      headers: { 'Content-Type': 'audio/webm' },
      body: Buffer.concat([Buffer.from('1a45dfa3', 'hex'), Buffer.alloc(100)]),
    })
    assert.equal(extra.status, 200)
    const sent = upstream.mock.calls
      .slice(-2)
      .map((call) => call.arguments[1].body.get('keyterms'))
      .find(Boolean)
    assert.deepEqual(JSON.parse(sent), terms)
  }
})

const page = (id) => book.chapters.find((ch) => ch.id === id)
const heard = (id, i, guided, plain) => settle(page(id), page(id).moments[i], guided, plain)

test('a hint never turns something else into a scripted answer', () => {
  // The first hearing knows the two lines and bends towards them.
  assert.equal(heard('darshini', 0, 'Hattu coffee kodi', 'Mooru coffee kodi'), 'Mooru coffee kodi')
  assert.equal(heard('darshini', 0, 'Ond coffee kodi', 'Eradu tea kodi'), 'Eradu tea kodi')
  assert.equal(heard('auto', 2, 'Swalpa dance maadi', 'Swalpa jaasti maadi'), 'Swalpa jaasti maadi')
  assert.equal(heard('auto', 0, 'Koramangala beda', 'Indiranagar hogi'), 'Indiranagar hogi')
  assert.equal(
    heard('landlord', 1, 'Aaru tingalu saaku', 'Mooru tingalu saaku'),
    'Mooru tingalu saaku',
  )
  assert.equal(heard('auto', 0, 'Koramangala barthira', 'Koramangala?'), 'Koramangala?')
})
test('a rough second hearing does not cost the player a scripted answer', () => {
  for (const [id, i, guided, plain] of [
    ['darshini', 0, 'Ond coffee kodi', 'And coffee kodi'],
    ['darshini', 0, 'Hattu coffee kodi', 'Hathu kaapi kodi'],
    ['auto', 0, 'Koramangala barthira', 'Kormangla bartira'],
    ['auto', 2, 'Swalpa kammi maadi', 'Swalpa kami madi'],
    ['cricket', 0, 'Ee sala cup namde', 'I sala cup namdhe'],
    ['wedding', 0, 'Innu haaki', 'Innu hockey'],
    ['traffic', 0, 'Aidu nimisha', 'Idu nimisha'],
  ])
    assert.equal(heard(id, i, guided, plain), guided)
  // The two hearings disagree about which line it was. Trust the one that knows both.
  assert.equal(heard('cricket', 0, 'Ee sala cup nimde', 'Ee sala cup namde'), 'Ee sala cup nimde')
})
test('one missing hearing falls back to the other', () => {
  assert.equal(heard('auto', 0, 'Koramangala beda', null), 'Koramangala beda')
  assert.equal(heard('auto', 0, null, 'Koramangala beda'), 'Koramangala beda')
  assert.equal(heard('auto', 0, '', ''), '')
})
test('a different number is never the scripted number', () => {
  const pick = (id, i, said) => matchReply(page(id), page(id).moments[i], said)?.id
  assert.equal(pick('landlord', 1, 'Aidu tingalu saaku'), undefined)
  assert.equal(pick('pg', 2, 'Mooru jana iddare'), undefined)
  assert.equal(pick('landlord', 1, 'Aaru tingalu saaku'), 'right')
  assert.equal(pick('pg', 2, 'Naalku jana iddare'), 'right')
})
test('every scripted line survives two identical hearings', () => {
  for (const ch of book.chapters)
    for (const q of ch.moments)
      for (const [id, said] of [
        ['right', q.you.roman],
        ['wrong', q.wrong.said],
        ['english', q.english.said],
      ])
        assert.equal(matchReply(ch, q, settle(ch, q, said, said))?.id, id, ch.id + ': ' + said)
})

test('a joined question and an opposite turn are both heard as said', () => {
  const pick = (id, i, said) => matchReply(page(id), page(id).moments[i], said)?.id
  assert.equal(pick('rent', 2, 'Ellide?'), 'right')
  assert.equal(pick('delivery', 1, 'Edagade tirugi.'), undefined)
  assert.equal(pick('delivery', 1, 'Balagade tirugi'), 'right')
  assert.equal(pick('delivery', 1, 'Balgade thirugi'), 'right')
  assert.equal(heard('delivery', 1, 'Balagade tirugi', 'Edagade tirugi'), 'Edagade tirugi')
})
