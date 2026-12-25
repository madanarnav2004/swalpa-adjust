import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import test from 'node:test'
import { BlobPreconditionFailedError } from '@vercel/blob'
import board from '../api/board.js'
import { reservePhoto } from '../api/_lib/board-limit.js'
import { romanize } from '../api/_lib/roman.js'

const jpeg = Buffer.concat([
  Buffer.from('ffd8ffe0', 'hex'),
  Buffer.alloc(80),
  Buffer.from('ffd9', 'hex'),
])
const completed = { status: 'completed' }

function setting(t, name, value) {
  const previous = process.env[name]
  process.env[name] = value
  t.after(() => {
    if (previous === undefined) delete process.env[name]
    else process.env[name] = previous
  })
}

async function serve(t, upstream) {
  setting(t, 'VERCEL', '0')
  setting(t, 'SARVAM_API_KEY', 'test')
  const app = createServer(board)
  app.listen(0, '127.0.0.1')
  await once(app, 'listening')
  t.after(() => app.close())
  const send = globalThis.fetch
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(opts.headers['api-subscription-key'], 'test')
    const path = new URL(url).pathname
    calls.push(path)
    return Response.json(await upstream(path, opts))
  })
  const post = (body = jpeg, headers = {}) =>
    send('http://127.0.0.1:' + app.address().port + '/api/board', {
      method: 'POST',
      body,
      headers: { 'content-type': 'image/jpeg', ...headers },
    })
  return { post, calls }
}

function parsed(blocks) {
  return { ...completed, documents: [{ ...completed, pages: [{ ...completed, blocks }] }] }
}

test('one anonymous JPEG, status polling, ordered table rows, and only the three readings returned', async (t) => {
  const { post, calls } = await serve(t, (path, { body }) => {
    if (path.endsWith('/parse')) {
      assert.equal(body.get('language'), 'kn-IN')
      assert.equal(body.get('file').name, 'board.jpg')
      assert.equal(body.get('file').type, 'image/jpeg')
      return { job_id: 'job-1', status: 'pending' }
    }
    if (path.endsWith('/status')) return completed
    if (path.endsWith('/results'))
      return parsed([
        { reading_order: 3, layout_tag: 'image', text: 'ಬಸ್' },
        { reading_order: 2, text: '<table><tr><td>ಕಾಫಿ</td><td>₹20</td></tr></table>' },
        { reading_order: 1, text: 'ಇಡ್ಲಿ ₹30' },
      ])
    assert.deepEqual(JSON.parse(body), {
      input: 'ಇಡ್ಲಿ ₹30\nಕಾಫಿ ₹20',
      model: 'sarvam-translate:v1',
      source_language_code: 'kn-IN',
      target_language_code: 'en-IN',
    })
    return { translated_text: 'Idli ₹30\nCoffee ₹20', request_id: 'private' }
  })
  const result = await post()
  assert.equal(result.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await result.json(), {
    kannada: 'ಇಡ್ಲಿ ₹30\nಕಾಫಿ ₹20',
    roman: 'Idli ₹30\nKaafi ₹20',
    english: 'Idli ₹30\nCoffee ₹20',
  })
  assert.deepEqual(calls, [
    '/doc-ai/v1/job/parse',
    '/doc-ai/v1/job/job-1/status',
    '/doc-ai/v1/job/job-1/results',
    '/translate',
  ])
})

test('blank, uncertain, non-Kannada and partial jobs never reach translation', async (t) => {
  const results = [
    parsed([]),
    parsed([{ text: 'ಬಸ್', confidence: 0.22 }]),
    parsed([{ text: 'Bus stop' }]),
    { ...parsed([{ text: 'ಬಸ್' }]), status: 'partially_completed' },
  ]
  const { post, calls } = await serve(t, (path) =>
    path.endsWith('/parse') ? { ...completed, job_id: 'id' } : results.pop(),
  )
  for (let i = 0; i < 4; i++) assert.equal((await post()).status, 422)
  assert.ok(!calls.includes('/translate'))
})

test('rejects invalid uploads and stops the eleventh request independently of voice', async (t) => {
  let now = 180000
  t.mock.method(Date, 'now', () => now)
  const { post, calls } = await serve(t, () => assert.fail())
  for (let n = 0; n < 10; n++)
    assert.equal((await post('invalid', { 'x-real-ip': '192.0.2.' + n })).status, 415)
  const limit = await post()
  assert.equal(limit.status, 429)
  assert.equal(limit.headers.get('retry-after'), '60')
  now += 60000
  assert.equal((await post(jpeg, { 'sec-fetch-site': 'cross-site' })).status, 403)
  assert.equal((await post(Buffer.alloc(4194305))).status, 413)
  assert.equal(calls.length, 0)
})

test('racing instances reserve ten shared slots, keeping only opaque keys and counts', async (t) => {
  setting(t, 'BOARD_LIMIT_SALT', 'test')
  const saved = new Map()
  const store = {
    async get(key) {
      const count = saved.get(key)
      return count && { stream: count, blob: { etag: count } }
    },
    async put(key, count, options) {
      assert.match(key, /^limits\/[a-f0-9]{64}$/)
      assert.match(count, /^(?:[1-9]|10)$/)
      assert.equal(options.access, 'private')
      assert.equal(options.ttlDays, 1)
      if (saved.get(key) !== options.ifMatch) throw new BlobPreconditionFailedError()
      saved.set(key, count)
    },
  }
  const send = (ip = '192.0.2.1', now = 1000) => reservePhoto(ip, now, undefined, store)
  const results = await Promise.all(Array.from({ length: 12 }, () => send()))
  assert.equal(results.filter(Boolean).length, 10)
  assert.equal(await send(), false)
  assert.equal(await send('192.0.2.2'), true)
  assert.equal(await send(undefined, 61000), true)
})

test('Roman reading preserves joined letters, vowel lengths, numbers and line breaks', () => {
  assert.equal(romanize('ಮೆಜೆಸ್ಟಿಕ್\nಬಸ್ ನಿಲ್ದಾಣ'), 'Mejestik\nBas nildaana')
  assert.equal(romanize('ಬೆಳಕು ಪುಸ್ತಕ ಮಳಿಗೆ'), 'Belaku pustaka malige')
  assert.equal(romanize('ವಾಹನ ನಿಲುಗಡೆ ನಿಷೇಧ'), 'Vaahana nilugade nishēdha')
  assert.equal(romanize('ದೋಸೆ ₹೫೦'), 'Dōse ₹50')
})

test('the 20 second deadline also aborts a stalled Parse request', async (t) => {
  const pending = Promise.withResolvers()
  const { post } = await serve(t, (_, { signal }) => {
    pending.resolve(signal)
    return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)))
  })
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 300000 })
  const response = post()
  const signal = await pending.promise
  t.mock.timers.tick(19999)
  assert.equal(signal.aborted, false)
  t.mock.timers.tick(1)
  assert.equal(signal.aborted, true)
  assert.equal((await response).status, 504)
})
