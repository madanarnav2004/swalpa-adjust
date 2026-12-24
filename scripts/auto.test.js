import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { beats, record, replies, timing } from '../web/engine.js'
import { hear, improvise } from '../web/voice.js'

const json = async (file) => JSON.parse(await readFile(file, 'utf8'))
const book = await json('content/book.json')
const chapter = book.chapters.find((c) => c.id === 'auto')
const { street_auto: scenes } = (await json('content/gags.json')).hand_made_scenes
const moments = chapter.moments

test('three questions reach the ten hand-made scenes and only those scenes', async () => {
  assert.equal(moments.length, 3)
  const seen = new Set()
  for (const moment of moments) {
    assert.equal(await hear(chapter, moment), null)
    assert.equal(await improvise(chapter, moment, '?'), moment.english)
    const options = replies(chapter, moment)
    assert.deepEqual(options.map((o) => o.id).sort(), ['english', 'right', 'silence', 'wrong'])
    assert.equal(new Set(options.map((o) => o.said)).size, 4)
    for (const reply of options) {
      assert.ok(reply.outcome.headline && reply.outcome.punchline)
      if (reply.id === 'right') assert.equal(reply.said, moment.you.roman)
      if (reply.id === 'silence') assert.equal(reply.outcome, chapter.silence)
      else assert.ok(reply.said && reply.outcome.mark)
      seen.add(reply.outcome.gag)
    }
  }
  assert.equal(seen.size, 10)
  assert.deepEqual([...seen].sort(), Object.keys(scenes).sort())
  assert.deepEqual(
    (await readdir('web/gags')).filter((s) => s.endsWith('.js')).sort(),
    [...seen].sort().map((s) => s + '.js'),
  )
})
test('each event leaves the eyes, take and both holds intact', async () => {
  assert.deepEqual(timing, { listen: 0.4, take: 0.3, hold: 0.5, payoff: 0.5 })
  for (const id of Object.keys(scenes)) {
    const { duration, play } = await import('../web/gags/' + id + '.js')
    assert.equal(typeof play, 'function')
    assert.ok(duration >= 0.6 && duration <= 1.2)
    const t = beats(duration)
    assert.equal(t.event, 0.7)
    assert.equal(t.hold, t.event + duration)
    assert.equal(t.headline, t.hold + 0.5)
    assert.equal(t.payoff, t.headline + 0.5)
  }
})
test('the report keeps a right answer even after a deliberate mistake', () => {
  const scores = []
  for (const [index, q] of moments.entries()) {
    const choices = Object.fromEntries(replies(chapter, q).map((r) => [r.id, r]))
    for (const key of ['english', 'wrong', 'right', 'wrong', 'silence'])
      record(scores, index, choices[key])
    assert.equal(scores[index].said, q.you.roman)
    assert.equal(scores[index].outcome.mark, q.right.mark)
  }
  assert.equal(scores.length, 3)
})
test('all mumbles have a non-silent mouth track', async () => {
  const levels = await json('web/audio/levels.json')
  assert.equal(levels.length, moments.length)
  for (const row of levels) assert.ok(row.some((n) => n > 0.5) && row.every((n) => n >= 0 && n <= 1))
})
test('the real packed meshes fit the rig and budget, including a four-auto street', async () => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const sizes = {}
  for (const name of [
    'auto',
    'curly',
    'twist',
    'elder',
    'beard',
    'bachelor',
    'aunty',
    'street',
    'suitcase',
    'phone',
  ]) {
    const blob = await readFile('web/models/preview/' + name + '.glb')
    const model = await loader.parseAsync(
      blob.buffer.slice(blob.byteOffset, blob.byteOffset + blob.byteLength),
      '',
    )
    let count = 0
    model.scene.traverse((node) => {
      if (node.isMesh) {
        assert.ok(node.geometry.hasAttribute('color'), name)
        count += node.geometry.index.count / 3
      }
    })
    sizes[name] = count
    if (['bachelor', 'aunty', 'curly', 'twist', 'elder', 'beard'].includes(name)) {
      assert.ok(count > 0 && count < 30000)
      for (const joint of [
        'chest',
        'head',
        'brows',
        'whites',
        'pupils',
        'mouth',
        'armL',
        'armR',
        'thighL',
        'thighR',
        'shinL',
        'shinR',
      ]) {
        assert.ok(model.scene.getObjectByName(joint), name + ' ' + joint)
      }
    }
  }
  assert.ok(3 * sizes.auto + Object.values(sizes).reduce((a, b) => a + b, 0) < 300000)
})
