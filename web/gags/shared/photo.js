import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { group, place } from '../../models/library.js'
import { card, fall, follow, lines, box } from '../../ensemble/effects.js'
import { ease, arc } from '../../motion.js'

export function make(state, caption) {
  const frame = group(state.fx)
  box(frame, 1.534, 1.54, 0.079, 0xbc7c2d)
  box(frame, 1.414, 1.418, 0.016, 0x562b29, 0, 0, 0.052)
  box(frame, 1.343, 1.343, 0.024, 0x7caaa2, 0, 0, 0.086)
  const model = place(frame, clone(state.me.root), 0, -0.683, 0.163)
  model.scale.setScalar(0.613)
  model.rotation.y = 0.18
  card(
    frame,
    1.374,
    0.348,
    (ctx, write, w, h) => {
      ctx.fillStyle = '#fee5ac'
      ctx.fillRect(0, 0, w, h)
      lines(ctx, write, w, h, caption, '#4e242b')
    },
    0xb97332,
  ).position.set(0, -0.553, 0.336)
  return (p) => {
    frame.position.set(0, 1.644 + fall(p) * 2.9, 0.516)
    frame.rotation.z = -0.081 + 0.153 * arc(ease(p, 0.408, 0.932))
    follow(state, p, 0.25)
    state.me.step(1.086, 0, 0.071)
    state.you.step(-1.081, 0, state.counter ? -0.675 : 0)
    return { span: 3.495, height: 2.86, y: 1.305 }
  }
}
