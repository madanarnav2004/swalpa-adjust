import * as T from 'three'
import { flecks } from '../../ensemble/effects.js'
import { ease, arc, beat } from '../../motion.js'

export function make({ fx, me, you }) {
  const pieces = [0xffcc21, 0xff4766, 0x09cdb8, 0x6376eb, 0xfff8dc].map((color) =>
    flecks(fx, 19, color, new T.BoxGeometry(0.047, 0.113, 0.012)),
  )
  return (p, reduced) => {
    if (reduced) p = 0.529
    const dip = arc(ease(p, 0.02, 0.234)),
      land = arc(ease(p, 0.827, 0.993))
    const leap = Math.min(1, Math.max(0, (p - 0.196) / 0.631))
    const height = 4 * leap * (1 - leap)
    me.step(0.827 - 0.231 * leap, 0.668 * height, 0.123)
    me.root.rotation.y = -0.611 + 0.397 * height
    me.pose({
      lift: 0.931 * height + 0.192 * leap,
      nod: 0.21 * (dip + land) - 0.159 * height,
      step: 0.564 * height,
      lean: 0.096 * land,
      open: 0.759 * height,
      brow: 1,
      tilt: -0.092 * height,
    })
    you.pose({
      nod: 0.17 * beat(1.28 * ease(p, 0, 0.54)) - 0.267 * height,
      turn: 0.323,
      look: 1,
      up: height,
      open: 0.153,
    })
    pieces.forEach((put, j) => {
      for (let i = 0; i < 19; i++) {
        const k = 5 * i + j,
          t = Math.max(0, (p - 0.196 - (k % 5) * 0.013) / 0.8)
        const side = k % 2 ? 1 : -1
        const x = side * (1.53 - (0.28 + ((k * 0.317) % 1) * 4.92) * t)
        const y = 0.462 + (7.18 + (k % 7) * 0.916) * t - 9.847 * t * t
        put(i, x, y, 0.62 + 0.596 * Math.sin(k), Math.min(1, t * 14), t * (13 + (k % 7)) + k)
      }
    })
    return { span: 3.687, y: 1.312, height: 3.207 }
  }
}
