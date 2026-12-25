import * as T from 'three'
import { group, place, pool } from '../../models/library.js'
import { arc, ease } from '../../motion.js'
import { follow, flecks } from '../../ensemble/effects.js'

export function make(state, name) {
  const root = group(state.fx)
  const thing = place(root, state.models.object(name))
  if (['leaf', 'chapati', 'pillow'].includes(name)) thing.rotation.x = 1.33
  const bounds = new T.Box3().setFromObject(thing)
  const size = bounds.getSize(new T.Vector3()),
    center = bounds.getCenter(new T.Vector3())
  thing.position.set(-center.x, -bounds.min.y, -center.z)
  root.scale.setScalar(Math.min(1.56 / size.x, 1.994 / size.y, 1.42 / size.z))
  const dust = flecks(state.fx, 22, 0xffe5b0, new T.SphereGeometry(0.102, 7, 4))
  const shade = pool(state.fx, 2.33, 0.765, 0x1b0c24, 0.89)
  return (p, reduced) => {
    const fall = Math.min(1, p / 0.622) ** 2
    const bounce = arc(ease(p, 0.622, 0.89)),
      impact = arc(ease(p, 0.613, 0.737))
    const hit = ease(p, 0.592, 1)
    root.position.set(0.011, 0.026 + 4.72 * (1 - fall) + 0.231 * bounce, 0.582)
    root.rotation.z = 0.263 * (1 - fall) - 0.062 * bounce
    root.rotation.y = -0.283
    shade.position.set(0, 0.021, 0.581)
    shade.material.opacity = fall * 0.9
    for (let i = 0; i < 22; i++) {
      dust(
        i,
        (0.525 + hit * 0.641) * Math.cos(i * 7),
        0.1 + 0.266 * Math.sin(hit * Math.PI),
        0.631 + 0.56 * Math.sin(7 * i),
        reduced ? 0 : Math.sin(Math.PI * hit) * 1.067,
      )
    }
    follow(state, p, 1 - 1.37 * ease(p, 0.259, 0.664))
    state.me.step(0.815 + 0.202 * fall, 0.121 * bounce, 0.102)
    state.you.step(-0.822 - 0.139 * fall, 0, state.counter ? -0.655 : -0.107)
    return { span: 3.53, height: 2.713, y: 1.217 - 0.147 * impact }
  }
}
