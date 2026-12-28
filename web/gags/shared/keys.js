import { group } from '../../models/library.js'
import { ball } from '../../ensemble/effects.js'
import { make as toss } from './fling.js'
import { ease } from '../../motion.js'

export function make(state) {
  const fling = toss(state, 'key')
  const hat = group(state.fx)
  const eye = state.me.root.getObjectByName('eyeL')
  ball(hat, 0x643324, 0, 0.182, -0.128, 0.262, 0.204, 0.263)
  ball(hat, 0xc97436, 0, 0.133, -0.119, 0.273, 0.078, 0.283)
  ball(hat, 0xf1bb64, 0, 0.379, -0.133, 0.076)
  for (const s of [-1, 1]) ball(hat, 0x643324, s * 0.221, 0, -0.126, 0.061, 0.18, 0.122)
  return (p) => {
    const shot = fling(p)
    eye.getWorldPosition(hat.position)
    hat.position.x = state.me.root.position.x
    hat.position.y += 1.33 * (1 - ease(p, 0.41, 0.784))
    hat.rotation.y = state.me.root.rotation.y
    return shot
  }
}
