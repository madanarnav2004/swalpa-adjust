import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import test from 'node:test'
import speak from '../api/speak.js'
import hear from '../api/hear.js'
import reply from '../api/reply.js'

const routes = { '/api/hear': hear, '/api/reply': reply, '/api/speak': speak }
async function server(t, deployed) {
  const app = createServer((req, res) => routes[req.url.split('?')[0]](req, res))
  app.listen(0, '127.0.0.1')
  await once(app, 'listening')
  const { VERCEL, VERCEL_URL } = process.env
  process.env.VERCEL = deployed ? '1' : '0'
  process.env.VERCEL_URL = 'swalpa-test.vercel.app'
  t.after(() => {
    app.close()
    for (const [key, value] of Object.entries({ VERCEL, VERCEL_URL })) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  })
  const send = globalThis.fetch
  return (path, headers) => send('http://127.0.0.1:' + app.address().port + path, { headers })
}

test('one local limit covers all routes, refuses concurrent excess and resets each minute', async (t) => {
  const send = await server(t, false)
  const take = '/api/speak?chapter=auto&question=1'
  let clock = 120000
  t.mock.method(Date, 'now', () => clock)
  const upstream = t.mock.method(globalThis, 'fetch', () => assert.fail('Paid request'))
  for (let n = 0; n < 17; n++) {
    const response = await send(n % 2 ? '/api/hear' : '/api/reply')
    assert.equal(response.status, 405)
  }
  const pair = await Promise.all([send(take), send(take)])
  assert.deepEqual(pair.map((r) => r.status).sort(), [200, 429])
  for (const path of Object.keys(routes)) {
    const response = await send(path, { 'x-forwarded-for': '192.0.2.2', 'x-real-ip': '192.0.2.3' })
    assert.equal(response.status, 429)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.equal(response.headers.get('retry-after'), '60')
  }
  clock += 60000
  assert.equal((await send(take)).status, 200)
  assert.equal(upstream.mock.callCount(), 0)
})

test('Vercel uses the same IP rule across all three routes and stops on a failed check', async (t) => {
  const send = await server(t, true)
  let down = false
  const check = t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (down) throw new Error('Firewall unavailable')
    const ip = options.headers.get('x-real-ip')
    return new Response(null, { status: ip === '192.0.2.1' ? 429 : 204 })
  })
  for (const path of Object.keys(routes)) {
    const denied = await send(path, { 'x-real-ip': '192.0.2.1', 'x-forwarded-for': '192.0.2.7' })
    assert.equal(denied.status, 429)
    assert.equal(
      (await send(path, { 'x-real-ip': '192.0.2.2' })).status,
      path === '/api/speak' ? 400 : 405,
    )
  }
  assert.equal(check.mock.callCount(), 6)
  for (const {
    arguments: [url, options],
  } of check.mock.calls) {
    assert.equal(
      url,
      'https://swalpa-test.vercel.app/.well-known/vercel/rate-limit-api/swalpa-voice',
    )
    assert.equal(options.headers.get('x-real-ip'), options.headers.get('x-forwarded-for'))
  }
  down = true
  assert.equal((await send('/api/hear', { 'x-real-ip': '192.0.2.2' })).status, 503)
  assert.equal((await send('/api/reply')).status, 503)
})
