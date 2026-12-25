import assert from 'node:assert/strict'
import test from 'node:test'
import book from '../content/book.json' with { type: 'json' }
import vectors from '../content/search.json' with { type: 'json' }
import { makeIndex, search, translate } from '../web/search.js'

const index = makeIndex(book)
test('all 20 chapters and 60 learner lines have matching search documents', () => {
  assert.equal(book.parts.length, 4)
  assert.equal(book.chapters.length, 20)
  assert.equal(index.entries.length, 60)
  assert.deepEqual(
    index.entries.map((x) => x.id),
    Object.keys(vectors),
  )
  for (const { id, q } of index.entries) {
    assert.ok(q.you.kannada && q.you.roman && q.you.english)
    assert.equal(atob(vectors[id]).length, 768)
  }
})
test('strong English matches need no network or translation', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected request'))
  const text = 'The auto driver wants 300'
  assert.equal(await translate(index, text), text)
  const hits = await search(index, text)
  assert.equal(hits[0].id, 'auto-2')
  assert.equal(fetch.mock.callCount(), 0)
})
test('the English output of the ten language samples finds the intended page locally', () => {
  for (const [text, id] of [
    ['The auto driver is asking for ₹300.', 'auto-2'],
    ["The house owner is asking for 10 months' rent.", 'landlord-2'],
    ['I want a coffee.', 'darshini-1'],
    ['There is not enough room inside the bus.', 'bus-1'],
    ['Hot water is not coming in our bathroom.', 'pg-2'],
    ['Water is dripping from the tap.', 'plumber-1'],
    ['How many rupees for 1 kg of tomatoes?', 'veg-1'],
    ['The taxi driver says to cancel the trip.', 'cab-3'],
    ['The traffic police asked for my license.', 'cop-1'],
    ['What is the score of the cricket match?', 'cricket-2'],
  ])
    assert.equal(index.rank(text)[0].entry.id, id, text)
})
test('non-English scripts and romanised input go through translation before lookup', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ english: 'I want a coffee.' }),
  )
  for (const input of ['ನನಗೆ ಒಂದು ಕಾಫಿ ಬೇಕು.', 'mujhe ek coffee chahiye']) {
    const text = await translate(index, input)
    assert.equal((await search(index, text))[0].id, 'darshini-1')
    const [url, options] = mock.mock.calls.at(-1).arguments
    assert.equal(url, '/api/translate')
    assert.deepEqual(JSON.parse(options.body), { text: input })
  }
  assert.equal(mock.mock.callCount(), 2)
})
test('Prism gets only a close shortlist and can move a close second to the top', async (t) => {
  const text = 'I am stuck in traffic and late'
  const ranked = index.rank(text)
  const mock = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ id: ranked[1].entry.id }),
  )
  const hits = await search(index, text)
  assert.equal(hits[0].id, ranked[1].entry.id)
  assert.equal(hits[1].id, ranked[0].entry.id)
  const [url, options] = mock.mock.calls[0].arguments
  assert.equal(url, '/api/choose')
  const data = JSON.parse(options.body)
  assert.deepEqual(data, { text, ids: [ranked[0].entry.id, ranked[1].entry.id] })
})
test('a missing, malformed, out-of-list or rate-limited choice keeps the top match', async (t) => {
  let limited = false
  const text = 'I am stuck in traffic and late'
  const top = index.rank(text)[0].entry
  for (const reply of [
    () => Promise.reject(),
    () => new Response('invalid'),
    () => Response.json({ id: 'wedding-2' }),
    () => new Response(null, { status: 429 }),
  ]) {
    const mock = t.mock.method(globalThis, 'fetch', reply)
    const hits = await search(index, text, {
      onLimit: () => {
        limited = true
      },
    })
    assert.equal(hits[0].id, top.id)
    mock.mock.restore()
  }
  assert.ok(limited)
})
test('a slow tie-breaker is cancelled and the first result survives a hung response', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const mock = t.mock.method(globalThis, 'fetch', () => new Promise(() => {}))
  const text = 'I am stuck in traffic and late'
  const result = search(index, text)
  t.mock.timers.tick(1500)
  assert.equal((await result)[0].id, index.rank(text)[0].entry.id)
  assert.ok(mock.mock.calls[0].arguments[1].signal.aborted)
})
test('a semantic query is compared with the stored vectors in the browser', async (t) => {
  const vector = Array.from(atob(vectors['bus-2']), (c) => c.charCodeAt(0) - 128)
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({ vector }))
  const hits = await search(index, 'transit')
  assert.equal(hits[0].id, 'bus-2')
  const [url, options] = mock.mock.calls[0].arguments
  assert.equal(url, '/api/embed')
  assert.deepEqual(JSON.parse(options.body), { text: 'transit' })
})
