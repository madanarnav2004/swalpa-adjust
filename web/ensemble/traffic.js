import { Vector3 } from 'three'
import { group, place, pool } from '../models/library.js'
import { box } from './effects.js'

// The parked extras were modelled in street coordinates. Pivot at each
// bumper so the back of the queue can stay put when the fronts squeeze in.
export function queue(parent, models) {
  const bus = group(parent),
    car = group(parent)
  place(bus, models.assets.get('extras-bus').clone(), -2.87, 0, 1.64)
  place(car, models.assets.get('extras-car').clone(), -1.52, 0, 1.64)
  car.scale.x = -1
  for (const vehicle of [bus, car]) {
    const rear = vehicle === car ? -2.33 : -3.49
    const shade = pool(vehicle, -rear * 2.3, 2.26, 0x201329, 0.86)
    shade.position.set(rear, 0.019, 0)
    for (const s of [-1, 1])
      box(vehicle, 0.061, 0.156, 0.26, 0xff6b42, -0.017, 0.763, s * 0.484).material.emissive.set(
        0xff3917,
      )
  }
  return { bus, car }
}

// Put both actors in the existing auto. Keep their roots in the stage so the
// next question can restore both standing poses without reparenting a rig.
export function ride({ you, me, models, fx }) {
  const auto = group(fx)
  place(auto, models.extra.clone(), 0, 0, 0.865).rotation.y = 0
  const spot = pool(fx, 1.738, 3.53, 0x201329, 0.92)
  const offset = new Vector3()
  const seat = (who, z, size, height) => {
    offset.set(0, height - size * 0.88, z).applyMatrix4(auto.matrix)
    who.step(offset.x, offset.y, offset.z)
    who.root.scale.copy(auto.scale).multiplyScalar(size)
    who.root.rotation.copy(auto.rotation)
    who.shadow.material.opacity = 0
  }
  return (p, { x = 0, y, z, heading, scale, slim = 1, roll = 0, pitch = 0 }) => {
    auto.position.set(x, y, z)
    auto.rotation.set(-pitch, heading, roll, 'YXZ')
    auto.scale.set(scale * slim, scale, scale)
    auto.updateMatrix()
    seat(you, 0.187, 1.144, 0.841)
    seat(me, -0.821, 0.96, 1.031)
    you.pose({ seat: 1, reach: 1, turn: -0.32 * heading, tilt: -roll, look: 0.27 })
    me.pose({ seat: 1, turn: -0.59, open: 0.713, lag: roll, up: Math.sin(p * 3) })
    spot.position.set(x, 0.025, z)
    spot.rotation.z = heading
    spot.material.opacity = 0.93 / (1 + y * 4)
  }
}
