import * as T from 'three'
import { place } from '../../models/library.js'
import { queue, ride } from '../../ensemble/traffic.js'
import { cow } from '../../ensemble/cow.js'
import { arc, beat, ease } from '../../motion.js'
import { flecks } from '../../ensemble/effects.js'

function jump(state, drive) {
  const { fx, models, lights } = state
  // Use the actual gap and road height from the landing, in miniature.
  const bridge = place(fx, models.assets.get('flyover').clone(), 0, -4.195, -2.174)
  bridge.scale.setScalar(0.54)
  const town = place(fx, models.main.clone(), 0, -2.95, -8)
  town.scale.setScalar(0.59)
  return (p, reduced) => {
    lights.set.visible = false
    if (reduced) p = 0.515
    const u = Math.min(1, Math.max(0, (p - 0.117) / 0.784))
    const bounce = arc(ease(p, 0.901, 1))
    const height = 0.115 + 1.812 * 4 * u * (1 - u) + 0.116 * bounce
    const pitch = (0.5 - u) * 0.87 * arc(ease(p, 0.039, 0.967))
    drive(p, { x: -2.343 + 4.716 * p, y: height, z: 0.364, heading: 1.279, scale: 0.672, pitch })
    // Follow the wheels at takeoff and landing. Hold on the gap mid-jump.
    const x = 0.85 * (ease(p, 0.68, 1) - 1 + ease(p, 0, 0.32))
    return { x, span: 5.978, y: 1.259, height: 4.58, distance: 7.2, rise: 0.128 }
  }
}

export function make(state, scene) {
  const { fx, models, lights } = state
  const drive = ride(state)
  if (scene === 'jump') return jump(state, drive)
  const { car, bus } = queue(fx, models)
  const crossing = scene === 'cow' ? cow(fx) : null
  const rays =
    scene === 'honk' ? flecks(fx, 9, 0xffde54, new T.BoxGeometry(0.028, 0.109, 0.03)) : null
  return (p, reduced) => {
    lights.queue.visible = false
    if (reduced && scene !== 'cow') p = 0.694
    const press = scene === 'squeeze' ? ease(p, 0, 0.347) * (1 - ease(p, 0.79, 1)) : 0
    const pass = scene === 'squeeze' ? ease(p, 0.252, 0.96) : 0
    const bounce = scene === 'dance' ? beat(p * 2.36) : 0
    for (const [i, vehicle] of [bus, car].entries()) {
      const s = i === 0 ? -1 : 1
      const lift = rays ? arc(ease(p, i * 0.248, 0.259 + i * 0.248)) : 0
      const wide = scene === 'squeeze' ? 0.116 : 0.709
      vehicle.position.set(s * (wide + 0.6 * press), 0.217 * lift + 0.279 * bounce ** 2, 0.069)
      vehicle.scale.set(-s * (1 - 0.438 * press), 1 + 0.083 * press, 1)
      vehicle.rotation.z = -s * (0.113 * bounce + 0.089 * lift)
    }
    const toot = rays ? arc(ease(p, 0.486, 0.879)) : 0
    const z = scene === 'squeeze' ? -1.668 + 3.445 * pass : crossing ? -0.338 : 0.723
    drive(p, {
      y: 0.177 * toot + 0.32 * bounce ** 2,
      z,
      heading: 0.281 - 0.215 * press,
      scale: 0.938,
      slim: 1 - 0.381 * press,
      roll: 0.186 * bounce,
    })
    if (rays) {
      for (let i = 0; i < 9; i++) {
        const j = Math.floor(i / 3),
          a = ((i % 3) - 1) * 0.569
        const loud = arc(ease(p, j * 0.248, j === 2 ? 0.944 : j * 0.248 + 0.292))
        rays(
          i,
          [-1.27, 1.26, 0][j] + Math.sin(a) * 0.56,
          [3.33, 1.962, 2.574][j] + Math.cos(a) * 0.367,
          0.976,
          loud * 2.85,
          -a,
        )
      }
    }
    crossing?.(p)
    return { span: 4.497 + pass * 0.727, height: 3.837, y: 1.377, rise: 0.586 }
  }
}
