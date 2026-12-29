import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { load } from './cast.js'
import { loader, group, pool } from './library.js'
import { rigPerson } from './performer.js'
import { chapterScenes } from '../engine.js'
import { kind } from '../catalog.js'

// URL strings are resolved at build time. Only this chapter's cast, scenery
// and scripted props are decoded. New live props can be requested on demand.
const files = import.meta.glob(
  ['./shared/*.glb', './cast/driver-curls.glb', './cast/crowd-driver-*.glb'],
  {
    query: '?url&no-inline',
    eager: true,
    import: 'default',
  },
)
const variations = {
  landlord: 1.01,
  pguncle: 0.967,
  aunty: 0.945,
  cop: 1.024,
  conductor: 1.04,
  delivery: 0.966,
  vendor: 0.933,
  waiter: 0.968,
  bouncer: 1.2,
}

// The bouncer is the broker's bigger brother. Same shades, black shirt.
function blackShirt(scene) {
  scene.traverse((m) => {
    if (!m.isMesh) return
    const colour = m.geometry.attributes.color
    if (!colour) return
    for (let i = 0; i < colour.count; i++) {
      const r = colour.getX(i),
        g = colour.getY(i),
        b = colour.getZ(i)
      if (b > g * 1.12 && r > g * 1.2) colour.setXYZ(i, g * 0.22, g * 0.2, g * 0.27)
    }
    colour.needsUpdate = true
  })
}

export async function ensembleModels(c, low) {
  const assets = new Map(),
    pending = new Map()
  async function read(key) {
    const url =
      key === 'people-auto driver'
        ? files[low ? './cast/crowd-driver-curls.glb' : './cast/driver-curls.glb']
        : key.startsWith('people-crowd-driver-')
          ? files['./cast/' + key.slice('people-'.length) + '.glb']
          : files['./shared/' + (key === 'people-bouncer' ? 'people-broker' : key) + '.glb']
    if (!url) throw new Error('Missing asset ' + key)
    const { scene } = await loader.loadAsync(url)
    scene.traverse((m) => {
      if (!m.isMesh) return
      if (m.isSkinnedMesh) {
        m.frustumCulled = false
        m.boundingSphere = m.geometry.boundingSphere
      }
      const mat = m.material
      if (low) {
        m.material = new T.MeshLambertMaterial({
          vertexColors: true,
          map: mat.map,
          color: mat.color,
          side: mat.side,
          emissive: mat.emissive,
          emissiveIntensity: mat.emissiveIntensity,
        })
      }
    })
    if (key === 'people-bouncer') blackShirt(scene)
    assets.set(key, scene)
  }
  function need(key) {
    if (!pending.has(key)) pending.set(key, read(key))
    return pending.get(key)
  }
  const drivers = ['crowd-driver-silver', 'crowd-driver-quiff', 'crowd-driver-pencil']
  function warm(command) {
    const type = kind(command)
    const arg = command.split(':')[1]
    if (type === 'bald') return need('props-hair')
    if (type === 'weigh') return need('props-' + arg)
    if (type === 'ice') return need('props-penguin')
    if (type === 'pass' && arg === 'auto')
      return Promise.all(drivers.map((role) => need('people-' + role)))
    if (['drop', 'rain', 'fling', 'tower'].includes(type) && arg) return need('props-' + arg)
    if (type === 'crowd' && arg) return need('people-' + arg)
    if (type === 'flood') return need('props-fish')
    if (type === 'keys') return need('props-key')
    if (type === 'cut') return need('props-cash')
    if (type === 'parachute') return need('people-aunty')
  }
  const stationary = {
    counter: ['coffee', 'idli'],
    wedding: ['leaf', 'bucket'],
    beds: ['slipper'],
    pipe: ['bucket'],
  }
  const surroundings = c.who === 'landlord' ? ['key'] : stationary[c.decor || c.place] || []
  const traffic = c.who === 'auto driver'
  const [boy, extra, bag, bridge] = await Promise.all([
    load(low ? 'crowd-bachelor' : 'bachelor', low),
    c.decor === 'auto' ? load('auto', low) : c.decor ? need('extras-' + c.decor) : null,
    c.who === 'newcomer' ? load('suitcase', low) : null,
    traffic ? load('flyover', low) : null,
    need('people-' + c.who),
    need('places-' + c.place),
    ...(traffic ? [need('extras-bus'), need('extras-car')] : []),
    ...chapterScenes(c).map((o) => warm(o.gag)),
    ...surroundings.map((n) => need('props-' + n)),
  ])
  if (bridge) assets.set('flyover', bridge)
  function object(name) {
    return assets.get('props-' + name).clone()
  }
  // The packed primitive has a quantisation transform below its root.
  // Retain it when copying transforms into instances for rain and towers.
  function batch(name, count, parent) {
    const original = assets.get('props-' + name)
    original.updateMatrixWorld(true)
    const meshes = []
    original.traverse((m) => {
      if (!m.isMesh) return
      const instances = new T.InstancedMesh(m.geometry, m.material, count)
      instances.instanceMatrix.setUsage(T.DynamicDrawUsage)
      instances.frustumCulled = false
      parent.add(instances)
      meshes.push({ instances, matrix: m.matrixWorld.clone() })
    })
    const sample = new T.Object3D(),
      temp = new T.Matrix4()
    return (i, x, y, z, scale, rx = 0, ry = 0, rz = 0) => {
      sample.position.set(x, y, z)
      sample.rotation.set(rx, ry, rz)
      sample.scale.setScalar(scale)
      sample.updateMatrix()
      for (const { instances, matrix } of meshes) {
        instances.setMatrixAt(i, temp.multiplyMatrices(sample.matrix, matrix))
        if (i === count - 1) instances.instanceMatrix.needsUpdate = true
      }
    }
  }
  function person(parent, role = 'bachelor', shade = true) {
    const rig =
      role === 'bachelor'
        ? boy
        : rigPerson(
            clone(assets.get('people-' + role)),
            role === 'auto driver' || drivers.includes(role),
          )
    const root = group(parent)
    const height = variations[role] ?? 1
    root.scale.setScalar(height)
    const pivot = group(root, 0, 0.88, 0)
    pivot.add(rig.scene)
    rig.scene.traverse((m) => {
      if (m.isMesh) m.castShadow = shade
    })
    const shadow = pool(parent, 1.11, 0.604, 0x160e28, 0.86)
    const step = (x, y, z) => {
      root.position.set(x, y, z)
      shadow.position.set(x, 0.019, z)
      shadow.material.opacity = 0.9 / (1 + Math.max(0, y) * 4)
    }
    return { root, pivot, shadow, step, height, pose: rig.pose, glance: rig.glance }
  }
  return {
    person,
    drivers,
    batch,
    object,
    warm,
    assets,
    bag,
    main: assets.get('places-' + c.place),
    extra: c.decor === 'auto' ? extra : assets.get('extras-' + c.decor),
  }
}
