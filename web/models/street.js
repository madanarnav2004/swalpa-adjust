import * as THREE from 'three'
import { group, model, place, pool, sign } from './library.js'
import { asphalt } from './asphalt.js'

export function street(scene, copy, lightweight) {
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
  const road = place(root, asphalt(lightweight))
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
