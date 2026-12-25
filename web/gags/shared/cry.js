import * as T from 'three'
import { pool } from '../../models/library.js'
import { actorFor, flecks } from '../../ensemble/effects.js'
import { ease, arc } from '../../motion.js'

export function make(state, arg) {
  const actor = actorFor(state, arg)
  const n = 37
  const stream = flecks(state.fx, n * 2, 0x66d4fe, new T.SphereGeometry(0.044, 8, 5))
  const lake = pool(state.fx, 1, 1, 0x41bdff, 0.749)
  const origin = new T.Vector3()
  return (p) => {
    const face = ease(p, 0, 0.205)
    actor.root.rotation.y *= 1 - face
    actor.pose({
      brow: -0.653,
      blink: 0.746 * face,
      nod: -0.114 * face,
      open: 0.876 * face,
      lift: 0.213 * face,
      lean: 0.022 * Math.sin(p * 34),
    })
    const eyes = actor.root.getObjectByName('eyeL')
    eyes.getWorldPosition(origin)
    for (let i = 0; i < 2 * n; i++) {
      const s = i < n ? -1 : 1,
        u = (i % n) / (n - 1)
      const water = Math.min(1, Math.max(0, (p - 0.116) * 2.21))
      const x = actor.root.position.x + s * (0.074 + u * 0.82)
      stream(
        i,
        x,
        origin.y + 0.671 * u - 2.226 * u * u,
        0.418 + u * 0.761 + 0.036 * Math.cos(i + p * 34),
        water < u ? 0 : 1.202 + 0.265 * Math.sin(i * 1.7 + p * 49),
      )
    }
    lake.position.set(actor.root.position.x, 0.021, 0.895)
    const spread = ease(p, 0.436, 1)
    lake.scale.set(2.42 * spread, 1.06 * spread, 1)
    return { x: actor.root.position.x * 0.632, y: 1.077, span: 3.208, height: 2.47 }
  }
}
