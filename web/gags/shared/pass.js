import * as T from 'three'
import { group, place, pool } from '../../models/library.js'
import { ease, arc, beat } from '../../motion.js'
import { flecks } from '../../ensemble/effects.js'

// The street models include their parked offset. Shift the origin to the
// door, saddle or front wheel before animating an actor with the vehicle.
function bus({ fx, models, me, you, lights }) {
  const ride = group(fx)
  place(ride, models.extra.clone(), -1.805, 0, 1.64)
  place(ride, lights.busSign.clone(), -1.042, 2.749, 0.886)
  pool(ride, 8.946, 2.41, 0x24132d, 0.91).position.set(-3.38, 0.018, 0)
  return (p) => {
    const catchUp = ease(p, 0, 0.383)
    const pull = ease(p, 0.381, 1)
    const x = -4.81 + 5.361 * catchUp + 2.65 * pull
    const hop = ease(p, 0.246, 0.531)
    ride.position.set(x, 0.022 * Math.abs(beat(p * 2)), -1.025)
    me.step(0.78 + (x - 0.78) * hop, 0.591 * hop + 0.366 * arc(hop), 0.25 - 0.189 * hop)
    me.root.rotation.y = -0.683 + 0.376 * hop
    me.pose({
      turn: -0.442 * hop,
      lift: hop * 0.746,
      step: 0.548 * arc(pull),
      tilt: 0.212 * arc(pull),
      brow: 1,
      open: 0.968,
      lag: arc(pull),
    })
    you.step(-0.983, 0, 0.593)
    you.pose({
      turn: -0.65 + 1.196 * catchUp,
      look: 1,
      blink: arc(ease(p, 0.314, 0.421)),
      reach: 0.592 * pull,
    })
    return { span: 4.326, x: 1.996 * pull, height: 3.414, y: 1.474, rise: 0.231 }
  }
}
function scooter({ fx, models, me, you }) {
  const ride = group(fx)
  place(ride, models.extra.clone(), 1.097, 0, 1.116)
  pool(ride, 2.279, 0.701, 0x24132d, 0.865).position.y = 0.021
  return (p) => {
    const wind = arc(ease(p, 0, 0.31)),
      speed = Math.max(0, (p - 0.195) / 0.805) ** 1.58
    const x = -0.981 - 0.226 * wind + 4.976 * speed
    const bump = 0.068 * Math.abs(beat(speed * 2.6))
    ride.position.set(x, bump, 0.735)
    ride.rotation.z = 0.136 * arc(ease(p, 0.189, 0.709))
    you.step(x - 0.143, bump - 0.057, 0.744)
    you.root.rotation.y = 1.206
    you.pose({
      seat: 1,
      reach: 1,
      lean: 0.176 + 0.26 * wind,
      nod: 0.054,
      turn: -0.445 * (1 - speed),
      look: 0.93,
    })
    me.step(0.811, 0, -0.407)
    me.pose({ turn: 1.51 * ease(p, 0.3, 0.779), look: 1, brow: speed, open: 0.42 })
    return { x: 2.746 * speed, y: 1.108, span: 4.149, height: 2.624 }
  }
}
function autos({ fx, models, me, you }) {
  const fleet = models.drivers.map((role) => {
    const root = group(fx)
    const shell = place(root, models.extra.clone(), 0, 0, 0.865)
    shell.rotation.y = 0
    const driver = models.person(root, role, false)
    driver.step(0, -0.17, 0.169)
    driver.shadow.visible = false
    pool(root, 1.77, 3.278, 0x24132d, 0.93).position.y = 0.02
    root.scale.setScalar(0.764)
    root.rotation.y = 0.688
    return { root, driver }
  })
  return (p, reduced) => {
    for (const [i, { root, driver }] of fleet.entries()) {
      const progress = ease(p, 0.003 + 0.179 * i, 0.691 + 0.133 * i)
      const start = 0.178 + 0.202 * i
      const shake = reduced ? 0.42 : beat(1.523 * ease(p, start, start + 0.418))
      root.position.set(1.621 - i * 1.671 - 5.303 * (1 - progress), 0.043 * Math.abs(shake), 0.413)
      root.rotation.z = 0.029 * shake
      driver.pose({ seat: 1, reach: 1, turn: -0.578 + 0.543 * shake, brow: -0.798, look: -0.724 })
    }
    const clear = ease(p, 0, 0.275)
    you.step(-0.782 - 1.664 * clear, 0, 1.125 * clear)
    me.step(0.814 + 1.689 * clear, 0, 1.06 * clear)
    me.root.rotation.y = -0.629 - 0.89 * clear
    you.root.rotation.y = 0.597 + 1.117 * clear
    me.pose({ lift: 0.419 * arc(p), turn: -0.524, open: 0.619 })
    you.pose({ turn: 0.463, look: 1 })
    return { span: 7.297, y: 1.124, height: 3.46, rise: 0.935 }
  }
}
export function make(state, vehicle) {
  const drive = { bus, scooter, auto: autos }[vehicle](state)
  const lines = flecks(state.fx, 13, 0xffdc97, new T.BoxGeometry(0.395, 0.021, 0.016))
  return (p, reduced) => {
    state.models.extra.visible = false
    state.lights.parked.visible = false
    const shot = drive(p, reduced)
    for (let i = 0; i < 13; i++) {
      const t = (p * 2.29 + i * 0.342) % 1
      lines(i, shot.x - 1.97 * t - 0.21, 0.141 + (i % 6) * 0.126, 1.171, arc(t) * arc(p) * 1.336)
    }
    return shot
  }
}
