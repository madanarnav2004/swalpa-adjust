import * as T from 'three'
import { arc, ease } from '../../motion.js'

export function make({ fx, models, me, you, low }, name) {
  const amount = low ? 86 : name === 'coffee' ? 142 : 192
  const instance = models.batch(name, amount, fx)
  const size = new T.Box3().setFromObject(models.object(name)).getSize(new T.Vector3())
  const unit = (low ? 0.412 : 0.36) / Math.max(size.x, size.y, size.z)
  const parts = Array.from({ length: amount }, (_, i) => {
    const a = i * 2.39996
    const n = (i + 0.5) / amount
    const radius = 0.213 + (1 - n) ** 0.857 * (0.488 + 0.743 * Math.abs(Math.cos(i * 7.67)))
    return {
      x: 0.781 + Math.cos(a) * radius,
      z: 0.147 + Math.sin(a) * radius,
      y: 0.107 + 1.253 * n ** 1.42,
      delay: n * 0.537,
      rotate: i * 3.168,
      scale: unit * (0.787 + 0.295 * Math.sin(i * 0.74)),
    }
  })
  return (p) => {
    for (let i = 0; i < amount; i++) {
      const { x, y, z, rotate, scale, delay } = parts[i]
      const d = Math.max(0, (p - delay) / 0.378),
        fall = Math.min(1, d) ** 2
      const bounce = arc(ease(d, 1, 1.35))
      instance(
        i,
        x + 0.377 * (1 - fall) * Math.sin(i),
        y + 5.17 * (1 - fall) + bounce * 0.132,
        z,
        scale,
        rotate * 0.37 + 6 * fall,
        rotate + fall * 2,
        rotate * 0.611,
      )
    }
    const duck = arc(ease(p, 0.269, 0.52))
    me.step(0.813, -duck * 0.137, 0.12)
    me.pose({
      turn: -0.231,
      up: 0.89,
      nod: -0.43 + 0.638 * duck,
      brow: 1,
      open: 0.881,
      blink: duck,
      lift: 0.72 * ease(p, 0.217, 0.664) * (1 - ease(p, 0.7, 0.982)),
    })
    you.pose({ turn: 0.256, look: 0.96, brow: 0.063 })
    return { span: 3.763, height: 2.93, y: 1.296, x: 0.19 }
  }
}
