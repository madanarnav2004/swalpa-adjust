import { monkeyCap } from '../../ensemble/wardrobe.js'
import { make as toss } from './fling.js'
import { ease } from '../../motion.js'

export function make(state) {
  const fling = toss(state, 'key')
  const hat = monkeyCap(state)
  const eye = state.me.root.getObjectByName('eyeL')
  return (p) => {
    const shot = fling(p)
    eye.getWorldPosition(hat.position)
    hat.position.x = state.me.root.position.x
    hat.position.y += 1.33 * (1 - ease(p, 0.41, 0.784))
    hat.rotation.y = state.me.root.rotation.y
    return shot
  }
}
