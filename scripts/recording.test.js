import test from 'node:test'
import assert from 'node:assert/strict'
import book from '../content/book.json' with { type: 'json' }

const chapter = book.chapters.find((c) => c.id === 'auto')

// Exercise hear() and the real recorder timers with controlled microphone levels.
async function microphone(
  t,
  { permission, missingStop, empty, upload, onLimit, onUnavailable, stalled } = {},
) {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] })
  let level = 0,
    active = false,
    uploads = 0,
    finish
  class Context {
    state = stalled ? 'interrupted' : 'running'
    async resume() {}
    createMediaStreamSource() {
      return { connect() {}, disconnect() {} }
    }
    createAnalyser() {
      return { getFloatTimeDomainData: (samples) => samples.fill(level), disconnect() {} }
    }
  }
  class Recorder {
    start() {
      this.state = 'recording'
      active = true
    }
    stop() {
      this.state = 'inactive'
      active = false
      if (missingStop) return
      this.ondataavailable({ data: new Blob(empty ? [] : ['clip'], { type: 'audio/webm' }) })
      this.onstop()
    }
  }
  globalThis.window = { AudioContext: Context, MediaRecorder: Recorder }
  globalThis.MediaRecorder = Recorder
  globalThis.document = { addEventListener() {} }
  const stream = {
    active: true,
    getTracks: () => [
      {
        stop() {
          stream.active = false
        },
      },
    ],
  }
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: {
      getUserMedia: async () => {
        await permission
        return stream
      },
    },
  })
  t.after(() => {
    delete globalThis.window
    delete globalThis.MediaRecorder
    delete globalThis.document
    delete navigator.mediaDevices
  })
  t.mock.method(globalThis, 'fetch', async (_, opts) => {
    if (opts.method !== 'POST') return { ok: false }
    uploads++
    if (upload) return upload(opts.signal)
    return { ok: true, json: async () => ({ transcript: 'answer' }) }
  })
  const { hear } = await import('../web/voice.js?recording=' + encodeURIComponent(t.name))
  const session = new AbortController()
  const result = hear(chapter, chapter.moments[0], {
    signal: session.signal,
    onLimit,
    onUnavailable,
    state(name, stop) {
      if (name === 'listening') finish = stop
    },
  })
  await new Promise((resolve) => setImmediate(resolve))
  if (!permission) assert.ok(active)
  return {
    result,
    stream,
    cancel: () => session.abort(),
    uploads: () => uploads,
    advance(ms, rms) {
      level = rms
      t.mock.timers.tick(ms)
    },
    finish,
    listening() {
      assert.ok(active)
    },
    async ended(speech) {
      assert.equal(active, false)
      assert.equal(await result, speech ? 'answer' : '')
      assert.equal(uploads, speech ? 1 : 0)
      assert.equal(stream.active, false)
    },
  }
}

test('a late start cancels the five-second wait and gets a full pause to think', async (t) => {
  const mic = await microphone(t)
  mic.advance(4800, 0)
  mic.listening()
  mic.advance(600, 0.08)
  mic.advance(1399, 0)
  mic.listening()
  mic.advance(1, 0)
  await mic.ended(true)
})

test('steady street noise and a single spike time out at five seconds without upload', async (t) => {
  const mic = await microphone(t)
  mic.advance(1600, 0.05)
  mic.advance(40, 0.19)
  mic.advance(3359, 0.054)
  mic.listening()
  mic.advance(1, 0.05)
  await mic.ended(false)
})

test('speech over a noisy road stops after the road becomes audible again', async (t) => {
  const mic = await microphone(t)
  mic.advance(1400, 0.05)
  mic.advance(480, 0.12)
  mic.advance(520, 0.052)
  mic.advance(360, 0.11)
  mic.advance(1399, 0.05)
  mic.listening()
  mic.advance(1, 0.05)
  await mic.ended(true)
})

test('a late start still gets eight seconds of continuous speech', async (t) => {
  const mic = await microphone(t)
  mic.advance(4000, 0.02)
  // Two loud frames start the turn.
  mic.advance(80, 0.12)
  mic.advance(7999, 0.12)
  mic.listening()
  mic.advance(1, 0.12)
  await mic.ended(true)
})

test('a second tap sends the recording immediately', async (t) => {
  const mic = await microphone(t)
  mic.advance(400, 0.001)
  mic.advance(400, 0.08)
  mic.finish()
  mic.finish()
  await mic.ended(true)
})

test('a mic refusal signals the tap choice immediately without sending a clip', async (t) => {
  const grant = Promise.withResolvers()
  const onUnavailable = t.mock.fn()
  const mic = await microphone(t, { permission: grant.promise, onUnavailable })
  grant.reject(new DOMException('mic denied', 'NotAllowedError'))
  assert.equal(await mic.result, null)
  assert.equal(onUnavailable.mock.callCount(), 1)
  assert.equal(mic.uploads(), 0)
})

test('an unanswered permission sheet times out and a late grant is released', async (t) => {
  const grant = Promise.withResolvers()
  const mic = await microphone(t, { permission: grant.promise })
  mic.advance(8000, 0)
  assert.equal(await mic.result, null)
  grant.resolve()
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(mic.stream.active, false)
  assert.equal(mic.uploads(), 0)
})

for (const problem of ['empty', 'missingStop']) {
  test(problem + ' recorder response releases the mic without scoring silence', async (t) => {
    const mic = await microphone(t, { [problem]: true })
    mic.advance(5000, 0)
    mic.advance(1000, 0)
    assert.equal(await mic.result, null)
    assert.equal(mic.stream.active, false)
    assert.equal(mic.uploads(), 0)
  })
}

test('locking during speech discards the unfinished answer', async (t) => {
  const mic = await microphone(t)
  mic.advance(400, 0)
  mic.advance(400, 0.08)
  mic.cancel()
  assert.equal(await mic.result, null)
  assert.equal(mic.stream.active, false)
  assert.equal(mic.uploads(), 0)
})

test('a hanging transcription body releases the player after nine seconds', async (t) => {
  let signal
  const mic = await microphone(t, {
    upload: (request) => {
      signal = request
      return { ok: true, json: () => new Promise(() => {}) }
    },
  })
  mic.advance(400, 0)
  mic.advance(400, 0.08)
  mic.finish()
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(mic.stream.active, false)
  mic.advance(8999, 0)
  assert.equal(signal.aborted, false)
  mic.advance(1, 0)
  assert.equal(await mic.result, null)
  assert.equal(signal.aborted, true)
  assert.equal(mic.uploads(), 1)
})

test('a limited recording asks for taps, without treating the player as silent', async (t) => {
  let limited = 0
  const mic = await microphone(t, {
    upload: () => new Response(null, { status: 429 }),
    onLimit: () => limited++,
  })
  mic.advance(400, 0)
  mic.advance(400, 0.08)
  mic.finish()
  assert.equal(await mic.result, null)
  assert.equal(limited, 1)
  assert.equal(mic.uploads(), 1)
})

test('an answer given before the mic settles still counts', async (t) => {
  const mic = await microphone(t)
  mic.advance(880, 0.09)
  mic.advance(80, 0.002)
  mic.advance(1399, 0.002)
  mic.listening()
  mic.advance(1, 0.002)
  await mic.ended(true)
})

test('real speech from the first frame is heard through its own pauses', async (t) => {
  const mic = await microphone(t)
  for (const rms of [0.08, 0.11, 0.06, 0.02, 0.07, 0.12, 0.05, 0.01, 0.08, 0.09])
    mic.advance(80, rms)
  mic.listening()
  mic.advance(1600, 0.004)
  await mic.ended(true)
})

test('a quiet room is still silence', async (t) => {
  const mic = await microphone(t)
  mic.advance(5000, 0.002)
  await mic.ended(false)
})

test('tapping to finish sends a voice the meter missed', async (t) => {
  const mic = await microphone(t)
  mic.advance(1200, 0.002)
  mic.finish()
  await mic.ended(true)
})

test('a dead level meter sends the recording instead of calling it silence', async (t) => {
  const mic = await microphone(t)
  mic.advance(5000, 0)
  await mic.ended(true)
})

test('a phone that keeps Web Audio paused still records', async (t) => {
  const mic = await microphone(t, { stalled: true })
  mic.advance(4999, 0)
  mic.listening()
  mic.advance(1, 0)
  await mic.ended(true)
})

test('a learner can stop between words without losing the rest', async (t) => {
  const mic = await microphone(t)
  mic.advance(400, 0.004)
  mic.advance(480, 0.09)
  mic.advance(1200, 0.004)
  mic.listening()
  mic.advance(480, 0.08)
  mic.advance(1200, 0.004)
  mic.listening()
  mic.advance(360, 0.07)
  mic.advance(1399, 0.004)
  mic.listening()
  mic.advance(1, 0.004)
  await mic.ended(true)
})

test('a soft ending over traffic keeps the turn open', async (t) => {
  const mic = await microphone(t)
  mic.advance(1000, 0.04)
  mic.advance(480, 0.12)
  mic.advance(1000, 0.04)
  mic.advance(400, 0.058)
  mic.advance(1300, 0.04)
  mic.listening()
  mic.advance(100, 0.04)
  await mic.ended(true)
})
