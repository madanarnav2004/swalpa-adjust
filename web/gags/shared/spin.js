import * as T from 'three'
import { flecks, solid } from '../../ensemble/effects.js'
import { arc, ease, beat } from '../../motion.js'

export function make({ fx, me, you }) {
  const stars = flecks(fx, 5, 0xffbd17, new T.OctahedronGeometry(0.062))
  const trails = Array.from({ length: 3 }, (_, i) =>
    solid(
      fx,
      new T.TorusGeometry(0.39 + i * 0.043, 0.02, 6, 28, Math.PI * 1.37),
      i === 1 ? 0xff9833 : 0xffedb4,
      0,
      0,
      0,
    ),
  )
  return (p, reduced) => {
    const turn = ease(p, 0.096, 0.831),
      wobble = arc(ease(p, 0.832, 1))
    const speed = arc(turn)
    me.step(0.516, 0, 0.277)
    me.root.rotation.y = -0.28
    me.pose({
      turn: 4 * Math.PI * turn - 0.264 * wobble,
      tilt: 0.145 * beat(p) * speed + 0.153 * turn,
      look: 0.81,
      brow: 1,
      open: 0.607,
    })
    you.step(-0.488, 0, -0.086)
    you.pose({ turn: 0.32, reach: 1.036 * speed, lift: 0.142 * turn, brow: 0.651, open: 0.164 })
    trails.forEach((trail, i) => {
      trail.position.set(0.516, 1.586 + 0.103 * i, 0.277)
      trail.rotation.set(1.368, 0, i * 2.095 + turn * 12.566)
      trail.scale.setScalar(speed)
    })
    for (let i = 0; i < 5; i++) {
      const a = 1.2566 * i + turn * 5.2
      stars(
        i,
        0.516 + 0.428 * Math.sin(a),
        2.217 + 0.056 * Math.sin(a * 2),
        0.277 + 0.372 * Math.cos(a),
        ease(p, 0.302, 0.532),
        a + 0.221,
      )
    }
    return { x: 0.146, y: 1.47, height: 1.974, span: 2.433, rise: 0.478 }
  }
}
