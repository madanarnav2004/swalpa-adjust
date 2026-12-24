import { group, model, place, pool } from './library.js'

export function suitcase(parent) {
  const bag = group(parent)
  place(bag, model('suitcase').case)
  pool(bag, 1.28, 0.79, 0x261122, 0.74).position.y = 0.008
  return bag
}
