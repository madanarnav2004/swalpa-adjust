import * as THREE from 'three'
import { group, place, pool, sign } from './library.js'
import { wetRoadGeometry } from './asphalt.js'

function noise() {
  let seed = 317
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

// One small, shared map for broken headlamp reflections on damp tarmac.
// Travels with the front wheel as the autos pull up or drive away.
let streak
export function reflection(base) {
  if (!streak) {
    const rand = noise()
    streak = sign(
      1.13,
      5.75,
      (ctx, _, w, h) => {
        for (let i = 0; i < 4200; i++) {
          const t = rand()
          const x = (rand() + rand() - 1) * (0.19 + t * 0.23)
          ctx.globalAlpha = Math.sin(t * Math.PI) ** 0.7 * (1 - t) * rand() * 0.96
          ctx.fillStyle = Math.abs(x) < 0.052 ? '#ffb85b' : '#f57928'
          ctx.fillRect((0.47 + x) * w, t * h, 2 + rand() * 9, 0.6 + rand() * 2)
        }
      },
      128,
    )
    streak.material.blending = THREE.AdditiveBlending
  }
  const mount = group(base, 1.09, 0.019, 0)
  place(mount, streak.clone(), 0, 0, 2.52).rotation.x = -Math.PI / 2
  pool(base, 0.77, 0.43, 0x03020c, 1).position.set(0.93, 0.012, 0)
  pool(base, 1.6, 1.36, 0x03020c, 0.93).position.set(-0.76, 0.013, 0)
  return mount
}

function road(low) {
  const rand = noise()
  const canvas = document.createElement('canvas')
  const size = low ? 256 : 512
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#252538'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < size * 30; i++) {
    ctx.fillStyle = i % 2 ? '#06081d4c' : '#837d9a32'
    ctx.fillRect(rand() * size, rand() * size, 1 + rand() * 4, 0.5 + rand())
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(32, 16)
  map.anisotropy = low ? 1 : 4
  return new THREE.Mesh(wetRoadGeometry(), new THREE.MeshBasicMaterial({ map }))
}

// Shops recede towards the two piers. The lettering uses the game's Kannada font.
function shops(root, copy) {
  const tubes = new THREE.MeshBasicMaterial({ color: 0xc9fcff })
  const tube = new THREE.Mesh(new THREE.PlaneGeometry(2.84, 0.045), tubes)
  for (const s of [-1, 1]) {
    const row = group(root, 5.55 * s, 0, -8.4)
    row.rotation.y = -s * 1.03
    for (let i = 0; i < 3; i++) {
      const door = group(row, (i - 1) * 3.75 * s, 1.67, 0)
      const shutter = sign(
        3.76,
        3.85,
        (ctx, write, w, h) => {
          const wall = ctx.createLinearGradient(0, 90, 0, 360)
          wall.addColorStop(0, s < 0 ? '#264754' : '#624036')
          wall.addColorStop(0.5, '#19192a')
          wall.addColorStop(1, '#0b0f1a')
          ctx.fillStyle = wall
          ctx.fillRect(0, 0, w, h)
          ctx.fillStyle = '#101527'
          for (let y = 100; y < h; y += 9) ctx.fillRect(0, y, w, 3)
          ctx.fillStyle = s === 1 ? '#482529' : '#0a2b34'
          ctx.fillRect(4, 4, w - 8, 60)
          write(copy.shops[i + (s === 1 ? 2 : 0)], 39, 46, '#d6976e')
          ctx.fillStyle = '#0d1222'
          ctx.fillRect(0, 70, w, 19)
          ctx.fillRect(0, 71, 19, h)
        },
        384,
      )
      shutter.material.transparent = false
      shutter.material.depthWrite = true
      door.add(shutter)
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(3.75, 0.16, 0.91),
        new THREE.MeshBasicMaterial({ color: s < 0 ? 0x163757 : 0x442333 }),
      )
      place(door, awning, 0, 1.39, 0.37).rotation.x = 0.24
      place(door, tube.clone(), 0, 1.14, 0.44)
      const glow = pool(door, 4.11, 0.9, s < 0 ? 0x46cffc : 0xff944a, 0.59, true)
      glow.position.set(0, 1.14, 0.51)
      glow.rotation.x = 0
      const spill = pool(door, 3.81, 4.05, s < 0 ? 0x277199 : 0xca6c24, 0.38, true)
      spill.position.set(0, -1.663, 1.29)
    }
  }
  return tube
}

// Bake the warm edge facing the gap and the cooler west pier into vertex tint.
// No dynamic lights or shadow maps needed for the bridge.
function piers(bridge) {
  bridge.updateMatrixWorld(true)
  const v = new THREE.Vector3()
  bridge.traverse((mesh) => {
    if (!mesh.isMesh) return
    const { position, normal, color } = mesh.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
      const right = v.x > 0
      const facing = Math.max(0, -Math.sign(v.x) * normal.getX(i))
      const shade = 0.45 + 0.55 * Math.max(0, normal.getZ(i))
      const edge = facing * Math.max(0, 1 - Math.abs(v.x) / 7)
      color.setXYZ(
        i,
        Math.min(1, color.getX(i) * ((right ? 1.05 : 0.32) * shade + 5.8 * edge)),
        Math.min(1, color.getY(i) * ((right ? 0.48 : 0.38) * shade + 1.52 * edge)),
        Math.min(1, color.getZ(i) * ((right ? 0.33 : 0.58) * shade + 0.28 * edge)),
      )
    }
    mesh.material = new THREE.MeshBasicMaterial({ vertexColors: true, map: mesh.material.map })
  })
}

export function ejipura(scene, copy, cast, low) {
  const root = group(scene)
  root.add(road(low))
  const lamps = shops(root, copy)
  piers(cast.flyover)
  place(scene, cast.flyover, 0, 0, -24)
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(220, 118),
    new THREE.MeshBasicMaterial({
      map: cast.city,
      fog: false,
    }),
  )
  // Overscan the baked horizon to cover tall screens and landscape.
  cast.city.repeat.set(220 / 46.2, 118 / 41.8)
  cast.city.offset.set(0.5 - cast.city.repeat.x / 2, 84 / 1900 - cast.city.repeat.y / 2)
  place(scene, sky, 0, 1.59, -42)
  return { root, lamps }
}

export function twilight(lights, rain) {
  const { sky, sun, rim, fog } = lights
  sky.color.set(rain ? 0xaccaff : 0xc2d0ff)
  sky.groundColor.set(0xee9b85)
  sky.intensity = 0.91
  sun.position.set(4, 3.5, 4)
  sun.color.set(rain ? 0xffdaad : 0xffca8b)
  sun.intensity = rain ? 3.25 : 3.75
  rim.position.set(2.3, 2.2, -4.8)
  rim.color.set(0xff9d39)
  rim.intensity = 8.2
  fog.color.set(rain ? 0x545273 : 0x785569)
}
