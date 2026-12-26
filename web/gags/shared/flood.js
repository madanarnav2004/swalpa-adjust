import * as T from 'three'
import { solid, flecks } from '../../ensemble/effects.js'
import { place } from '../../models/library.js'
import { ease, arc } from '../../motion.js'

export function make({ fx, models, me, you }, flavor) {
  const water = solid(
    fx,
    new T.BoxGeometry(12, 1.51, 6.26),
    flavor === 'payasa' ? 0xe6aa44 : 0x2cb0cc,
    0,
    -1,
    0,
    { roughness: 0.24, transparent: true, opacity: 0.66, depthWrite: false },
  )
  const edge = solid(fx, new T.BoxGeometry(11, 0.029, 0.064), 0xc5fafd)
  const shoal = Array.from({ length: 5 }, () => place(fx, models.object('fish')))
  const bubbles = flecks(fx, 36, 0xa3eaf6)
  return (p) => {
    const level = ease(p, 0.036, 0.812) * 1.087
    water.position.y = level - 0.77
    water.rotation.z = Math.sin(p * 9) * 0.028
    edge.position.set(0, level - 0.04, 1.192)
    edge.rotation.z = water.rotation.z
    for (const [i, f] of shoal.entries()) {
      const pass = ease(p, i * 0.066, 0.847 + i * 0.109)
      f.position.set(
        -2.47 + pass * (3.433 - 0.474 * i),
        level * 0.59 - 0.313 + 0.172 * Math.sin(i * 4 + pass * 9),
        0.871 + i * 0.133,
      )
      f.rotation.y = 0.276 * Math.sin(i * 4 + p * 17)
      f.rotation.z = 0.234 * Math.cos(i * 2 + p * 9)
      f.scale.setScalar(level * (1.122 + 0.28 * Math.sin(i * 2)))
    }
    for (let i = 0; i < 36; i++)
      bubbles(i, Math.cos(45 * i) * 1.51, level * ((i * 0.831 + p * 2) % 1), 0.876, level * 0.643)
    me.pose({ turn: -0.26, look: -1, nod: 0.281 * level, lift: 0.534 * level, open: 0.675 })
    you.pose({ turn: 0.25, look: 1, brow: 0.26 * arc(p) })
    return { y: 1.186, span: 3.416, height: 2.411 }
  }
}
