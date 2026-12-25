import { ease, arc } from '../../motion.js'
export function make({ you, me, counter }) {
  return (p) => {
    const turn = ease(p, 0, 0.258),
      stride = Math.sin(27 * p)
    const distance = Math.max(0, (p - 0.128) / 0.872) ** 1.45
    you.root.rotation.y = 0.597 - 2.163 * turn
    you.step(
      -0.801 + 0.162 * arc(turn) - 3.28 * distance,
      0.136 * Math.abs(stride) * turn,
      counter ? -0.698 : -0.172,
    )
    you.pose({
      step: stride * 0.969,
      turn: -0.53 * (1 - turn),
      look: -1,
      lean: 0.398 * turn,
      lag: stride,
      lift: 0.118,
    })
    me.pose({ turn: -0.284 - 0.465 * turn, look: -1, open: 0.247, brow: 0.512 })
    return { span: 3.477, x: -0.122 * turn }
  }
}
