import { arc, beat, ease, mix } from '../motion.js'

export const duration = 1.171
export function play({ car, boy }, t, from, to) {
  const bounce = arc(t * 2.6) ** 2
  const lean = beat(t * 2.66)
  car.fare(mix(from, to, ease(t, 0, 0.49)))
  car.shell.position.y = car.wheels.position.y = bounce * 0.422
  car.wheels.rotation.z = car.shell.rotation.z = lean * 0.241
  car.garland.rotation.z = 0.31 * beat((t - 0.057) * 2.66)
  car.driver.pose({
    seat: 1,
    reach: 0,
    lift: 1,
    tilt: -lean * 0.307,
    lag: lean,
    turn: -1.1,
    open: 0.54,
  })
  boy.hip.position.y = 0.806 + 0.234 * bounce
  boy.pose({ turn: 0.41, lift: 0.796, open: 0.87, brow: 1, nod: lean * 0.13 })
  return { span: 5.688, y: 1.777, rise: 3.912 }
}
