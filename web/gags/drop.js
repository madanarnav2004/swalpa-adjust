import { arc, ease, mix } from '../motion.js'

export const duration = 0.883
export function play({ car }, t, from, to) {
  const fall = ease(t, 0.061, 0.676)
  const bounce = arc(ease(t, 0.676, 1))
  car.fare(mix(from, to, fall))
  car.meter.position.y = 2.707 + 0.25 * arc(fall) - 0.055 * fall + 0.132 * bounce
  car.meter.rotation.z = 0.073 * bounce
  car.driver.pose({
    seat: 1,
    reach: 1,
    turn: -1.12,
    look: 0,
    up: 1,
    nod: -0.34 * fall + 0.114 * bounce,
    lag: -bounce,
    open: 0.39,
    brow: 0.92,
  })
  return { x: -0.89, y: 1.76, span: 3.97, rise: 3.39 }
}
