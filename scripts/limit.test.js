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
  const { VERCEL } = process.env
  process.env.VERCEL = deployed ? '1' : '0'
  t.after(() => {
    app.close()
    if (VERCEL === undefined) delete process.env.VERCEL
    else process.env.VERCEL = VERCEL
  })
  const send = globalThis.fetch
  return (path, headers) => send('http://127.0.0.1:' + app.address().port + path, { headers })
}

test('hear and reply share 60 requests per minute while saved recordings stay free', async (t) => {
  const send = await server(t, false)
  const play = async (number) => {
    const take = await send('/api/speak?chapter=auto&question=' + number)
    assert.equal(take.status, 200)
    assert.equal(take.headers.get('content-type'), 'audio/mpeg')
    assert.ok((await take.arrayBuffer()).byteLength > 1000)
  }
  let clock = 120000
  t.mock.method(Date, 'now', () => clock)
  const upstream = t.mock.method(globalThis, 'fetch', () => assert.fail('Paid request'))
  for (const number of [1, 2, 3]) await play(number)
  for (let n = 0; n < 59; n++) {
    const response = await send(n % 2 ? '/api/hear' : '/api/reply')
    assert.equal(response.status, 405)
  }
  await play(1)
  const pair = await Promise.all([send('/api/hear'), send('/api/reply')])
  assert.deepEqual(pair.map((r) => r.status).sort(), [405, 429])
  for (const path of ['/api/hear', '/api/reply']) {
    const response = await send(path, { 'x-forwarded-for': '192.0.2.2', 'x-real-ip': '192.0.2.3' })
    assert.equal(response.status, 429)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.equal(response.headers.get('retry-after'), '60')
  }
  for (const number of [1, 2, 3]) await play(number)
  clock += 60000
  assert.equal((await send('/api/hear')).status, 405)
  assert.equal((await send('/api/reply')).status, 405)
  assert.equal(upstream.mock.callCount(), 0)
})

test('different visitor IPs get independent allowances on a warm function', async (t) => {
  const send = await server(t, true)
  t.mock.method(Date, 'now', () => 310000)
  const first = { 'x-real-ip': '192.0.2.1' }
  const second = { 'x-real-ip': '192.0.2.2' }
  for (let i = 0; i < 60; i++) assert.equal((await send('/api/hear', first)).status, 405)
  const denied = await send('/api/reply', { ...first, 'x-forwarded-for': second['x-real-ip'] })
  assert.equal(denied.status, 429)
  assert.equal(denied.headers.get('retry-after'), '50')
  assert.equal((await send('/api/reply', second)).status, 405)
})
