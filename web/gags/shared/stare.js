import { ease, mix } from '../../motion.js'

export function make({ you, me, counter }) {
  return (p) => {
    // Eyes have already moved. Hold the shoulders back until the head has turned.
    const head = ease(p, 0, 0.52),
      body = ease(p, 0.22, 0.93)
    you.root.rotation.y = 0.598 * (1 - body)
    you.pose({
      turn: 0.25 * (1 - head) - 0.56 * (head - body),
      look: 0,
      open: 0.052,
      brow: 0.32 * head,
      nod: 0.055 * body,
    })
    me.pose({ turn: -0.18, look: -1, open: 0.099 })
    return {
      span: mix(1.7, 1.4, body),
      x: -0.8,
      y: 1.627,
      z: counter ? -0.655 : 0,
      height: 1.027,
      rise: 0.09,
    }
  }
}
