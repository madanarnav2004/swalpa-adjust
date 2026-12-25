import * as THREE from 'three'
import { load } from './models/cast.js'
import { performer } from './models/performer.js'
import { twilight } from './models/ejipura.js'
import { group, place, pool } from './models/library.js'
import { pixelRatio } from './quality.js'

// The camera looks across the front parapet. Clear the near row of loops
// on the left span where the bachelor stands, keeping exposed end bars.
function clearLedge(bridge) {
  bridge.updateMatrixWorld(true)
  const point = new THREE.Vector3()
  bridge.traverse((mesh) => {
    if (!mesh.isMesh) return
    if (mesh.material.name !== 'SA · oxides') return
    const geo = mesh.geometry
    const front = Array.from({ length: geo.attributes.position.count }, (_, i) => {
      point.fromBufferAttribute(geo.attributes.position, i).applyMatrix4(mesh.matrixWorld)
      return point.z > 4 && point.x < 0 && point.y > 7.85
    })
    const indices = geo.index.array
    const visible = []
    for (let i = 0; i < indices.length; i += 3) {
      if (!front[indices[i]]) visible.push(indices[i], indices[i + 1], indices[i + 2])
    }
    geo.setIndex(visible)
  })
}

function planks(base, total) {
  const wood = new THREE.BoxGeometry((3.34 / total) * 0.95, 0.135, 1.54)
  const nail = new THREE.CylinderGeometry(0.028, 0.03, 0.018, 7)
  const brass = new THREE.MeshStandardMaterial({ color: 0xdac6ad, metalness: 0.3 })
  return Array.from({ length: total }, (_, i) => {
    const x = -1.67 + ((i + 0.5) * 3.34) / total
    const board = group(base, x, 7.99, 4.25 + Math.sin(i * 41) * 0.045)
    board.rotation.y = Math.cos(i * 93) * 0.035
    board.rotation.z = ((i % 3) - 1) * 0.047
    const mat = new THREE.MeshStandardMaterial({ color: [0xec913b, 0xffbc69, 0xf6a645][i % 3] })
    board.add(new THREE.Mesh(wood, mat))
    for (const z of [-0.58, 0.58]) place(board, new THREE.Mesh(nail, brass), 0, 0.074, z)
    return board
  })
}
export async function createBridge(canvas, low, total) {
  const [bridge, suitcase, auto, passenger, man] = await Promise.all(
    ['flyover', 'suitcase', 'auto', low ? 'crowd-bachelor' : 'bachelor', 'crowd-driver-curls'].map(
      (name) => load(name, low),
    ),
  )
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !low,
    powerPreference: 'low-power',
  })
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 90)
  const sky = new THREE.HemisphereLight(),
    sun = new THREE.DirectionalLight(),
    rim = new THREE.DirectionalLight()
  twilight({ sky, sun, rim, fog: new THREE.Fog(0, 20, 50) }, false)
  sun.position.set(5, 3, 1.8)
  rim.position.set(4, 2, -3.6)
  sky.groundColor.set(0xc88295)
  scene.add(sky, sun, rim)
  clearLedge(bridge)
  scene.add(bridge)
  const boards = planks(scene, total)
  const boy = performer(scene, passenger, passenger)
  boy.hip.scale.setScalar(1.25)
  boy.hip.position.set(-2.17, 7.915 + 0.88 * 1.25, 4.34)
  boy.hip.rotation.y = 1.18
  place(scene, suitcase, -3.04, 7.92, 4.28).rotation.y = -0.33
  pool(scene, 1.9, 0.36, 0x140f20, 1).position.set(-2.48, 7.935, 4.375)
  const vehicle = group(scene, -3.7, 7.605, 2.08)
  vehicle.rotation.y = 1.13
  vehicle.add(auto)
  const driver = performer(vehicle, man, man)
  driver.hip.position.set(0, 0.841, -0.678)
  driver.hip.scale.setScalar(1.144)
  driver.pose({ seat: 1, reach: 1, turn: -0.52, look: 0.2 })
  pool(vehicle, 2.7, 5, 0x22152d, 1).position.y = 0.008
  let laid = 0
  function resize({ w, h, span, cx, level }, conserve = low) {
    const height = (span * h) / w,
      cy = 7.92 + (level - 0.5) * height
    camera.left = -span / 2
    camera.right = span / 2
    camera.top = height / 2
    camera.bottom = -height / 2
    camera.position.set(cx, cy + 2.3, 34.35)
    camera.lookAt(cx, cy, 4.35)
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(pixelRatio(w, h, devicePixelRatio, conserve))
    renderer.setSize(w, h, false)
  }
  function render(time, count, progress) {
    if (count !== laid || !time) {
      for (const [i, board] of boards.entries()) board.visible = i < count
      laid = count
    }
    if (count) {
      boards[count - 1].position.y = 7.99 + (1 - progress) ** 2 * 0.83
    }
    const breath = Math.sin(time * 1.8)
    const glance = 0.5 - 0.5 * Math.cos((Math.max(0, (time % 7) - 4) * 2 * Math.PI) / 3)
    boy.pose({
      turn: -0.25 - 0.85 * glance,
      nod: 0.18 - 0.3 * glance + 0.028 * breath,
      lean: 0.09 + 0.019 * breath,
      brow: 0.35 + 0.4 * glance,
      look: 0.32 - 0.62 * glance,
      blink: Math.max(0, 1 - Math.abs((time % 3.4) - 2.3) * 11),
    })
    renderer.render(scene, camera)
    return renderer.info.render
  }
  return { resize, render }
}
