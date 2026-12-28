import { group, place } from '../../models/library.js'
import { onScale } from './scale.js'

export function make(state, data) {
  const [prop, label] = data.split(':')
  return onScale(state, label, (pan) => {
    const fruit = group(pan)
    for (const [x, y, z, r] of [
      [-0.242, -0.08, -0.036, -0.31],
      [0.24, -0.08, 0.032, 0.238],
      [0, 0.308, 0, -0.227],
    ]) {
      const tomato = place(fruit, state.models.object(prop), x, y, z)
      tomato.rotation.z = r
      tomato.scale.setScalar(1.926)
    }
    return fruit
  })
}
