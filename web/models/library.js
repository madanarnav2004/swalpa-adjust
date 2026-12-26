import * as THREE from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// The Blender exports are rigid pieces. Joint names are the only shared contract.
const urls = import.meta.glob('./preview/*.glb', { eager: true, query: '?url', import: 'default' })
export const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const assets = new Map()

export async function loadModels(low, names) {
  const material = low
    ? new THREE.MeshLambertMaterial({ vertexColors: true })
    : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 })
  await Promise.all(
    Object.entries(urls).map(async ([path, url]) => {
      const name = path.split('/').pop().split('.')[0]
      if (names && !names.includes(name)) return
      const { scene } = await loader.loadAsync(url)
      const parts = {}
      scene.traverse((obj) => {
        if (obj.isMesh) {
          obj.material = material
          parts[obj.name] = obj
        }
      })
      assets.set(name, parts)
    }),
  )
}

export function model(name) {
  const parts = assets.get(name)
  return Object.fromEntries(Object.entries(parts).map(([key, value]) => [key, value.clone()]))
}

export function place(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}

export function group(parent, ...position) {
  return place(parent, new THREE.Group(), ...position)
}

// Text is rasterised locally from the same Anek font as the interface.
export function sign(width, height, paint, pixels = 512) {
  const canvas = document.createElement('canvas')
  canvas.width = pixels
  canvas.height = Math.round((pixels * height) / width)
  const ctx = canvas.getContext('2d')
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 2
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  const write = (line, y, size, color, max = 0.93) => {
    ctx.fillStyle = color
    ctx.font = '800 ' + size + 'px "Anek Kannada Variable", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(line, canvas.width / 2, y, canvas.width * max)
  }
  plane.repaint = (value) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    paint(ctx, write, canvas.width, canvas.height, value)
    map.needsUpdate = true
  }
  plane.repaint()
  return plane
}

let soft
function shadowTexture() {
  const spot = document.createElement('canvas')
  spot.width = spot.height = 128
  const ctx = spot.getContext('2d')
  const blur = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  blur.addColorStop(0, '#fff')
  blur.addColorStop(0.52, '#ffffffa8')
  blur.addColorStop(1, '#ffffff00')
  ctx.fillStyle = blur
  ctx.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(spot)
}
const panel = new THREE.PlaneGeometry()
export function pool(parent, width, depth, color, opacity, glow = false) {
  const mesh = place(
    parent,
    new THREE.Mesh(
      panel,
      new THREE.MeshBasicMaterial({
        map: (soft ??= shadowTexture()),
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
      }),
    ),
  )
  mesh.scale.set(width, depth, 1)
  mesh.rotation.x = -Math.PI / 2
  return mesh
}
