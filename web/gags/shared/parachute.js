import * as T from 'three'
import { group, pool } from '../../models/library.js'
import { ball, solid, follow } from '../../ensemble/effects.js'
import { arc, ease } from '../../motion.js'

export function make(state) {
  const { fx, models } = state
  const mum = models.person(fx, 'aunty')
  const chute = group(fx)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const panel = new T.SphereGeometry(0.83, 4, 8, a, Math.PI / 6, 0, Math.PI / 2)
    solid(chute, panel, i % 2 ? 0xffbd38 : 0xd7343f, 0, 0, 0, { side: T.DoubleSide }).scale.y = 0.61
    const x = -Math.cos(a) * 0.83,
      z = Math.sin(a) * 0.83
    const grip = new T.Vector3(Math.sign(x) * 0.515, -0.778, 0)
    const rim = new T.Vector3(x, 0, z)
    const cord = solid(
      chute,
      new T.CylinderGeometry(0.007, 0.007, grip.distanceTo(rim), 5),
      0xffefcd,
      (x + grip.x) / 2,
      -0.48,
      z / 2,
    )
    cord.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), rim.sub(grip).normalize())
  }
  const jar = group(fx)
  const pot = (y, r, h, color) => solid(jar, new T.CylinderGeometry(r, r, h, 18), color, 0, y, 0)
  pot(0, 0.144, 0.296, 0xbd411d)
  pot(0.162, 0.15, 0.055, 0xffbc27)
  pot(0, 0.146, 0.137, 0xffe7a2)
  ball(jar, 0x74992f, 0, 0, 0.144, 0.046, 0.056, 0.018)
  for (const side of [-1, 1]) {
    const strap = solid(
      jar,
      new T.CylinderGeometry(0.013, 0.013, 0.43, 6),
      0x673331,
      side * 0.103,
      0.282,
      -0.109,
    )
    strap.rotation.x = -0.525
  }
  const spot = pool(fx, 1.65, 0.77, 0x291832, 0.68)
  spot.position.set(0, 0.021, 0.44)
  return (p) => {
    const land = ease(p, 0, 0.774),
      bounce = arc(ease(p, 0.774, 1))
    const x = (1 - land) * Math.sin(p * 8) * 0.49
    const y = (1 - land) * 3.27 + bounce * 0.092
    follow(state, p, 1 - land)
    mum.step(x, y, 0.39)
    mum.root.scale.setScalar(0.81)
    mum.root.rotation.z = -x * 0.38
    mum.pose({ lift: 0.866, lean: 0.1 * bounce, brow: 0.61, open: 0.21 })
    chute.position.set(x, y + 2.24 - 0.11 * bounce, 0.39)
    chute.rotation.z = 0.143 * x
    jar.position.set(x, y + 0.891, 0.727)
    jar.rotation.z = 0.19 * bounce
    spot.material.opacity = land * 0.57
    return { span: 3.51, height: 3.17, y: 1.369 }
  }
}
