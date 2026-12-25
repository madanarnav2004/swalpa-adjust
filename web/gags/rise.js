import { arc, ease, mix } from '../motion.js'

export const duration = 1.17
export function play({ fleet, car, boy, detailed }, t, from, to) {
  boy.crowd?.(true)
  car.driver.crowd?.(true)
  const lift = ease(t, 0, 0.384)
  car.fare(mix(from, to, lift))
  car.meter.position.y = 2.707 + 0.529 * lift - 0.171 * arc(ease(t, 0.384, 0.639))
  car.meter.scale.setScalar(1 + 0.303 * lift)
  car.driver.pose({ seat: 1, reach: 1, turn: -1.028, up: 1, brow: lift, open: lift * 0.657 })
  fleet.slice(1).forEach(({ base, meter, driver, shell }, i) => {
    base.visible = true
    meter.visible = false
    const u = ease(t, 0.211 + 0.12 * i, 0.707 + 0.12 * i)
    const sign = i === 0 ? -1 : 1
    const x = detailed ? [-3.031, 3.354, 2.007][i] : [-3.761, 3.994, 2.027][i]
    base.position.set(x + (1 - u) * sign * 8, 0, [0.482, 0.162, 0.234][i])
    base.rotation.y = [-1.362, -1.804, -1.69][i]
    shell.rotation.z = 0.062 * arc(u)
    driver.pose({ seat: 1, reach: 1, turn: [0.343, -0.285, -0.291][i], up: 1, open: 0.68 })
  })
  boy.pose({ look: -1, up: 1, nod: -0.16, turn: 0.18, open: 0.795 })
  return { span: detailed ? 7.64 : 9.145, y: 1.607, z: 0.67, rise: 4.2 }
}
