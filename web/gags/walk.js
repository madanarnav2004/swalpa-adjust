import { beat, ease } from '../motion.js'

export const duration = 1.2
export function play({ car, boy, bag, set }, t) {
  const turn = ease(t, 0, 0.234)
  const pace = beat((t - 0.11) * 1.843) * turn
  boy.hip.rotation.y = -1.013 + turn * 2.309
  boy.hip.position.y = 0.806 + 0.042 * pace * pace
  boy.pose({ step: pace * 0.56, look: 1, turn: 0.27 * (1 - turn) })
  car.driver.pose({ seat: 1, reach: 1, turn: -0.75 + 0.684 * turn, look: 1 })
  bag.position.x = 2.004 + 0.044 * turn
  bag.rotation.z = -0.18 * turn
  set.root.position.x = -1.825 * turn * t
  return { x: 0.055, span: 5.246 }
}
