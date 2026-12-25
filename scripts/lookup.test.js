import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import find from '../api/find.js'
import translate from '../api/translate.js'
import choose from '../api/choose.js'
import embed from '../api/embed.js'
import line from '../api/line.js'
import book from '../content/book.json' with { type: 'json' }

async function serve(t, upstream) {
  const routes = new Map(
    Object.entries({ find, translate, embed, choose, line }).map(([id, fn]) => ['/api/' + id, fn]),
  )
  const server = createServer((req, res) => routes.get(req.url.split('?')[0])(req, res))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const send = globalThis.fetch
  const previous = process.env.SARVAM_API_KEY
  process.env.SARVAM_API_KEY = 'test'
  t.after(() => {
    server.close()
    if (previous === undefined) delete process.env.SARVAM_API_KEY
    else process.env.SARVAM_API_KEY = previous
  })
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(opts.headers['api-subscription-key'], 'test')
    assert.equal(opts.method, 'POST')
    const body = typeof opts.body === 'string' ? JSON.parse(opts.body) : opts.body
    const endpoint = new URL(url).pathname
    calls.push({ endpoint, body })
    return Response.json(upstream(endpoint, body))
  })
  const get = (path, init) =>
    send('http://127.0.0.1:' + server.address().port + '/api/' + path, init)
  const post = (path, body, type = 'application/json') =>
    get(path, {
      method: 'POST',
      headers: { 'Content-Type': type },
      body: type === 'application/json' ? JSON.stringify(body) : body,
    })
  return { get, post, calls }
}

test('find sends a whole phone recording, leaving language and keyterms unset', async (t) => {
  const { get, post, calls } = await serve(t, () => ({
    transcript: '  There is no hot water. ',
    request_id: 'not public',
  }))
  for (const [type, hex] of [
    ['audio/webm;codecs=opus', '1a45dfa3'],
    ['audio/mp4', '0000001866747970'],
  ]) {
    const data = Buffer.concat([Buffer.from(hex, 'hex'), Buffer.alloc(92)])
    const response = await post('find', data, type)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.deepEqual(await response.json(), { transcript: 'There is no hot water.' })
    const { endpoint, body } = calls.at(-1)
    assert.equal(endpoint, '/speech-to-text')
    assert.deepEqual([...body.keys()].sort(), ['file', 'mode', 'model'])
    assert.equal(body.get('mode'), 'translate')
    assert.equal(body.get('model'), 'saaras:v4')
    assert.deepEqual(Buffer.from(await body.get('file').arrayBuffer()), data)
  }
  assert.equal((await get('find')).status, 405)
  assert.equal((await post('find', Buffer.alloc(0), 'audio/webm')).status, 415)
  assert.equal((await post('find?language_code=kn-IN', '', 'audio/webm')).status, 400)
  assert.equal(calls.length, 2)
})

test('shared scripts use language ID, known scripts translate directly and English passes through', async (t) => {
  const { post, calls } = await serve(t, (endpoint, body) =>
    endpoint === '/text-lid'
      ? { language_code: body.input === 'Taxi' ? 'en-IN' : 'mr-IN' }
      : { translated_text: 'The tap is leaking.' },
  )
  assert.deepEqual(await (await post('translate', { text: 'नळ गळतोय' })).json(), {
    english: 'The tap is leaking.',
  })
  assert.deepEqual(calls[1], {
    endpoint: '/translate',
    body: {
      input: 'नळ गळतोय',
      model: 'sarvam-translate:v1',
      source_language_code: 'mr-IN',
      target_language_code: 'en-IN',
    },
  })
  await post('translate', { text: 'ನೀರು' })
  assert.equal(calls[2].body.source_language_code, 'kn-IN')
  assert.deepEqual(await (await post('translate', { text: 'Taxi' })).json(), { english: 'Taxi' })
  assert.equal(calls.length, 4)
})

test('a short English situation cannot expand into a paragraph of unrelated keywords', async (t) => {
  const { post } = await serve(t, (endpoint) =>
    endpoint === '/text-lid'
      ? { language_code: 'hi-IN' }
      : {
          translated_text:
            'Food poisoning is a condition. Here is a long description with unrelated words.',
        },
  )
  const text = 'food poisoning'
  assert.deepEqual(await (await post('translate', { text })).json(), { english: text })
})

test('Prism can only select a supplied book moment, and queries are bounded', async (t) => {
  let choice = 'line1'
  const { post, calls } = await serve(t, (endpoint) =>
    endpoint === '/v2/systemone'
      ? { answers: { situation: { choice } } }
      : { data: [{ embedding: Array(768).fill(0.1) }] },
  )
  const text = 'the driver wants more money',
    ids = ['auto-1', 'auto-2']
  for (const body of [
    { text, ids: ['nope', 'auto-1'] },
    { text, ids: ['auto-1', 'auto-1'] },
    { text, ids: [] },
    { text, ids, model: 'mine' },
  ]) {
    assert.equal((await post('choose', body)).status, 400)
  }
  for (const route of ['translate', 'embed']) {
    for (const body of [{ text: ' ' }, { text: 'a'.repeat(501) }, { text, source: 'en-IN' }])
      assert.equal((await post(route, body)).status, 400)
  }
  assert.equal(calls.length, 0)
  const res = await post('choose', { text, ids })
  assert.deepEqual(await res.json(), { id: 'auto-2' })
  assert.equal(res.headers.get('cache-control'), 'no-store')
  const { endpoint, body } = calls[0]
  assert.equal(endpoint, '/v2/systemone')
  assert.equal(body.model, 'sarvam-prism')
  assert.equal(body.state, text)
  assert.equal(body.questions.situation.type, 'choice')
  assert.deepEqual(Object.keys(body.questions.situation.criteria), ['line0', 'line1'])
  choice = 'line7'
  assert.equal((await post('choose', { text, ids })).status, 502)
  assert.equal((await (await post('embed', { text })).json()).vector.length, 768)
  assert.deepEqual(calls.at(-1), {
    endpoint: '/v2/embeddings',
    body: { model: 'embeddinggemma-2', input: ['task: search result | query: ' + text] },
  })
})

test('playback only accepts the learner’s exact numbered lines and caches successful audio', async (t) => {
  const fake = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(145)])
  const { get, calls } = await serve(t, () => ({ audios: [fake.toString('base64')] }))
  const url = 'line?chapter=auto&question=2'
  for (const path of [
    url + '&text=free',
    url + '&speaker=x',
    'line?chapter=auto&question=4',
    'line?chapter=other&question=1',
    'line?chapter=help&question=2',
    'line?chapter=help&question=1&text=free',
  ])
    assert.equal((await get(path)).status, 400)
  assert.equal(calls.length, 0)
  const a = await get(url)
  assert.equal(a.headers.get('content-type'), 'audio/mpeg')
  assert.match(a.headers.get('vercel-cdn-cache-control'), /public/)
  assert.deepEqual(Buffer.from(await a.arrayBuffer()), fake)
  assert.equal(calls[0].body.text, book.chapters[0].moments[1].you.kannada)
  assert.equal(calls[0].body.language_code, 'kn-IN')
  await get(url)
  await get('line?chapter=darshini&question=1')
  assert.equal(calls.length, 2)
  assert.equal(calls[1].body.text, book.chapters[1].moments[0].you.kannada)
  const help = 'line?chapter=help&question=1'
  assert.equal((await get(help)).status, 200)
  assert.equal((await get(help)).status, 200)
  assert.equal(calls.length, 3)
  assert.equal(calls[2].body.text, 'ಸ್ವಲ್ಪ ಹೆಲ್ಪ್ ಮಾಡಿ')
  assert.equal(calls[2].body.speaker, calls[0].body.speaker)
  assert.equal(calls[2].body.language_code, 'kn-IN')
})
