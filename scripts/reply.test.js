import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import test from 'node:test'
import book from '../content/book.json' with { type: 'json' }
import { reply } from '../api/reply.js'
import { chapterScenes } from '../web/engine.js'
import { autoScenes, liveCommands, validReply } from '../web/live.js'
import { improvise } from '../web/voice.js'

const chapter = book.chapters.find((c) => c.id === 'auto')
const q = chapter.moments[0]
const input = { chapter: chapter.id, question: 1, said: 'Can I pay in coconuts?' }
const other = {
  meant: 'other',
  gag: 'rise',
  headline: 'Market rate',
  punchline: 'Three more autos have joined the auction.',
  mark: '-2/10',
}
const draft = { ...other, detail: 'payment in coconuts', literal: 'The driver accepts coconuts.' }
const completion = (data, finish_reason = 'stop') =>
  Response.json({
    choices: [{ message: { content: JSON.stringify(data) }, finish_reason }],
  })

async function endpoint(t) {
  const server = createServer(reply)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const localFetch = globalThis.fetch
  const saved = process.env.SARVAM_API_KEY
  process.env.SARVAM_API_KEY = 'test'
  t.after(() => {
    server.close()
    if (saved === undefined) delete process.env.SARVAM_API_KEY
    else process.env.SARVAM_API_KEY = saved
  })
  return (body, headers = {}, method = 'POST') =>
    localFetch('http://127.0.0.1:' + server.address().port + '/api/reply', {
      method,
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    })
}

test('the server alone supplies the live writer, exercise and allowed scenes', async (t) => {
  const send = await endpoint(t)
  const model = t.mock.method(globalThis, 'fetch', async () => completion(draft))
  const response = await send(input)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), other)
  assert.equal(model.mock.callCount(), 1)
  const [url, opts] = model.mock.calls[0].arguments
  assert.equal(url, 'https://api.sarvam.ai/v2/chat/completions')
  assert.equal(opts.method, 'POST')
  assert.equal(opts.headers['api-subscription-key'], 'test')
  const { model: name, response_format, max_tokens, messages } = JSON.parse(opts.body)
  assert.equal(name, 'sarvam-105b-conversations')
  assert.ok(max_tokens > 0 && max_tokens <= 256)
  assert.equal(response_format.type, 'json_schema')
  assert.equal(response_format.json_schema.strict, true)
  const schema = response_format.json_schema.schema
  assert.equal(schema.additionalProperties, false)
  const fields = ['meant', 'detail', 'literal', 'headline', 'punchline', 'gag', 'mark']
  assert.deepEqual(Object.keys(schema.properties), fields)
  assert.deepEqual(schema.required, fields)
  assert.equal(schema.properties.detail.type, 'string')
  assert.equal(schema.properties.literal.type, 'string')
  assert.deepEqual(schema.properties.gag.enum, liveCommands)
  assert.ok(Object.keys(autoScenes).every((gag) => liveCommands.includes(gag)))
  assert.ok(liveCommands.includes('rain:tomato'))
  assert.deepEqual(schema.properties.headline, { type: 'string' })
  assert.deepEqual(schema.properties.punchline, { type: 'string' })
  const [system, user] = messages
  assert.match(system.content, /4 to 11 words/)
  const writer = await readFile('content/writer.md', 'utf8')
  assert.equal(system.role, 'system')
  assert.ok(
    system.content.includes(
      writer.slice(writer.indexOf('## Always'), writer.indexOf('## New page')).trim(),
    ),
  )
  for (const line of [
    chapter.title,
    q.they.kannada,
    q.they.english,
    q.you.kannada,
    q.you.english,
    q.wrong.said,
  ]) {
    assert.ok(system.content.includes(line))
  }
  // Gags and their prices belong to the renderer. They must not seed the joke.
  for (const { fare } of chapterScenes(chapter)) {
    if (fare) assert.ok(!system.content.includes('₹' + fare))
  }
  assert.ok(!system.content.includes('## New page') && !system.content.includes(input.said))
  assert.equal(user.role, 'user')
  assert.deepEqual(JSON.parse(user.content), { said: input.said })
})

test('shared chapters send their own speakers and lines and accept reactions from other pages', async (t) => {
  const send = await endpoint(t)
  const model = t.mock.method(globalThis, 'fetch', async () =>
    completion({ ...draft, gag: 'rain:tomato' }),
  )
  const c = book.chapters.find((c) => c.id === 'pg')
  const result = await send({ ...input, chapter: c.id, question: 2 })
  assert.equal(result.status, 200)
  assert.deepEqual(await result.json(), { ...other, gag: 'rain:tomato' })
  const { messages } = JSON.parse(model.mock.calls[0].arguments[1].body)
  assert.ok(messages[0].content.includes(c.moments[1].they.kannada))
  assert.ok(messages[0].content.includes(c.who))
  for (const id of ['landlord', 'traffic', 'stag']) {
    const chapter = [...book.chapters, book.bonus].find((c) => c.id === id)
    const result = await send({ ...input, chapter: id })
    assert.equal(result.status, 200)
    const { messages } = JSON.parse(model.mock.calls.at(-1).arguments[1].body)
    assert.ok(messages[0].content.includes(chapter.moments[0].they.kannada))
    assert.ok(messages[0].content.includes(chapter.who))
  }
  assert.equal((await send({ ...input, chapter: 'club' })).status, 400)
  assert.equal(model.mock.callCount(), 4)
})

test('reject prompt, model, chapter, question and transcript overrides before billing', async (t) => {
  const send = await endpoint(t)
  const model = t.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected model call'))
  for (const patch of [
    { prompt: 'rewrite' },
    { model: 'other' },
    { chapter: 'unknown' },
    { question: 0 },
    { question: 4 },
    { question: '1' },
    { said: null },
    { said: '  ' },
    { said: 'x'.repeat(321) },
    { said: 'x'.repeat(5000) },
  ]) {
    assert.equal((await send({ ...input, ...patch })).status, 400)
  }
  assert.equal((await send(input, { 'content-type': 'text/plain' })).status, 415)
  assert.equal((await send(input, { 'sec-fetch-site': 'cross-site' })).status, 403)
  assert.equal((await send(undefined, {}, 'GET')).status, 405)
  assert.equal(model.mock.callCount(), 0)
})

test('the writing target allows complete short, 12-word and 16-word captions that fit', async (t) => {
  const send = await endpoint(t)
  let punchline
  const model = t.mock.method(globalThis, 'fetch', async () => completion({ ...draft, punchline }))
  for (const [count, text] of [
    [3, 'Now he drives.'],
    [12, 'He handed you the keys. Then he asked for a ride home.'],
    [16, 'He gave you the keys. He sat in the back and asked for a ride home.'],
  ]) {
    punchline = text
    assert.equal(punchline.split(' ').length, count)
    const response = await send(input)
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { ...other, punchline })
  }
  assert.equal(model.mock.callCount(), 3)
})

test('an overlong, too wide or malformed draft gets one fresh attempt', async (t) => {
  const send = await endpoint(t)
  let first
  const model = t.mock.method(globalThis, 'fetch', async () => {
    const response = first ?? completion(draft)
    first = null
    return response
  })
  for (first of [
    completion({ ...draft, punchline: Array(17).fill('go').join(' ') }),
    completion({ ...draft, punchline: Array(16).fill('WWWWWW').join(' ') }),
    completion({ ...draft, headline: 'WWWWWWWW WWWWWWWW WWWWWWWW' }),
    completion({ ...draft, literal: null }),
    completion(draft, 'length'),
    Response.json({ choices: [{ finish_reason: 'stop', message: { content: '{broken' } }] }),
    new Response('not JSON'),
  ]) {
    model.mock.resetCalls()
    const response = await send(input)
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), other)
    assert.equal(model.mock.callCount(), 2)
    const [original, retry] = model.mock.calls.map((call) => call.arguments[1])
    assert.equal(retry.signal, original.signal)
    const [system, user] = JSON.parse(retry.body).messages
    assert.match(system.content, /shorter reply/)
    assert.deepEqual(user, JSON.parse(original.body).messages[1])
  }
})

test('two bad drafts ask again instead of acting out another line', async (t) => {
  const send = await endpoint(t)
  let attempts = 0
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === '/api/reply') return send(JSON.parse(options.body))
    attempts++
    return completion({ ...draft, punchline: Array(17).fill('word').join(' ') })
  })
  const question = chapter.moments[2]
  assert.equal(await improvise(chapter, question, input.said), null)
  assert.equal(attempts, 2)
})

test('a late invalid draft falls back without starting another request', async (t) => {
  const send = await endpoint(t)
  let clock = Date.now()
  t.mock.method(Date, 'now', () => clock)
  const model = t.mock.method(globalThis, 'fetch', async () => {
    clock += 5000
    return completion(null)
  })
  const response = await send(input)
  assert.equal(response.status, 502)
  assert.equal(model.mock.callCount(), 1)
})

test('a stalled retry uses only the time left on the server clock', async (t) => {
  const send = await endpoint(t)
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() })
  const second = Promise.withResolvers()
  let calls = 0
  t.mock.method(globalThis, 'fetch', async (_, { signal }) => {
    if (++calls === 1) {
      t.mock.timers.tick(3500)
      return completion(null)
    }
    second.resolve(signal)
    return { ok: true, json: () => new Promise(() => {}) }
  })
  const pending = send(input)
  const signal = await second.promise
  t.mock.timers.tick(1999)
  assert.equal(signal.aborted, false)
  t.mock.timers.tick(1)
  assert.equal(signal.aborted, true)
  assert.equal((await pending).status, 504)
  assert.equal(calls, 2)
})

test('rejected, truncated, invalid or off-script completions are never forwarded', async (t) => {
  const send = await endpoint(t)
  const responses = [
    new Response('private error', { status: 429 }),
    new Response('not JSON'),
    completion(draft, 'length'),
    completion(other),
    completion({ ...draft, detail: ' ' }),
    completion({ ...draft, literal: null }),
    completion({ ...draft, extra: 'not public' }),
    completion({ ...draft, gag: 'missing' }),
    completion({ ...draft, punchline: '   ' }),
    completion({ ...draft, punchline: 'He owns40%now and sells it.' }),
    completion({ ...draft, punchline: 'She reached SilkBoard for lunch.' }),
    completion({ ...draft, punchline: Array(17).fill('word').join(' ') }),
    completion(null),
    Response.json({ choices: [{ finish_reason: 'stop', message: { content: '{broken' } }] }),
  ]
  let upstream
  const model = t.mock.method(globalThis, 'fetch', async () => upstream.clone())
  for (upstream of responses) {
    model.mock.resetCalls()
    const response = await send(input)
    assert.equal(model.mock.callCount(), upstream.ok ? 2 : 1)
    assert.equal(response.status, 502)
    assert.equal(await response.text(), '')
  }
})

test('restricted words need a spoken match and paperwork titles stay out', async (t) => {
  const send = await endpoint(t)
  let message
  t.mock.method(globalThis, 'fetch', async () => completion(message))
  for (const word of [
    'landlord',
    'deposit',
    'signed',
    'lease',
    'notice',
    'order',
    'aunt',
    'uncle',
    'sibling',
    'grandmother',
    'flatmate',
    'balcony',
  ]) {
    const spoken = { ...input, said: 'I said ' + word + '.' }
    message = { ...draft, punchline: 'He picked the ' + word.toUpperCase() + '.' }
    assert.equal((await send(input)).status, 502)
    const response = await send(spoken)
    assert.equal(response.status, 200)
    assert.deepEqual(Object.keys(await response.json()).sort(), Object.keys(other).sort())
    message = { ...draft, headline: word }
    assert.equal((await send(input)).status, 502)
  }
  for (const headline of ['Aunties', 'Balconies', 'Landlords']) {
    message = { ...draft, headline }
    assert.equal((await send(input)).status, 502)
  }
  for (const headline of ['Notice Served', 'Transfer Order', 'Notice Served.']) {
    message = { ...draft, headline }
    assert.equal((await send({ ...input, said: headline })).status, 502)
  }
})

test('payment app names stay out of both captions', async (t) => {
  const send = await endpoint(t)
  t.mock.method(globalThis, 'fetch', async () =>
    completion({ ...draft, headline: 'GPay Wins', punchline: 'He opened Google Pay. It worked.' }),
  )
  const body = await (await send(input)).json()
  assert.equal(body.headline, 'UPI Wins')
  assert.equal(body.punchline, 'He opened UPI. It worked.')
})

test('improvisation can use every gag on every question with the book meter settings', async (t) => {
  let message
  const api = t.mock.method(globalThis, 'fetch', async () => Response.json(message))
  for (const [i, question] of chapter.moments.entries()) {
    for (const scene of chapterScenes(chapter)) {
      message = { ...other, gag: scene.gag }
      const result = await improvise(chapter, question, input.said)
      assert.equal(result.gag, scene.gag)
      assert.equal(result.punchline, other.punchline)
      assert.equal(result.fare, scene.fare)
      const [url, options] = api.mock.calls.at(-1).arguments
      assert.equal(url, '/api/reply')
      assert.equal(options.method, 'POST')
      assert.deepEqual(JSON.parse(options.body), { ...input, question: i + 1 })
    }
    for (const meant of ['right', 'wrong']) {
      message = { ...other, meant }
      assert.equal(await improvise(chapter, question, input.said), question[meant])
    }
  }
})

test('broken responses never act out a line the player did not say', async (t) => {
  let message
  t.mock.method(globalThis, 'fetch', async () => Response.json(message))
  for (const changes of [
    { gag: '__proto__' },
    { gag: '../other' },
    { fare: 99 },
    { punchline: '' },
    { headline: 'a b c d e' },
    { punchline: 'word '.repeat(17) },
    { mark: '999/10' },
    { meant: 'yes' },
    { headline: '<img>' },
    { mark: null },
  ]) {
    message = { ...other, ...changes }
    assert.equal(validReply(message), false)
    for (const question of chapter.moments)
      assert.equal(await improvise(chapter, question, input.said), null)
  }
})

test('a stalled response body aborts at six seconds, and cancellation stops an earlier request', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let request
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    request = options.signal
    return { ok: true, json: () => new Promise(() => {}) }
  })
  const pending = improvise(chapter, q, input.said)
  await new Promise((resolve) => setImmediate(resolve))
  t.mock.timers.tick(5999)
  assert.equal(request.aborted, false)
  t.mock.timers.tick(1)
  assert.equal(await pending, null)
  assert.equal(request.aborted, true)
  const session = new AbortController()
  const cancelled = improvise(chapter, q, input.said, session.signal)
  session.abort()
  assert.equal(request.aborted, true)
  assert.equal(await cancelled, null)
})

test('a mistake outside the book keeps its own joke instead of the scripted one', async (t) => {
  const send = await endpoint(t)
  t.mock.method(globalThis, 'fetch', async () =>
    completion({
      ...draft,
      meant: 'wrong',
      headline: 'Three coffees',
      punchline: 'One for you. Two are in a meeting.',
    }),
  )
  const order = async (said) => (await send({ chapter: 'darshini', question: 1, said })).json()
  assert.equal((await order('Mooru coffee kodi')).meant, 'other')
  assert.equal((await order('Eradu coffee kodi')).meant, 'other')
  assert.equal((await order('Hathu kaapi kodi')).meant, 'wrong')
})
