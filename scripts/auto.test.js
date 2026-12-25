import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { Object3D, Mesh, Raycaster, Vector2 } from 'three'
import { cameraRig } from '../web/camera.js'
import { roadGeometry, wetRoadGeometry } from '../web/models/asphalt.js'
import { quality, pixelRatio } from '../web/quality.js'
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
  for (const row of levels) {
    assert.ok(row[0] > 0.05, 'Sound should start inside the first 40 ms')
    assert.ok(row.some((n) => n > 0.5) && row.every((n) => n >= 0 && n <= 1))
  }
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

// Exercise each actual camera cut and movement without a GPU or the DOM.
function cast(detailed = false) {
  const actor = () => ({ hip: new Object3D(), pose() {} })
  const fleet = Array.from({ length: 4 }, () => ({
    bench: detailed ? [-1.503, 1.052, 0.23] : [-1.817, 1.049, 0.65],
    heading: detailed ? -0.115 : -0.391,
    driver: actor(),
    base: new Object3D(),
    meter: new Object3D(),
    wheels: new Object3D(),
    shell: new Object3D(),
    garland: new Object3D(),
    fare() {},
  }))
  return {
    detailed,
    fleet,
    car: fleet[0],
    boy: actor(),
    aunty: actor(),
    bag: new Object3D(),
    shadow: new Object3D(),
    mobile: { frame: new Object3D(), cancel() {} },
    set: { root: new Object3D() },
    fx: { burst() {} },
  }
}
for (const detailed of [true, false]) {
  test(
    'road covers the bottom of every shot with ' + (detailed ? 'new' : 'original') + ' models',
    async () => {
      const rig = cameraRig(detailed)
      const ray = new Raycaster()
      const road = new Mesh(detailed ? wetRoadGeometry() : roadGeometry())
      const layouts = [
        [320, 568, 167, 220],
        [360, 800, 196, 248],
        [390, 844, 202, 260],
        [430, 932, 226, 292],
        [360, 960, 216, 298],
        [844, 390, 130, 6, true],
        [1440, 900, 192, 180],
      ]
      for (const id of Object.keys(scenes)) {
        const { play } = await import('../web/gags/' + id + '.js')
        const actors = cast(detailed)
        for (const t of [0, 0.25, 0.5, 0.75, 1]) {
          const shot = play(actors, t, 300, 900, false)
          road.position.copy(actors.set.root.position)
          road.updateMatrixWorld()
          for (const layout of layouts) {
            rig.resize(...layout)
            rig.shoot(shot, t * Math.PI * 2)
            rig.eye.updateMatrixWorld()
            for (const x of [-1, 0, 1]) {
              ray.setFromCamera(new Vector2(x, -1), rig.eye)
              assert.ok(
                ray.intersectObject(road).length,
                id + ' at ' + layout.slice(0, 2) + ', x=' + x,
              )
            }
          }
        }
      }
    },
  )
}

test('lite mode has a small, locally baked picture for every answer and weather', async () => {
  const needed = new Set()
  for (const q of moments) {
    const suffix = q.scene.rain ? '-rain.webp' : '.webp'
    needed.add('question' + suffix)
    needed.add('speech' + suffix)
    for (const gag of Object.keys(scenes)) needed.add(gag + suffix)
  }
  for (const file of needed) {
    const bytes = await readFile('web/stills/' + file)
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
    assert.ok(bytes.length < 80 * 1024)
  }
})

test('avoid WebGL for data saver and restrict backbuffer size on small devices', () => {
  const normal = new URLSearchParams()
  assert.equal(quality({ connection: { saveData: true } }, normal).stills, true)
  assert.equal(quality({ deviceMemory: 1 }, normal).stills, true)
  assert.equal(quality({}, new URLSearchParams('lite')).stills, true)
  assert.deepEqual(quality({ deviceMemory: 2 }, normal), { low: true, stills: false })
  assert.deepEqual(quality({ hardwareConcurrency: 8 }, normal), { low: false, stills: false })
  assert.equal(pixelRatio(360, 800, 3, true), 1)
  assert.ok(pixelRatio(1280, 720, 2, true) ** 2 * 1280 * 720 <= 420001)
})

test('audio reuses decoded clips and a cancelled play cannot start late', async (t) => {
  const played = []
  let unlock,
    decodes = 0
  class Clock {
    currentTime = 0
    state = 'suspended'
    async resume() {
      this.state = 'running'
    }
    async decodeAudioData(data) {
      decodes++
      return data
    }
    createBufferSource() {
      return {
        connect() {},
        disconnect() {},
        start() {
          played.push(this.buffer)
        },
        stop() {
          played.pop()
        },
      }
    }
  }
  globalThis.window = { AudioContext: Clock }
  globalThis.document = {
    addEventListener(event, fn) {
      if (event === 'click') unlock = fn
    },
  }
  t.after(() => {
    delete globalThis.window
    delete globalThis.document
  })
  t.mock.method(globalThis, 'fetch', async (url) => ({
    ok: url instanceof URL, // Offline route, local mumbles still available.
    arrayBuffer: async () => url.pathname.split('/').at(-1),
  }))
  const { speak } = await import('../web/voice.js?test')
  const finish = () => new Promise((resolve) => setImmediate(resolve))
  assert.equal(await speak(chapter, moments[0]).finished, 'blocked')
  await finish()
  assert.deepEqual(played, [])
  unlock()
  const cancelled = speak(chapter, moments[1])
  cancelled.pause()
  assert.equal(await cancelled.finished, 'cancelled')
  for (const i of [0, 1, 2, 0]) {
    const line = speak(chapter, moments[i])
    await finish()
    assert.deepEqual(played, ['driver-' + (i + 1) + '.mp3'])
    line.pause()
    assert.deepEqual(played, [])
  }
  assert.equal(decodes, 3)
})
