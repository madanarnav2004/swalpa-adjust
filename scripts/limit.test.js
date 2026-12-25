import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import test from 'node:test'
import speak from '../api/speak.js'
import hear from '../api/hear.js'
import reply from '../api/reply.js'
import find from '../api/find.js'
import translate from '../api/translate.js'
import choose from '../api/choose.js'
import embed from '../api/embed.js'
import line from '../api/line.js'

const routes = {
  '/api/hear': hear,
  '/api/reply': reply,
  '/api/speak': speak,
  '/api/translate': translate,
  '/api/find': find,
  '/api/choose': choose,
  '/api/embed': embed,
  '/api/line': line,
}
const limited = Object.keys(routes).filter((path) => path !== '/api/speak')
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

test('practice and lookup share 60 requests per minute while saved driver recordings stay free', async (t) => {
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
    const route = limited[n % limited.length]
    const response = await send(route)
    assert.equal(response.status, route === '/api/line' ? 400 : 405)
  }
  await play(1)
  const pair = await Promise.all([send('/api/hear'), send('/api/reply')])
  assert.deepEqual(pair.map((r) => r.status).sort(), [405, 429])
  for (const path of limited) {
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
