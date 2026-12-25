import test from 'node:test'
import assert from 'node:assert/strict'
import book from '../content/book.json' with { type: 'json' }

const chapter = book.chapters.find((c) => c.id === 'auto')

// Exercise hear() and the real recorder timers with controlled microphone levels.
async function microphone(t) {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] })
  let level = 0,
    active = false,
    uploads = 0,
    finish
  class Context {
    state = 'running'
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
      this.ondataavailable({ data: new Blob(['clip'], { type: 'audio/webm' }) })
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
    value: { getUserMedia: async () => stream },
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
    return { ok: true, json: async () => ({ transcript: 'answer' }) }
  })
  const { hear } = await import('../web/voice.js?recording=' + encodeURIComponent(t.name))
  const result = hear(chapter, chapter.moments[0], {
    state(name, stop) {
      if (name === 'listening') finish = stop
    },
  })
  await new Promise((resolve) => setImmediate(resolve))
  assert.ok(active)
  return {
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

test('a late start cancels the five-second wait and gets a full 800 ms pause', async (t) => {
  const mic = await microphone(t)
  mic.advance(4800, 0)
  mic.listening()
  mic.advance(600, 0.08)
  mic.advance(799, 0)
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
  mic.advance(799, 0.05)
  mic.listening()
  mic.advance(1, 0.05)
  await mic.ended(true)
})

test('eight seconds includes the wait before continuous speech', async (t) => {
  const mic = await microphone(t)
  mic.advance(4000, 0.02)
  mic.advance(3999, 0.12)
  mic.listening()
  mic.advance(1, 0.12)
  await mic.ended(true)
})

test('a second tap sends the recording immediately', async (t) => {
  const mic = await microphone(t)
  mic.advance(400, 0.001)
  mic.advance(400, 0.08)
  mic.finish()
  await mic.ended(true)
})
