import test from 'node:test'
import assert from 'node:assert/strict'
import book from '../content/book.json' with { type: 'json' }
import { autoLink, reportShare, sendReport } from '../web/share.js'
import { quality } from '../web/quality.js'
import { cleanView } from '../web/visits.js'
import { hear } from '../web/voice.js'

const origin = 'https://game.example'
globalThis.location = { origin, search: '?play=auto&fbclid=private', hash: '#private' }
const card = reportShare(book.ui, [
  { id: 'right', said: 'private answer' },
  { id: 'other', said: 'private transcript', outcome: { punchline: 'private' } },
  { id: 'right' },
])

function phone(t, values) {
  for (const [key, value] of Object.entries(values)) {
    Object.defineProperty(navigator, key, { configurable: true, value })
    t.after(() => {
      delete navigator[key]
    })
  }
}

test('the native share sheet gets a score and a clean deep link only', async (t) => {
  const share = t.mock.fn()
  phone(t, { share })
  assert.equal(autoLink(), origin + '/?play=auto')
  assert.equal(await sendReport(card), 'sent')
  assert.deepEqual(share.mock.calls[0].arguments, [
    {
      title: book.ui.title,
      text: 'I got 2 out of 3 in Auto Basics. Your turn to argue with the autowala.',
      url: origin + '/?play=auto',
    },
  ])
})

test('a blocked share copies the score and link, cancelling leaves the clipboard alone', async (t) => {
  const writeText = t.mock.fn()
  let error = 'NotAllowedError'
  phone(t, {
    share: async () => {
      throw new DOMException('share', error)
    },
    clipboard: { writeText },
  })
  assert.equal(await sendReport(card), 'copied')
  assert.deepEqual(writeText.mock.calls[0].arguments, [card.text + '\n' + card.url])
  error = 'AbortError'
  assert.equal(await sendReport(card), 'cancelled')
  assert.equal(writeText.mock.callCount(), 1)
})

test('without either phone API the link and score can still be selected', async (t) => {
  phone(t, { share: undefined, clipboard: undefined })
  const field = { hidden: true, focus() {}, select() {}, setSelectionRange: t.mock.fn() }
  assert.equal(await sendReport(card, field), 'manual')
  assert.equal(field.hidden, false)
  assert.equal(field.value, card.text + '\n' + card.url)
  assert.deepEqual(field.setSelectionRange.mock.calls[0].arguments, [0, field.value.length])
})

test('only the three fixed page counts can pass, without any user content', () => {
  for (const path of ['/', '/auto', '/auto/report']) {
    assert.deepEqual(
      cleanView({
        type: 'pageview',
        url: origin + path + '?text=private#private',
        data: 'private',
      }),
      { type: 'pageview', url: origin + path },
    )
  }
  assert.equal(cleanView({ type: 'event', name: 'private' }), null)
  assert.equal(cleanView({ type: 'pageview', url: origin + '/private' }), null)
})

test('a missing microphone signals a switch to taps before any upload', async (t) => {
  const onUnavailable = t.mock.fn()
  const upload = t.mock.method(globalThis, 'fetch', () => {
    throw Error('unexpected upload')
  })
  const auto = book.chapters.find((c) => c.id === 'auto')
  assert.equal(await hear(auto, auto.moments[0], { onUnavailable }), null)
  assert.equal(onUnavailable.mock.callCount(), 1)
  assert.equal(upload.mock.callCount(), 0)
})

test('slow 4G starts in Lite including when only the first module timing is available', () => {
  const params = new URLSearchParams()
  assert.equal(quality({ connection: { effectiveType: '4g', downlink: 1.6 } }, params).stills, true)
  assert.equal(quality({ connection: { effectiveType: '3g' } }, params).stills, true)
  const timing = { responseStart: 100, responseEnd: 525, encodedBodySize: 85000 }
  assert.equal(quality({}, params, timing).stills, true)
  assert.equal(quality({}, params, { ...timing, responseEnd: 170 }).stills, false)
  assert.equal(quality({ connection: { effectiveType: '4g', downlink: 9 } }, params).stills, false)
})

test('a fast transfer beats a low initial estimate, a cache hit does not', () => {
  const params = new URLSearchParams()
  const device = { connection: { effectiveType: '4g', downlink: 1.6 } }
  const fast = { responseStart: 100, responseEnd: 128, encodedBodySize: 87709, transferSize: 88009 }
  assert.equal(quality(device, params, fast).stills, false)
  assert.equal(quality(device, params, { ...fast, transferSize: 0 }).stills, true)
  device.connection.saveData = true
  assert.equal(quality(device, params, fast).stills, true)
})
