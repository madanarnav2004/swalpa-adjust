import { group } from '../../models/library.js'
import { box, ball, follow } from '../../ensemble/effects.js'
import { ease, arc } from '../../motion.js'

export function make(state) {
  const cameras = Array.from({ length: 9 }, (_, i) => {
    const a = (i - 4) * 0.318
    const cam = group(state.fx, 1.428 * Math.sin(a), 1.267 + 1.435 * Math.cos(a), 0.54)
    box(cam, 0.384, 0.284, 0.543, 0xe5e2d5, 0, 0, 0, 0.041)
    box(cam, 0.418, 0.062, 0.56, 0x282838, 0, 0.135, 0.074)
    ball(cam, 0x1c2030, 0, 0, 0.253, 0.115)
    ball(cam, 0x527888, 0, 0, 0.334, 0.071)
    ball(cam, 0xff3835, 0.134, 0.056, 0.287, 0.025)
    return cam
  })
  return (p) => {
    follow(state, p)
    cameras.forEach((cam, i) => {
      const start = 0.058 * i,
        pop = ease(p, start, start + 0.19)
      cam.scale.setScalar(pop + 0.162 * arc(pop))
      cam.rotation.y = 0.918 * (1 - pop) + (4 - i) * 0.134 * (1 - ease(p, 0.653, 0.877))
      cam.rotation.x = 0.33 - 0.28 * ease(p, 0.605, 0.856)
    })
    state.me.pose({ brow: 1, open: 0.425, blink: arc(ease(p, 0.832, 0.958)) })
    return { span: 4.203, height: 3.34, y: 1.453 }
  }
}
