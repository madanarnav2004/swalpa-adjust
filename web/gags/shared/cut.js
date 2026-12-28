import { pool } from '../../models/library.js'
import { follow } from '../../ensemble/effects.js'
import { ease, arc } from '../../motion.js'

export function make(state) {
  const stack = state.models.batch('cash', 10, state.fx)
  pool(state.fx, 1.61, 0.78, 0x1e1129, 0.87).position.set(0, 0.019, 0.53)
  return (p) => {
    const rise = ease(p, 0, 0.349)
    follow(state, p, 0.28 * rise)
    for (let i = 0; i < 10; i++) {
      const fly = i < 8 ? 0 : ease(p, i === 9 ? 0.35 : 0.539, i === 9 ? 0.813 : 1)
      const angle = i % 2 ? 1 : -1
      stack(
        i,
        angle * fly * 3.6,
        0.014 + i * 0.216 * rise + 0.894 * arc(fly),
        0.53,
        1.95 * rise,
        0,
        0.124 * angle,
        angle * fly * 6.3,
      )
    }
    state.you.pose({
      reach: 0.62 * arc(ease(p, 0.2, 0.87)),
      turn: 0.26,
      look: 1,
      blink: 0.42 * arc(p),
    })
    return { span: 3.264, height: 2.91, y: 1.185 }
  }
}
