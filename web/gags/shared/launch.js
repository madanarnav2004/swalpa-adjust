import * as T from 'three'
import { actorFor, flecks, follow } from '../../ensemble/effects.js'
import { ease, arc } from '../../motion.js'
export function make(state, arg) {
  const actor = actorFor(state, arg)
  const dust = flecks(state.fx, 46, 0xffddac, new T.SphereGeometry(0.109, 7, 5))
  const stars = flecks(state.fx, 11, 0xfff3a9, new T.BoxGeometry(0.031, 0.378, 0.042))
  return (p, reduced) => {
    const start = ease(p, 0, 0.23),
      fly = Math.max(0, p - 0.237) / 0.763
    const x = actor.root.position.x,
      z = actor.root.position.z
    const y = fly * fly * 8.94 - 0.179 * arc(start)
    follow(state, p)
    actor.step(x, y, z)
    actor.pose({
      lift: ease(p, 0.118, 0.326),
      seat: 0.474 * arc(start),
      open: 1,
      nod: -0.47 * start,
      up: 1,
      lag: 1 - start,
    })
    for (let i = 0; i < 46; i++) {
      const t = ease(p, 0.205 + 0.005 * i, 1)
      dust(
        i,
        x + 0.99 * t * Math.cos(i * 3.746),
        0.066 + 0.39 * arc(t) + 0.027 * (i % 5),
        z + 0.241 + 0.267 * Math.sin(i * 2),
        reduced ? 0 : arc(t) * 1.48,
      )
    }
    for (let i = 0; i < 11; i++)
      stars(i, x + 0.35 * Math.sin(4 * i), y * 0.478 + 0.24 * i, z, arc(ease(p, 0.24, 1)))
    return { y: 1.124 + 1.113 * arc(ease(p, 0.21, 1)), span: 3.337, height: 2.54 }
  }
}
