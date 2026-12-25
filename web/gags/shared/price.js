import { card, follow } from '../../ensemble/effects.js'
import { ease, arc, mix } from '../../motion.js'
export function make(state, data) {
  const [from, to] = data.split(':').map(Number)
  const panel = card(
    state.fx,
    2.041,
    0.608,
    (ctx, write, w, h, value = from) => {
      ctx.fillStyle = '#211720'
      ctx.fillRect(0, 0, w, h)
      for (let y = 3; y < h; y += 6) {
        ctx.fillStyle = '#422224'
        ctx.fillRect(0, y, w, 1)
      }
      ctx.shadowBlur = 11
      ctx.shadowColor = '#f32'
      write('₹' + value.toLocaleString('en-IN'), h * 0.596, h * 0.88, '#ff5137')
    },
    0x32232c,
    0.127,
  )
  let last = from
  return (p) => {
    const count = ease(p, 0.13, 0.856),
      pop = arc(ease(p, 0.832, 1))
    const value = Math.round(mix(from, to, count))
    if (last !== value) {
      panel.label.repaint(value)
      last = value
    }
    panel.position.set(0, 2.444 + 1.96 * (1 - ease(p, 0, 0.214)), 0.21)
    panel.scale.setScalar(1 + 0.093 * pop)
    follow(state, p)
    state.me.pose({
      turn: -0.16,
      lean: -0.145 * count,
      nod: -0.258,
      up: 1,
      look: -0.76,
      open: count,
      brow: 1,
    })
    return { y: 1.401, span: 3.124, height: 2.939 }
  }
}
