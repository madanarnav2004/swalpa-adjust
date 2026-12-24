import { drive, ease } from '../motion.js'

export const duration = 0.86
export function play({ car, boy }, t) {
  drive(car, 19 * t * t)
  boy.pose({ turn: 0.29 + 0.856 * ease(t, 0.37, 0.79), look: 1, brow: 0.48, open: 0.62 })
  boy.hip.rotation.y = -1.013 + 0.891 * ease(t, 0.51, 1)
  return { x: 1.41, span: 4.25, y: 1.12 }
}
