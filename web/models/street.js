import * as THREE from 'three'
import { group, model, place, pool, sign } from './library.js'

// One baked pavement map, reused along the street, including broken shop reflections.
function asphalt() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const g = canvas.getContext('2d')
  let seed = 46
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const grad = g.createLinearGradient(0, 0, 0, 512)
  grad.addColorStop(0, '#40283c77')
  grad.addColorStop(0.17, '#ae666710')
  grad.addColorStop(1, '#1a1729bf')
  g.fillStyle = grad
  g.fillRect(0, 0, 1024, 512)
  for (let j = 0; j < 40; j++) {
    g.fillStyle = j % 2 ? '#34273833' : '#ecc59325'
    g.beginPath()
    g.ellipse(rand() * 1024, rand() * 480, 12 + rand() * 62, 1 + rand() * 4, -0.13, 0, Math.PI * 2)
    g.fill()
  }
  for (let j = 0; j < 23000; j++) {
    g.fillStyle = j % 2 ? '#fcdabc23' : '#1a0c2045'
    g.fillRect(rand() * 1024, rand() * 512, rand() * 3, 1)
  }
  for (const [x, color] of [
    [147, '#ff9764'],
    [398, '#ffa744'],
    [699, '#ff8644'],
    [906, '#ffeb99'],
  ]) {
    for (let i = 0; i < 490; i++) {
      const y = rand() ** 2
      g.globalAlpha = 0.04 + 0.22 * (1 - y)
      g.fillStyle = color
      g.fillRect(x + (rand() - 0.5) * (45 + y * 100), y * 211, rand() * 27, rand() * 1.8)
    }
  }
  const map = new THREE.CanvasTexture(canvas)
  map.wrapS = THREE.RepeatWrapping
  map.repeat.x = 4
  map.anisotropy = 4
  map.colorSpace = THREE.SRGBColorSpace
  return new THREE.Mesh(
    new THREE.PlaneGeometry(48, 6.6),
    new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
    }),
  )
}

export function street(scene, copy) {
  const root = group(scene)
  const { town, lamps } = model('street')
  // The buildings are static. Vertex colours bake in shade under awnings and at the kerb.
  const geo = town.geometry
  const xyz = geo.attributes.position
  const tint = geo.attributes.color
  for (let i = 0; i < xyz.count; i++) {
    const x = xyz.getX(i),
      y = xyz.getY(i),
      z = xyz.getZ(i)
    if (z > -1 && y < 0.05) continue
    const light = Math.min(1, 0.6 + 0.091 * y + 0.125 * Math.cos(x * 2.1 + y * 1.35))
    tint.setXYZ(i, tint.getX(i) * light, tint.getY(i) * light, tint.getZ(i) * light)
  }
  town.material = new THREE.MeshLambertMaterial({ vertexColors: true })
  lamps.material = new THREE.MeshBasicMaterial({ vertexColors: true })
  place(root, town)
  place(root, lamps)
  const road = place(root, asphalt(), 0, 0.007, 2.57)
  road.rotation.x = -Math.PI / 2
  road.renderOrder = -2
  const colors = ['#146053', '#9c3d2a', '#b65319', '#544064']
  for (let i = -2; i <= 3; i++) {
    const name = copy.shops[(i + copy.shops.length) % copy.shops.length]
    const board = sign(4.241, 0.65, (ctx, write, w, h) => {
      ctx.fillStyle = colors[(i + 4) % 4]
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#ffcf57'
      ctx.fillRect(5, 4, w - 10, 2)
      ctx.fillRect(5, h - 6, w - 10, 2)
      write(name, h * 0.595, h * 0.94, '#ffeccb')
    })
    place(root, board, i * 4.32 - 1.25, 2.693, -3.759)
  }
  for (let i = -1; i < 3; i++) {
    const wash = pool(root, 3.81, 0.63, 0xffd989, 0.33, true)
    wash.position.set(i * 4.32 - 1.25, 2.009, -3.123)
    wash.rotation.x = 0
  }
  return { root, lamps }
}
