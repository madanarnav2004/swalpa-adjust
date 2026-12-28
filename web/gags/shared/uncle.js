import * as T from 'three'
import { group } from '../../models/library.js'
import { monkeyCap, face, moustache } from '../../ensemble/wardrobe.js'
import { solid, box } from '../../ensemble/effects.js'
import { ease, arc } from '../../motion.js'

export function make(state) {
  const { me, you } = state
  const { anchor, update } = face(state.fx, me)
  const hat = monkeyCap(state)
  anchor.add(hat)
  const tache = moustache(anchor)
  const glasses = group(anchor, 0, 0, 0.078)
  for (const s of [-1, 1]) {
    solid(glasses, new T.TorusGeometry(0.087, 0.012, 8, 24), 0xb18a42, s * 0.103, 0, 0)
    box(glasses, 0.014, 0.018, 0.229, 0x48352b, s * 0.192, 0, -0.115)
  }
  box(glasses, 0.044, 0.013, 0.012, 0x513021)
  return (p) => {
    const drop = ease(p, 0.083, 0.466),
      bob = arc(ease(p, 0.466, 0.644)),
      age = ease(p, 0.584, 0.917)
    me.root.rotation.y = -0.61 + 0.456 * drop
    me.pose({
      turn: 0,
      nod: 0.137 * bob,
      open: 0.045,
      look: -0.776,
      brow: 1 - age,
      blink: bob,
      lean: 0.086 * age,
    })
    you.pose({ turn: 0.336, look: 1, brow: drop, open: 0.379 * age, lean: -0.11 * age })
    update()
    hat.position.y = 1.964 * (1 - drop) + 0.104 * bob
    hat.rotation.z = 0.531 * (1 - drop) - 0.091 * bob
    glasses.scale.setScalar(ease(p, 0.413, 0.58) + 0.157 * arc(ease(p, 0.58, 0.714)))
    tache.scale.setScalar(age)
    return {
      span: 3.13 - drop * 0.944,
      x: 0.699 * drop,
      y: 1.13 + drop * 0.273,
      height: 2.384 - 0.493 * drop,
    }
  }
}
