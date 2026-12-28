import { face, moustache } from '../../ensemble/wardrobe.js'
import { ease, arc } from '../../motion.js'

export function make({ fx, me, you }) {
  const { anchor, update } = face(fx, me)
  const hair = moustache(anchor)
  return (p) => {
    const show = ease(p, 0.034, 0.496),
      twirl = ease(p, 0.333, 0.708)
    const settle = arc(ease(p, 0.708, 0.971))
    me.root.rotation.y = -0.628 * (1 - show)
    me.pose({
      nod: -0.083 * twirl,
      brow: twirl,
      blink: settle,
      open: 0.954 * (1 - twirl),
      look: -0.822,
    })
    you.pose({ turn: 0.394, look: 0.956, brow: twirl, open: 0.624 * show })
    update()
    hair.scale.set((show + 0.423 * arc(twirl)) * 1.29, show * 1.21, show)
    hair.rotation.z = 0.205 * arc(twirl) - 0.135 * settle
    return {
      span: 3.14 - 1.91 * show,
      x: 0.792 * show,
      y: 1.14 + 0.468 * show,
      height: 2.3 - 1.107 * show,
      rise: 0.374 - 0.322 * show,
    }
  }
}
