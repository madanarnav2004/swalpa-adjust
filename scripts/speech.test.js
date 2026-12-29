import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readdir, readFile } from 'node:fs/promises'
import book from '../content/book.json' with { type: 'json' }
import speak from '../api/speak.js'
import { take } from '../api/_lib/recording.js'
import tracks from '../web/audio/cast-levels.json' with { type: 'json' }

const chapter = book.chapters.find((c) => c.id === 'auto')
const url = '/api/speak?chapter=auto&question='
const request = globalThis.fetch

async function serve(t, handler = speak) {
  const server = createServer(handler)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  return (path, options) => request('http://127.0.0.1:' + server.address().port + path, options)
}

test('only GET for numbered lines in playable chapters can reach the speech service', async (t) => {
  const send = await serve(t)
  const upstream = t.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected synthesis'))
  for (const path of [
    '/api/speak',
    '/api/speak?text=hello',
    '/api/speak?chapter=landlord&question=4',
    '/api/speak?chapter=stag&question=4',
    ...[
      '',
      '0',
      '-1',
      '4',
      '01',
      '1.0',
      'hello',
      '1&text=hello',
      '1&question=2',
      '1&speaker=abc',
    ].map((n) => url + n),
  ]) {
    const response = await send(path)
    assert.equal(response.status, 400, path)
    assert.equal(response.headers.get('cache-control'), 'no-store')
  }
  const post = await send(url + 1, { method: 'POST', body: 'hello' })
  assert.equal(post.status, 405)
  assert.equal(post.headers.get('allow'), 'GET')
  assert.equal(upstream.mock.callCount(), 0)
})

test('Yashas takes survive a cold cache, with no paid requests or client key', async (t) => {
  const send = await serve(t)
  const upstream = t.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected synthesis'))
  const files = (await readdir('content/voices')).filter((f) => f.startsWith('auto-')).sort()
  assert.equal(files.length, chapter.moments.length)
  for (const [i, file] of files.entries()) {
    const response = await send(url + (i + 1))
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'audio/mpeg')
    assert.match(response.headers.get('vercel-cdn-cache-control'), /max-age=31536000/)
    const bytes = Buffer.from(await response.arrayBuffer())
    assert.deepEqual(bytes, await readFile('content/voices/' + file))
    assert.ok(bytes.length > 1000 && bytes.length < 50000)
  }
  assert.equal(upstream.mock.callCount(), 0)
})

test('each shared chapter has three local takes and matching mouth tracks without synthesis', async (t) => {
  const send = await serve(t)
  const upstream = t.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected synthesis'))
  for (const c of book.chapters.filter((c) => c.speaker && c.id !== 'auto')) {
    assert.equal(tracks[c.id].length, c.moments.length)
    for (const [i] of c.moments.entries()) {
      const response = await send('/api/speak?chapter=' + c.id + '&question=' + (i + 1))
      assert.equal(response.status, 200)
      const mp3 = await readFile('content/voices/' + take(c, i + 1).file)
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), mp3)
      assert.ok(tracks[c.id][i].some((level) => level > 0.5))
    }
  }
  assert.equal(upstream.mock.callCount(), 0)
})

test('a missing take uses Bulbul, retries failures and shares concurrent requests', async (t) => {
  const { default: cold } = await import('../api/speak.js?cold')
  const send = await serve(t, cold)
  // Look in a directory without recordings. Never use a live credential in a test.
  t.mock.method(process, 'cwd', () => import.meta.dirname)
  const previous = process.env.SARVAM_API_KEY
  process.env.SARVAM_API_KEY = 'test'
  t.after(() => {
    if (previous === undefined) delete process.env.SARVAM_API_KEY
    else process.env.SARVAM_API_KEY = previous
  })
  const bytes = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(201)])
  const replies = [new Response('unavailable', { status: 503 }), Response.json({ audios: ['bad'] })]
  const service = t.mock.method(globalThis, 'fetch', async (endpoint, options) => {
    assert.equal(endpoint, 'https://api.sarvam.ai/text-to-speech')
    assert.equal(options.method, 'POST')
    assert.equal(options.headers['api-subscription-key'], 'test')
    assert.deepEqual(JSON.parse(options.body), {
      text: chapter.moments[1].they.kannada,
      speaker: 'yashas_kn_sales',
      model: 'bulbul:v4-flash',
      language_code: 'kn-IN',
      output_audio_codec: 'mp3',
    })
    return replies.shift() || Response.json({ audios: [bytes.toString('base64')] })
  })
  for (let i = 0; i < 2; i++) {
    const response = await send(url + 2)
    assert.equal(response.status, 502)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.equal(await response.text(), '')
  }
  const results = await Promise.all([send(url + 2), send(url + 2)])
  for (const response of results) assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes)
  assert.equal(service.mock.callCount(), 3)
})

test('mouth follows decoded speech, closes in quiet gaps and finishes on ended', async (t) => {
  let clock, node
  const played = []
  class Context {
    constructor() {
      clock = this
    }
    state = 'running'
    currentTime = 3
    async decodeAudioData(path) {
      const samples = new Float32Array(160)
      samples.fill(0.5, 40, 80)
      samples.fill(0.15, 120)
      return { path, sampleRate: 1000, getChannelData: () => samples }
    }
    createBufferSource() {
      node = {
        connect() {},
        disconnect() {},
        stop() {},
        start() {
          played.push(this.buffer.path)
        },
      }
      return node
    }
  }
  globalThis.window = { AudioContext: Context }
  globalThis.document = { addEventListener() {} }
  t.after(() => {
    delete globalThis.window
    delete globalThis.document
  })
  const fetches = t.mock.method(globalThis, 'fetch', async (path) => ({
    ok: true,
    arrayBuffer: async () => String(path),
  }))
  const { speak } = await import('../web/voice.js?real')
  const tick = () => new Promise((r) => setImmediate(r))
  const line = speak(chapter, chapter.moments[0])
  await tick()
  assert.deepEqual(played, [url + 1])
  assert.equal(line.mouth(), 0)
  clock.currentTime += 0.04
  assert.ok(line.mouth() > 0.99)
  clock.currentTime += 0.04
  assert.ok(line.mouth() < 0.01)
  clock.currentTime += 0.04
  assert.ok(line.mouth() > 0.2 && line.mouth() < 0.6)
  node.onended()
  assert.equal(await line.finished, 'ended')
  assert.equal(line.mouth(), 0)
  for (const q of chapter.moments) {
    const replay = speak(chapter, q)
    await tick()
    replay.pause()
    assert.equal(await replay.finished, 'cancelled')
  }
  assert.equal(
    fetches.mock.calls.filter((c) => String(c.arguments[0]).startsWith('/api/')).length,
    3,
  )
})
