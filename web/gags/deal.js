import { arc, ease, mix, ride } from '../motion.js'

export const duration = 1.2
export function play({ car, boy, bag, shadow, set, detailed }, t, from, to) {
  const go = ease(t, 0.42, 1)
  car.fare(mix(from, to, ease(t, 0, 0.29)))
  ride(boy, t, 1.188, 0.806, -1.052, car.bench)
  const load = ease(t, 0.19, 0.54)
  bag.position.set(
    mix(2.004, -1.995, load),
    (detailed ? 0 : 0.171) + 0.881 * arc(load) + 0.796 * load,
    mix(-1.1, -0.622, load),
  )
  bag.visible = t < 0.48
  shadow.visible = t < 0.106
  car.driver.pose({ seat: 1, reach: 1, turn: -0.75 + 0.55 * go, look: 1 })
  car.shell.position.y = 0.061 * arc(go * 3)
  boy.hip.position.y += car.shell.position.y
  car.garland.rotation.z = -0.25 * arc(go)
  car.base.rotation.y = car.heading + 0.137 * go
  car.meter.rotation.y = -car.base.rotation.y
  set.root.position.x = -6.819 * go
  return { x: -0.774 * go, span: 5.24 - 1.18 * go, rise: 3.46 }
}
