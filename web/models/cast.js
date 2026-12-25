import * as THREE from 'three'
import { loader, loadModels } from './library.js'
import { rigPerson } from './performer.js'
import { splitGarland } from './auto.js'
import skyline from './cast/skyline.jpg'

const urls = import.meta.glob('./cast/*.glb', { eager: true, query: '?url', import: 'default' })
const props = ['auto', 'suitcase', 'flyover']
const leads = ['bachelor', 'driver-curls']
const drivers = ['driver-curls', 'driver-silver', 'driver-pencil', 'driver-quiff']

export async function load(name, low) {
  const { scene } = await loader.loadAsync(urls['./cast/' + name + '.glb'])
  let meshes = 0
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return
    const { normal, color } = mesh.geometry.attributes
    if (!normal || !color || !mesh.geometry.index) throw new Error('Incomplete model ' + name)
    meshes++
    if (mesh.isSkinnedMesh) {
      // Use the supplied bounds for sorting. Avoid skinning every vertex on
      // the CPU when a new face first appears halfway through a shot.
      mesh.frustumCulled = false
      mesh.boundingSphere = mesh.geometry.boundingSphere
    }
    const m = mesh.material
    if (name === 'auto' && m.name === 'SA · enamel') m.color.multiplyScalar(1.5)
    if (m.transparent) m.depthWrite = false
    if (low) {
      mesh.material = new THREE.MeshLambertMaterial({
        name: m.name,
        color: m.color,
        map: m.map,
        vertexColors: m.vertexColors,
        emissive: m.emissive,
        emissiveIntensity: m.emissiveIntensity,
        side: m.side,
        opacity: m.opacity,
        transparent: m.transparent,
        depthWrite: m.depthWrite,
      })
    }
  })
  if (!meshes) throw new Error('Empty model ' + name)
  if (props.includes(name)) return scene
  return rigPerson(scene, name.includes('driver'))
}

async function assemble(low) {
  const names = [
    ...props,
    ...(low ? [] : leads),
    ...['bachelor', ...drivers].map((n) => 'crowd-' + n),
  ]
  const [city, assets] = await Promise.all([
    new THREE.TextureLoader().loadAsync(skyline),
    Promise.all(names.map(async (name) => [name, await load(name, low)])),
  ])
  city.colorSpace = THREE.SRGBColorSpace
  const pack = Object.fromEntries(assets)
  const levels = (name) => [pack[name], pack['crowd-' + name]]
  return {
    auto: pack.auto,
    flyover: pack.flyover,
    suitcase: pack.suitcase,
    city,
    flowers: splitGarland(pack.auto),
    boy: levels('bachelor'),
    drivers: drivers.map(levels),
  }
}

export async function loadCast(low) {
  // Keep the shared meter, aunty and phone. Leave time to load the original
  // street if even one replacement is missing or stalls before the Lite timeout.
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Cast timeout')), 4400)
  })
  try {
    const [cast] = await Promise.all([
      Promise.race([assemble(low), timeout]),
      loadModels(low, ['aunty', 'phone', 'auto']),
    ])
    return cast
  } catch (error) {
    console.warn('Using original street', error)
    await loadModels(low)
    return null
  } finally {
    clearTimeout(timer)
  }
}
