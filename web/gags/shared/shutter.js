import { group } from '../../models/library.js'
import { box, card, follow } from '../../ensemble/effects.js'
import { ease, arc } from '../../motion.js'

export function make(state, label) {
  const door = group(state.fx)
  for (let i = 0; i < 12; i++)
    box(door, 1.38, 0.176, 0.086, i % 2 ? 0x4a6666 : 0x526d6f, 0, 0.093 + i * 0.181, 0)
  box(door, 1.436, 0.12, 0.125, 0x263741, 0, 0.061, 0.032)
  const notice = card(
    door,
    1.291,
    0.458,
    (ctx, write, w, h) => {
      ctx.fillStyle = '#9f251f'
      ctx.fillRect(0, 0, w, h)
      write(label, h * 0.59, h * 0.66, '#fff4d4')
    },
    0xffca52,
  )
  notice.position.set(0, 1.29, 0.121)
  return (p) => {
    const landing = ease(p, 0, 0.558)
    const rattle = arc(ease(p, 0.558, 0.739))
    door.position.set(0, 0.018 + 3.7 * (1 - landing) + 0.087 * rattle, 0.322)
    notice.rotation.x = (1 - ease(p, 0.49, 0.874)) * Math.PI
    notice.rotation.z = 0.069 * rattle - 0.043
    follow(state, p, 1 - landing)
    state.you.step(-1.046, 0, -0.107)
    state.me.step(1.063, 0, 0.12)
    return { span: 3.5, y: 1.186, height: 2.57 }
  }
}
