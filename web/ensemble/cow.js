import * as T from 'three'
import { group, pool } from '../models/library.js'
import { ball, solid } from './effects.js'
import { ease, arc } from '../motion.js'

// A small zebu folds her forelegs, settles onto the road and keeps chewing.
export function cow(parent) {
  const cream = 0xffe3b3,
    brown = 0x9f5529,
    black = 0x301f28
  const body = group(parent)
  const shade = pool(parent, 2.021, 1.09, 0x1a1629, 0.94)
  ball(body, cream, 0, 0, 0, 0.618, 0.357, 0.346)
  ball(body, brown, 0.308, 0.221, 0, 0.223, 0.233, 0.265)
  ball(body, brown, -0.324, 0.035, 0.005, 0.295, 0.313, 0.331)
  const head = group(body, 0.564, 0.39, 0.114)
  ball(head, cream, 0, 0, 0, 0.291, 0.337, 0.235)
  ball(head, brown, -0.124, 0.033, 0.091, 0.164, 0.211, 0.146)
  const muzzle = ball(head, 0xd8846a, 0, -0.151, 0.219, 0.229, 0.142, 0.124)
  const legs = []
  for (const s of [-1, 1]) {
    ball(head, brown, s * 0.308, 0.085, 0, 0.176, 0.077, 0.069).rotation.z = s * 0.28
    const horn = solid(head, new T.ConeGeometry(0.074, 0.264, 9), black, s * 0.19, 0.31, 0)
    horn.rotation.z = -s * 0.34
    ball(head, 0xfffaf0, s * 0.116, 0.059, 0.201, 0.075, 0.093, 0.054)
    ball(head, black, s * 0.116 - 0.009, 0.059, 0.249, 0.033, 0.043, 0.019)
    ball(head, black, s * 0.088, -0.135, 0.332, 0.03, 0.019, 0.018)
    for (const end of [-1, 1]) {
      const leg = group(body, end * 0.362, -0.142, 0.193 * s)
      ball(leg, cream, 0, -0.185, 0, 0.094, 0.244, 0.083)
      ball(leg, black, 0, -0.408, 0, 0.089, 0.076, 0.084)
      legs.push({ leg, end, s })
    }
  }
  const tail = group(body, -0.54, 0.126, 0)
  ball(tail, brown, 0, -0.262, 0, 0.026, 0.306, 0.026)
  ball(tail, black, 0, -0.563, 0, 0.063, 0.104, 0.063)
  ball(body, 0xffac24, 0.482, 0.109, 0.276, 0.087, 0.102, 0.086)
  return (p) => {
    const walk = ease(p, 0, 0.586),
      sit = ease(p, 0.59, 0.847)
    const step = Math.sin(walk * 4 * Math.PI)
    body.position.set(
      -3.45 * (1 - walk) - 0.086,
      0.632 - 0.268 * sit + 0.052 * Math.abs(step),
      1.218,
    )
    shade.position.set(body.position.x, 0.019, 1.218)
    tail.rotation.z = -0.43 - 0.27 * Math.sin(p * 13)
    head.rotation.y = 0.81 - 0.86 * ease(p, 0.495, 0.887)
    head.rotation.x = 0.24 * arc(sit)
    muzzle.position.y = -0.151 - 0.02 * Math.sin(28 * p)
    for (const { leg, s, end } of legs) leg.rotation.z = 0.423 * s * end * step + end * sit * 1.153
  }
}
