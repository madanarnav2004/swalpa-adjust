import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { group, place, sign } from '../models/library.js'
import { arc, ease } from '../motion.js'

export function solid(parent, geometry, color, x = 0, y = 0, z = 0, extras = {}) {
  return place(
    parent,
    new T.Mesh(geometry, new T.MeshStandardMaterial({ color, ...extras })),
    x,
    y,
    z,
  )
}
export function box(parent, w, h, d, color, x = 0, y = 0, z = 0, r = 0.02) {
  return solid(parent, new RoundedBoxGeometry(w, h, d, 2, r), color, x, y, z)
}
export function ball(parent, color, x, y, z, rx, ry = rx, rz = rx) {
  const m = solid(parent, new T.SphereGeometry(1, 10, 7), color, x, y, z)
  m.scale.set(rx, ry, rz)
  return m
}
export function card(parent, w, h, paint, trim = 0x80472d, d = 0.063, pixels = 512) {
  const frame = group(parent)
  box(frame, w + 0.077, h + 0.077, d, trim, 0, 0, 0, 0.032)
  frame.label = place(frame, sign(w, h, paint, pixels), 0, 0, d * 0.5 + 0.004)
  return frame
}
export function lines(ctx, write, W, H, message, color, rows = 2) {
  const words = message.split(' ')
  let pieces = [message]
  if (message.length > 13 && words.length > 1 && rows > 1) {
    const middle = message.length / 2
    const split = words.slice(1).reduce((best, _, i) => {
      const n = words.slice(0, i + 1).join(' ').length
      return Math.abs(n - middle) < Math.abs(best - middle) ? n : best
    }, 0)
    pieces = [message.slice(0, split), message.slice(split + 1)]
  }
  const size = Math.min(
    H * 0.67,
    (H * 0.9) / pieces.length,
    (W * 2.04) / Math.max(...pieces.map((t) => t.length)),
  )
  pieces.forEach((s, i) =>
    write(s, H * 0.51 + size * (0.112 + i - (pieces.length - 1) * 0.5), size, color, 0.915),
  )
}
export function follow({ me, you }, p, up = 1) {
  const a = ease(p, 0.02, 0.342)
  you.pose({
    turn: 0.168,
    up: a * up,
    look: 0.91,
    nod: -0.288 * up * a,
    brow: 0.63 * a,
    open: 0.053,
  })
  me.pose({
    turn: -0.221,
    up: a * up,
    look: -0.86,
    nod: -0.32 * up * a,
    brow: 0.85 * a,
    open: 0.713 * a,
  })
}
export function fall(p) {
  const t = ease(p, 0.05, 0.64)
  return 1 - t + 0.044 * arc(ease(p, 0.64, 0.98))
}
export function actorFor(state, arg) {
  return arg === 'you' ? state.you : state.me
}
export function flecks(parent, n, color, shape = new T.SphereGeometry(0.035, 6, 4)) {
  const dust = new T.InstancedMesh(shape, new T.MeshBasicMaterial({ color }), n)
  parent.add(dust)
  dust.frustumCulled = false
  const o = new T.Object3D()
  return (i, x, y, z, scale = 1, angle = 0) => {
    o.position.set(x, y, z)
    o.rotation.z = angle
    o.scale.setScalar(scale)
    o.updateMatrix()
    dust.setMatrixAt(i, o.matrix)
    if (i === n - 1) dust.instanceMatrix.needsUpdate = true
  }
}
