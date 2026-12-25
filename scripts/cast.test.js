import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Group, Texture, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { performer, rigPerson } from '../web/models/performer.js'

// Decode the shipped geometry and bones in Node. Only image decoding needs a browser.
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
loader.register(() => ({ name: 'NoDOM', loadTexture: async () => new Texture() }))
async function load(name) {
  const data = await readFile('web/models/cast/' + name + '.glb')
  const { scene } = await loader.parseAsync(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.length),
    '',
  )
  let triangles = 0
  scene.traverse((node) => {
    if (!node.isMesh) return
    assert.ok(node.geometry.attributes.color)
    triangles += node.geometry.index.count / 3
  })
  return { scene, triangles }
}

test('both distances use the real jaw and can glance without turning the head', async () => {
  const skins = await Promise.all(
    ['driver-curls', 'crowd-driver-curls'].map(async (name) => {
      const { scene } = await load(name)
      return rigPerson(scene, true)
    }),
  )
  const driver = performer(new Group(), ...skins)
  for (const wide of [false, true, false]) {
    driver.crowd(wide)
    const [scene] = driver.hip.children
    assert.equal(scene, skins[Number(wide)].scene)
    assert.equal(driver.hip.children.length, 1)
    const bone = (name) => scene.getObjectByName(name).quaternion
    const pose = (open) => driver.pose({ seat: 1, reach: 1, open })
    pose(0)
    const jaw = bone('jaw').clone(),
      head = bone('head').clone(),
      eye = bone('eyeL').clone()
    driver.glance(-0.026)
    assert.ok(eye.angleTo(bone('eyeL')) > 0.1)
    assert.ok(head.equals(bone('head')))
    assert.ok(jaw.equals(bone('jaw')))
    pose(0.5)
    const half = jaw.angleTo(bone('jaw'))
    assert.ok(half > 0.1)
    pose(1)
    assert.ok(jaw.angleTo(bone('jaw')) > half)
    pose(0)
    assert.ok(jaw.equals(bone('jaw')))
    for (const side of ['L', 'R']) {
      const hand = scene.getObjectByName('fingers' + side).getWorldPosition(new Vector3())
      hand.multiplyScalar(1.144).add(new Vector3(0, 0.841, -0.678))
      const grip = new Vector3(side === 'L' ? 0.357 : -0.357, 1.329, -0.193)
      assert.ok(hand.distanceTo(grip) < 0.08, side + ' hand ' + hand.toArray())
    }
  }
})

test('four autos share a compact body and five distinct lightweight skins', async () => {
  const body = await load('auto')
  const bridge = await load('flyover')
  const bag = await load('suitcase')
  let total = 4 * body.triangles + bridge.triangles + bag.triangles
  const people = ['bachelor', 'driver-curls', 'driver-silver', 'driver-pencil', 'driver-quiff']
  for (const name of people) {
    const { scene, triangles } = await load('crowd-' + name)
    const person = rigPerson(scene, name !== 'bachelor')
    person.pose({ seat: 1, turn: 0.3, tilt: 0.2 })
    assert.ok(triangles > 0 && triangles < 6500, name)
    if (name === 'bachelor' || name === 'driver-curls') {
      const close = await load(name)
      assert.ok(close.triangles > triangles && close.triangles < 30000)
    }
    total += triangles
  }
  assert.ok(total < 100000, 'lineup has ' + total + ' triangles before effects')
})
