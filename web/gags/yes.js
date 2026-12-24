import { arc, beat, ease } from '../motion.js'

export const duration = 0.98
export function play({ car, boy, fx }, t) {
  const jump = ease(t, 0.214, 0.908)
  const dip = arc(ease(t, 0.12, 0.31))
  car.driver.pose({
    seat: 1,
    reach: 1,
    turn: -0.72,
    look: 1,
    nod: 0.31 * beat(ease(t, 0, 0.54)),
    lag: beat(ease(t, 0.08, 0.63)),
    brow: 0.76,
    open: 0.42,
  })
  boy.hip.position.y = 0.806 - 0.104 * dip + 0.497 * arc(jump)
  boy.pose({
    lift: ease(t, 0.173, 0.58),
    look: -1,
    turn: 0.27,
    open: 0.94,
    brow: 0.86,
    lean: 0.21 * dip,
  })
  if (t > 0.25) fx.burst(ease(t, 0.25, 1))
}
