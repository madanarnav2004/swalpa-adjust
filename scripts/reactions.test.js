import test from 'node:test'
import assert from 'node:assert/strict'
import { stat } from 'node:fs/promises'
import book from '../content/book.json' with { type: 'json' }
import { chapterScenes } from '../web/engine.js'
import { built, shared } from '../web/catalog.js'
import { autoScenes, liveCommands } from '../web/live.js'
import { cues, reactionTrack } from '../web/audio/reactions.js'
import { synthesize } from '../web/audio/foley.js'

test('every playable outcome and live command has audible cues ordered inside its event', async () => {
  const samples = new Map()
  function check(command, ensemble) {
    const sounds = cues(command, ensemble)
    assert.ok(sounds?.length, command)
    let previous = 0
    for (const [p, name, rate = 1, volume = 1] of sounds) {
      assert.ok(previous <= p && p <= 1 && volume > 0 && rate > 0, command)
      previous = p
      if (samples.has(name)) continue
      const data = synthesize(name)
      assert.ok(
        data.every((x) => Math.abs(x) <= 1),
        name,
      )
      assert.ok(
        data.some((x) => Math.abs(x) > 0.04),
        name,
      )
      samples.set(name, data.byteLength)
    }
    const used = new Set(sounds.map((s) => s[1]))
    assert.ok([...used].reduce((n, key) => n + samples.get(key), 0) < 500000)
  }
  for (const c of book.chapters.filter((c) => c.speaker)) {
    for (const { gag } of chapterScenes(c)) {
      check(gag, shared(c))
      if (shared(c)) {
        assert.ok(built(gag), gag)
        if (gag !== 'stare') assert.notDeepEqual(cues(gag, true), cues('stare', true), gag)
      }
    }
  }
  for (const command of liveCommands) check(command, !Object.hasOwn(autoScenes, command))
  const files = ['foley', 'reactions'].map((name) => stat('web/audio/' + name + '.js'))
  assert.ok((await Promise.all(files)).reduce((n, f) => n + f.size, 0) < 500000)
})

test('the crash follows the fall, the meter hits on its bounce and the stare gets one cricket', () => {
  const rain = cues('rain:coffee', true)
  assert.deepEqual(rain[0].slice(0, 2), [0.378, 'cups'])
  assert.equal(rain.at(-1)[0], 0.915)
  assert.equal(cues('rain:coin', true)[0][1], 'coin')
  assert.equal(cues('drop', false)[1][0], 0.676)
  assert.equal(cues('drop:key', true)[1][0], 0.622)
  assert.equal(cues('yes', false)[0][1], 'confetti')
  assert.deepEqual(cues('stare', true), [[0.93, 'cricket']])
  assert.deepEqual(cues('unknown', true), cues('stare', true))
})

test('a slow frame crosses each cue once, and stopping cancels both tails and future cues', () => {
  let starts = 0,
    stops = 0,
    buffers = 0
  const context = {
    state: 'running',
    createBuffer(_, length) {
      buffers++
      return { getChannelData: () => new Float32Array(length) }
    },
    createGain: () => ({ gain: {}, connect() {}, disconnect() {} }),
    createBufferSource: () => ({
      playbackRate: {},
      connect() {},
      disconnect() {},
      start() {
        starts++
      },
      stop() {
        stops++
      },
    }),
  }
  assert.equal(reactionTrack(null, 'leave', false), undefined)
  const track = reactionTrack(context, 'rain:cup', true)
  track.tick(0.377)
  assert.equal(starts, 0)
  track.tick(0.5)
  track.tick(0.5)
  assert.equal(starts, 2)
  assert.equal(buffers, 1)
  track.stop()
  track.stop()
  track.tick(1)
  assert.equal(starts, stops)
  assert.equal(starts, 2)
  const interrupted = reactionTrack(context, 'leave', false)
  context.state = 'suspended'
  interrupted.tick(1)
  context.state = 'running'
  interrupted.tick(1)
  assert.equal(starts, 2)
})
