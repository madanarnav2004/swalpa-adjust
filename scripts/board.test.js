import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import test from 'node:test'
import { BlobPreconditionFailedError } from '@vercel/blob'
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
  // Give each server its own in-memory limit. All requests within a test
  // still share the same counter and exercise the actual route.
  const { default: board } = await import('../api/board.js?test=' + encodeURIComponent(t.name))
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

function point(data) {
  return { choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(data) } }] }
}

function parsed(blocks) {
  return { ...completed, documents: [{ ...completed, pages: [{ ...completed, blocks }] }] }
}

test('one anonymous JPEG, status polling, ordered table rows, one clear point and every line returned', async (t) => {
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
    if (path.endsWith('/completions')) {
      const { messages } = JSON.parse(body)
      assert.equal(messages[1].content, '1. ಇಡ್ಲಿ ₹30\n2. ಕಾಫಿ ₹20')
      return point({ main: 2, says: 'Idli and coffee menu', tip: 'Coffee is ₹20.' })
    }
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
    kannada: 'ಕಾಫಿ ₹20',
    roman: 'Kaafi ₹20',
    says: 'Idli and coffee menu',
    tip: 'Coffee is ₹20.',
    lines: [
      { kannada: 'ಇಡ್ಲಿ ₹30', roman: 'Idli ₹30', english: 'Idli ₹30' },
      { kannada: 'ಕಾಫಿ ₹20', roman: 'Kaafi ₹20', english: 'Coffee ₹20' },
    ],
    english: '',
    partial: false,
  })
  assert.deepEqual(calls, [
    '/doc-ai/v1/job/parse',
    '/doc-ai/v1/job/job-1/status',
    '/doc-ai/v1/job/job-1/results',
    '/translate',
    '/v2/chat/completions',
  ])
})

test('a bilingual limited-stop bus names both endpoints without guessing direction', async (t) => {
  const route = 'ಬಾಗೇಪಲ್ಲಿ ನಿಗದಿತ ನಿಲುಗಡೆ ಬೆಂಗಳೂರು'
  const notice = 'LIMITED STOP'
  const { post, calls } = await serve(t, (path, { body }) => {
    if (path.endsWith('/parse')) return { ...completed, job_id: 'bus' }
    if (path.endsWith('/results')) return parsed([{ text: route + '\n' + notice }])
    assert.equal(JSON.parse(body).input, route + '\n' + notice)
    return { translated_text: 'Limited Stop at Bagapalli, Bangalore' }
  })
  const result = await (await post()).json()
  assert.equal(result.says, 'Bagepalli – Bengaluru limited-stop bus')
  assert.equal(result.english, 'Limited Stop at Bagapalli, Bangalore')
  assert.deepEqual(result.lines.map((line) => line.kannada), [route, notice])
  assert.ok(!calls.includes('/v2/chat/completions'))
})

test('a bilingual menu uses item names and leaves ambiguous prices in the full text', async (t) => {
  const rows = ['Rate List', 'ಇಡ್ಲಿ', '16/-', 'Idly (1)', '22/-', 'ವಡೆ', 'Vade (1)', 'ಖಾರಾಭಾತ್', 'Khara Bath (1)']
  const { post, calls } = await serve(t, (path) => {
    if (path.endsWith('/parse')) return { ...completed, job_id: 'menu' }
    if (path.endsWith('/results')) return parsed([{ text: rows.join('\n') }])
    return { translated_text: 'Rate List\nIdly\n16/-\n22/-\nVade\nKhara Bath' }
  })
  const result = await (await post()).json()
  assert.equal(result.says, 'Idly, Vade and Khara Bath')
  assert.equal(result.kannada, 'ಇಡ್ಲಿ')
  assert.equal(result.tip, '')
  assert.deepEqual(result.lines.map((line) => line.kannada), rows)
  assert.ok(!calls.includes('/v2/chat/completions'))
})

test('a park rule keeps the proof with the owner and requires evidence for each dog accessory', async (t) => {
  const rows = [
    'Owners must carry a vaccination certificate for their dogs.',
    'Put a muzzle on your dog.',
    'The dog belt is optional.',
    'ಸಾಕು ನಾಯಿಗಳಿಗೆ ಕಡ್ಡಾಯವಾಗಿ ಲಸಿಕೆ',
    'ಹಾಕಿಸಿರುವ ಬಗ್ಗೆ ದೃಢೀಕರಣ ಪತ್ರವನ್ನು ಹೊಂದಿರಬೇಕು.',
    'ನಾಯಿಗಳ ಮುಖಕ್ಕೆ ಕಡ್ಡಾಯವಾಗಿ ಮುಖಗವಸನ್ನು ಹಾಕಿರಬೇಕು.',
  ]
  const { post, calls } = await serve(t, (path) => {
    if (path.endsWith('/parse')) return { ...completed, job_id: 'rules' }
    if (path.endsWith('/results')) return parsed([{ text: rows.join('\n') }])
    return { translated_text: 'Park rules' }
  })
  const result = await (await post()).json()
  assert.equal(result.kannada, rows[3])
  assert.equal(result.says, "Carry your dog's vaccination certificate.")
  assert.equal(result.tip, 'Use a muzzle on your dog.')
  assert.ok(!calls.includes('/v2/chat/completions'))
})

test('dog equipment gets clarified only for the summary, never in the full text', async (t) => {
  const rows = ['ನಿಯಮಗಳು', 'Use a mouth pad for your dog.', 'Hold the dog belt.']
  let messages, translated
  const { post } = await serve(t, (path, { body }) => {
    if (path.endsWith('/parse')) return { ...completed, job_id: 'park' }
    if (path.endsWith('/results')) return parsed([{ text: rows.join('\n') }])
    if (path.endsWith('/completions')) {
      messages = JSON.parse(body).messages
      return point({ main: 1, says: 'Muzzle and leash your dog', tip: '' })
    }
    translated = JSON.parse(body).input
    return { translated_text: 'Rules for dog owners' }
  })
  const result = await (await post()).json()
  assert.ok(!messages[0].content.includes(rows[0]))
  assert.match(messages[1].content, /2\. Use a muzzle on your dog\.\n3\. Hold the leash\./)
  assert.equal(translated, rows.join('\n'))
  assert.deepEqual(result.lines.map((line) => line.kannada), rows)
})

test('an invented price, Kannada script or a broken reply falls back to the translation', async (t) => {
  const drafts = [
    { main: 1, says: 'Coffee for 99 rupees', tip: '' },
    { main: 1, says: 'ಕಾಫಿ shop', tip: '' },
    { main: 1 },
    null,
  ]
  const { post } = await serve(t, (path) => {
    if (path.endsWith('/parse')) return { ...completed, job_id: 'id' }
    if (path.endsWith('/results'))
      return parsed([{ reading_order: 1, text: '# ಕಾಫಿ ₹೨೦\n# ಕಾಫಿ ₹೨೦\n---' }])
    if (path.endsWith('/completions')) return point(drafts.shift())
    return { translated_text: 'Coffee ₹20' }
  })
  for (let n = 0; n < 4; n++) {
    const data = await (await post()).json()
    assert.equal(data.says, 'Coffee ₹20')
    assert.equal(data.tip, '')
    assert.equal(data.lines.length, 1)
  }
})

test('the point survives a failed translation, and a wrong number in the tip is dropped', async (t) => {
  const { post } = await serve(t, (path) => {
    if (path.endsWith('/parse')) return { ...completed, job_id: 'id' }
    if (path.endsWith('/results'))
      return parsed([
        { reading_order: 1, text: 'ವಾಹನ ನಿಲುಗಡೆ ನಿಷೇಧ' },
        { reading_order: 2, text: '98xx', confidence: 0.3 },
      ])
    if (path.endsWith('/completions'))
      return point({ main: 9, says: 'No parking', tip: 'The fine is 500 rupees.' })
    throw new Error('down')
  })
  const data = await (await post()).json()
  assert.equal(data.kannada, 'ವಾಹನ ನಿಲುಗಡೆ ನಿಷೇಧ')
  assert.equal(data.says, 'No parking')
  assert.equal(data.tip, '')
  assert.equal(data.partial, true)
  assert.equal(data.lines[0].english, '')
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
