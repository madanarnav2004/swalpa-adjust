import { drive, ease, ride } from '../motion.js'

export const duration = 1.2
export function play({ car, aunty }, t, from, to, reduced) {
  const go = reduced ? 0 : ease(t, 0.615, 1) ** 2
  aunty.hip.visible = true
  ride(aunty, t, 2.563, 0.822, 1.293, car.bench)
  drive(car, go * 17)
  aunty.hip.position.x += 17 * go
  return { x: go * 0.97, span: 5.7 }
}
