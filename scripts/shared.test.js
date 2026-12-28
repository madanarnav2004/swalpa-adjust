import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import test from 'node:test'
import { createServer } from 'vite'
import book from '../content/book.json' with { type: 'json' }
import library from '../content/gags.json' with { type: 'json' }
import { beats, chapterScenes, replies } from '../web/engine.js'
import { shared, sharedNames, built, frameKey, poseKey, kind, commands } from '../web/catalog.js'
import { liveCommands, validReply } from '../web/live.js'
import { matchReply } from '../web/match.js'
import { take } from '../api/_lib/recording.js'

const chapters = book.chapters.filter(shared)
const scenes = chapters.flatMap(chapterScenes)

test('all 19 shared chapters have three complete questions, silence, speech and report copy', () => {
  assert.equal(chapters.length, 19)
  assert.equal(book.chapters.filter((c) => c.speaker).length, 20)
  for (const c of chapters) {
    assert.ok(c.done && c.but)
    assert.match(c.speaker, /_kn_/)
    assert.equal(c.moments.length, 3)
    assert.ok(library.places[c.place])
    if (c.decor) assert.ok(library.places[c.place].includes(c.decor))
    for (const [i, q] of c.moments.entries()) {
      const speech = JSON.parse(take(c, i + 1).body)
      assert.equal(speech.text, q.they.kannada)
      assert.equal(speech.speaker, c.speaker)
      const choices = replies(c, q)
      assert.deepEqual(choices.map((a) => a.id).sort(), ['english', 'right', 'silence', 'wrong'])
      for (const { id, said, outcome } of choices) {
        assert.ok(outcome.headline && outcome.punchline && outcome.gag)
        assert.equal(matchReply(c, q, said ?? '').id, id, c.id + ' ' + said)
        if (id === 'silence') assert.equal(outcome, c.silence)
      }
    }
  }
})

test('only built reactions and exact book arguments can be improvised', async (t) => {
  const vite = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  t.after(() => vite.close())
  const { gag } = await vite.ssrLoadModule('/web/ensemble/stage.js')
  const { locationFor } = await vite.ssrLoadModule('/web/playback.js')
  const auto = book.chapters.find((c) => c.id === 'auto')
  for (const o of scenes) {
    assert.ok(built(o.gag), o.gag)
    assert.equal(gag(o.gag), gag(kind(o.gag)))
    if (o.gag !== 'stare') assert.notEqual(gag(o.gag), gag('stare'), o.gag)
  }
  assert.equal(gag('unknown'), gag('stare'))
  for (const [command, action] of [
    ['shut:CLOSED', 'shutter'], ['party', 'disco'], ['cctv', 'cameras'], ['mother', 'parachute'],
  ]) assert.equal(gag(command), gag(action), command)
  for (const [command, id] of [['pass:auto', 'directions'], ['pass:bus', 'bus'], ['pass:scooter', 'delivery']])
    assert.equal(locationFor(chapters[0], { gag: command, live: true }).id, id)
  assert.equal(locationFor(chapters[0], { gag: 'drop', live: true }).id, 'auto')
  assert.equal(locationFor(chapters[0], { gag: 'yes' }), chapters[0])
  assert.equal(locationFor(auto, { gag: 'drop:chapati', live: true }).id, 'pg')
  for (const id of ['landlord', 'traffic']) {
    const c = chapters.find((c) => c.id === id)
    for (const outcome of chapterScenes(c)) {
      assert.ok(built(outcome.gag), outcome.gag)
      assert.notEqual(frameKey(c, outcome.gag), 'stare')
      assert.equal(locationFor(c, outcome), c)
    }
  }
  assert.equal(locationFor(chapters[0], { gag: 'jam:squeeze', live: true }).id, 'traffic')
  const files = await readdir('web/gags/shared')
  assert.deepEqual(files.sort(), sharedNames.map((n) => n + '.js').sort())
  assert.deepEqual(new Set(commands.map(kind)), new Set(sharedNames))
  for (const n of sharedNames) {
    const action = gag(n)
    assert.equal(typeof action.make, 'function')
    assert.ok(action.duration >= 0.6 && action.duration <= 1.2)
    const cue = beats(action.duration)
    assert.equal(cue.event, 0.7)
    assert.equal(cue.payoff, cue.headline + 0.5)
  }
  const valid = (gag) =>
    validReply({ meant: 'other', gag, headline: 'Test', punchline: 'A short line.', mark: '0/10' })
  for (const key of [...Object.keys(library.hand_made_scenes.street_auto), ...commands])
    assert.ok(valid(key), key)
  for (const key of [
    'cow:missing',
    'pass:missing',
    'jam:missing',
    'tree:999',
    'sign:UNSCRIPTED',
    'rain:missing',
    'crowd:bouncer',
    'constructor',
    'drop:../../file',
  ])
    assert.ok(!valid(key), key)
  assert.equal(liveCommands.length, new Set(liveCommands).size)
})

test('all 190 shared outcomes have Lite frames and only scripted stares use the stare frame', async () => {
  assert.equal(scenes.length, 190)
  assert.equal(sharedNames.length, 38)
  assert.equal(scenes.filter((o) => o.gag === 'stare').length, 11)
  for (const c of chapters) {
    const keys = new Set(['stare'])
    for (const q of c.moments) {
      const pose = poseKey(c, q)
      keys.add(pose)
      keys.add(pose + '-talk')
    }
    for (const outcome of chapterScenes(c)) {
      const key = frameKey(c, outcome.gag)
      if (outcome.gag === 'stare') assert.equal(key, 'stare')
      else {
        assert.match(key, /^\d+$/, outcome.gag)
        assert.equal(chapterScenes(c)[Number(key)].gag, outcome.gag)
      }
      keys.add(key)
    }
    const folder = 'public/frames/' + c.id + '/'
    assert.deepEqual(
      (await readdir(folder)).filter((x) => x.endsWith('.webp')).sort(),
      [...keys].map((x) => x + '.webp').sort(),
    )
    for (const key of keys) {
      const bytes = await readFile(folder + key + '.webp')
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
    }
  }
})

async function mesh(name, folder = 'shared') {
  const data = await readFile('web/models/' + folder + '/' + name + '.glb')
  const gltf = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)))
  const triangles = gltf.meshes
    .flatMap((m) => m.primitives)
    .reduce((n, p) => n + gltf.accessors[p.indices].count / 3, 0)
  assert.ok(triangles > 0, name)
  return {
    bytes: data.length,
    triangles,
    joints: gltf.skins?.[0]?.joints.map((i) => gltf.nodes[i].name),
  }
}

test('every role fits the bachelor rig and each chapter stays inside its model budget', async () => {
  const boy = await mesh('bachelor', 'cast')
  assert.equal(boy.joints.length, 25)
  const all = new Map()
  const places = new Set(chapters.map((c) => c.place))
  const cast = new Set(chapters.map((c) => c.who))
  const extras = new Set([...places].flatMap((p) => library.places[p]))
  assert.equal(places.size, 5)
  assert.equal(extras.size, 12)
  assert.deepEqual(cast, new Set([...library.people.filter((n) => n !== 'bouncer'), 'auto driver']))
  assert.equal(library.props.length, 26)
  for (const [section, names] of Object.entries({
    people: cast,
    places,
    extras,
    props: library.props,
  })) {
    for (const name of names) {
      const key = section + '-' + name
      const castModel = { auto: 'auto', 'auto driver': 'driver-curls' }[name]
      const info = castModel ? await mesh(castModel, 'cast') : await mesh(key)
      if (section === 'people') {
        assert.deepEqual(info.joints, boy.joints)
        assert.ok(info.triangles <= 30000, key)
      }
      all.set(key, info.bytes)
    }
  }
  for (const c of chapters) {
    // Upper bound including even the props only used by other chapters.
    const total =
      boy.bytes +
      all.get('places-' + c.place) +
      all.get('people-' + c.who) +
      (c.decor ? all.get('extras-' + c.decor) : 0) +
      library.props.reduce((n, k) => n + all.get('props-' + k), 0) +
      (c.who === 'newcomer' ? (await mesh('suitcase', 'cast')).bytes : 0) +
      (c.id === 'landlord' ? all.get('people-aunty') : 0) +
      (c.id === 'traffic'
        ? (await mesh('flyover', 'cast')).bytes + all.get('extras-bus') + all.get('extras-car')
        : 0) +
      chapterScenes(c)
        .filter((o) => o.gag.startsWith('crowd:'))
        .reduce((n, o) => n + all.get('people-' + o.gag.split(':')[1]), 0)
    assert.ok(total < 5000000, c.id)
  }
})
