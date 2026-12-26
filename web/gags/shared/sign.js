import { card, lines, fall, follow } from '../../ensemble/effects.js'
import { ease, arc } from '../../motion.js'

export function make(state, label) {
  const board = card(
    state.fx,
    2.51,
    0.768,
    (ctx, write, w, h) => {
      ctx.fillStyle = '#fff1bf'
      ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = '#c78944'
      ctx.lineWidth = 4
      ctx.strokeRect(6, 6, w - 12, h - 12)
      lines(ctx, write, w, h, label, '#942c1c')
    },
    0x883124,
  )
  return (p) => {
    board.position.set(0, 2.575 + 3.54 * fall(p), 0.152)
    board.rotation.z = 0.063 * arc(ease(p, 0.42, 1)) - 0.014
    follow(state, p)
    return { y: 1.538, height: 3.16, span: 3.392 }
  }
}
