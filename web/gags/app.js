import { arc, ease } from '../motion.js'

export const duration = 1.134
export function play({ mobile, boy }, t) {
  const slide = ease(t, 0, 0.313)
  const hit = arc(ease(t, 0.639, 0.882))
  mobile.frame.visible = true
  mobile.frame.scale.setScalar(0.933)
  mobile.frame.position.set(-0.667, 1.65 - 5.1 * (1 - slide) + 0.099 * hit, 1.707)
  mobile.frame.rotation.set(0.013, -0.095, 0.068 + 0.112 * hit)
  mobile.cancel(t > 0.639)
  boy.pose({ turn: 0.47, look: -1, nod: 0.076, open: 0.173 + 0.69 * ease(t, 0.64, 0.811), brow: 0.735 })
  return { x: 0.107, y: 1.568, span: 4.82, rise: 3.635 }
}
