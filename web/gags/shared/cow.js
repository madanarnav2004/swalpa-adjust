import { cow } from '../../ensemble/cow.js'
import { ease } from '../../motion.js'

export function make({ me, you, fx }) {
  const cross = cow(fx)
  return (p) => {
    cross(p)
    const watch = ease(p, 0, 0.538),
      sit = ease(p, 0.59, 0.847)
    me.pose({
      turn: -0.517 + 0.653 * watch,
      look: -1,
      nod: 0.28 * watch + 0.22 * sit,
      up: -watch,
      open: 0.493,
    })
    you.pose({ turn: -0.863 + 0.981 * watch, look: 1, nod: 0.247 * watch + 0.17 * sit, up: -watch })
    you.step(-0.851 - 0.353 * watch, 0, -0.094)
    me.step(0.796 + 0.412 * watch, 0, 0.08)
    return { span: 3.804, y: 1.056, rise: 0.798, height: 2.817 }
  }
}
