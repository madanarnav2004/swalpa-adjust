import { beat, ease } from '../motion.js'

export const duration = 1.2
export function play({ fleet, boy, bag, shadow, detailed }, t) {
  // The camera cuts to the reverse as they brake. The last 0.88 seconds belong to the heads.
  const shock = beat(ease(t, 0.265, 1))
  const follow = beat(ease(t, 0.33, 1))
  const drag = beat(ease(t, 0.394, 1))
  const glance = beat(ease(t, 0.214, 0.94))
  const cars = [fleet[1], fleet[0], fleet[2], fleet[3]]
  boy.crowd?.(true)
  cars.forEach(({ base, shell, driver, garland, meter }, i) => {
    driver.crowd?.(true)
    const inLine = ease(t, i * 0.037, 0.147 + i * 0.037)
    base.visible = true
    meter.visible = false
    base.rotation.y = -Math.PI / 2
    const x = detailed ? [-2.1, -0.99, 0.99, 2.1][i] : (i - 1.5) * 1.687
    base.position.set(x, 0, -0.85 - (1 - inLine) * 3.12)
    shell.rotation.z = -0.052 * beat(inLine)
    driver.pose({
      seat: 1,
      reach: 1,
      turn: -0.64 * shock,
      tilt: 0.27 * shock - 0.12,
      lean: 0.042 * follow,
      twist: -0.123 * follow,
      look: -glance,
      lag: drag,
      brow: -0.24,
    })
    garland.rotation.x = 0.11 * drag
  })
  // He is already sitting there in the reverse. No blink, no flinch.
  bag.position.set(0, 0.01, 2.015)
  bag.rotation.y = 0
  bag.scale.setScalar(1.127)
  if (detailed) {
    boy.hip.scale.copy(bag.scale)
    boy.hip.position.set(0, bag.position.y + 0.633 * bag.scale.y - 0.074, bag.position.z)
  } else boy.hip.position.set(0, 0.827, 2.135)
  boy.hip.rotation.y = 0
  boy.pose({ seat: 1, brow: 1, open: 0.74 })
  shadow.visible = false
  return { x: 0, y: 1.095, span: detailed ? 4.6 : 6.046, rise: 2.75, z: 0.902 }
}
