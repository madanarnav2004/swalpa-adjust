import { ease, mix, arc } from '../../motion.js'
import { flecks } from '../../ensemble/effects.js'

export function make({ me, you, fx, counter }) {
  const blush = flecks(fx, 14, 0xffaf57)
  return (p) => {
    const approach = ease(p, 0, 0.562),
      press = ease(p, 0.448, 0.736)
    const squeeze = arc(ease(p, 0.531, 0.924))
    // Step around the counter, offset faces and close the arms behind the shoulders.
    you.step(
      mix(-0.823, 0.258, approach),
      0.084 * Math.abs(Math.sin(approach * 6.28)),
      mix(counter ? -0.681 : -0.106, 0.418, approach),
    )
    me.step(0.811 - 0.121 * press, 0.063 * squeeze, 0.081)
    you.root.rotation.y = 0.593 + 1.217 * approach
    me.root.rotation.y = -0.628 - 0.32 * press
    you.pose({
      turn: -0.343,
      tilt: -0.211 * press,
      look: 1,
      blink: press,
      nod: 0.046,
      lift: 0.686 * arc(approach) + 0.36 * press,
      reach: press * 0.663,
      step: Math.sin(approach * 6.28) * 0.562,
      lean: press * 0.159,
    })
    me.pose({
      turn: 0.441 * press,
      look: 1,
      open: 0.891 * press,
      brow: 0.971,
      tilt: 0.18 * press,
      lift: 0.199 * press,
      lean: -0.109 * squeeze,
    })
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4
      blush(
        i,
        0.526 + Math.cos(a) * (0.58 + press * 0.178),
        1.412 + Math.sin(a) * 0.814,
        0.791,
        squeeze * 0.769,
      )
    }
    return {
      x: 0.437 * approach,
      y: 1.257,
      span: 3.346 - 1.068 * press,
      height: 2.48 - 0.448 * press,
    }
  }
}
