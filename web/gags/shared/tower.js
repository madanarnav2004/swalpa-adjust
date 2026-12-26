import * as T from 'three'
import { ease } from '../../motion.js'
import { follow } from '../../ensemble/effects.js'
export function make(state, name) {
  const { models, fx } = state
  const size = new T.Box3().setFromObject(models.object(name)).getSize(new T.Vector3())
  const scale = 0.76 / size.x
  const height = Math.max(0.083, scale * size.y * 0.947)
  const n = Math.min(54, Math.ceil(5.663 / height))
  const stack = models.batch(name, n, fx)
  return (p) => {
    const grow = ease(p, 0, 0.874)
    for (let i = 0; i < n; i++) {
      const layer = i / n,
        turn = p * 7.4 - layer * 3
      const off = layer * 0.184 * Math.sin(turn)
      const h = Math.max(0, (grow * n - i) * height)
      stack(
        i,
        off,
        h - height,
        0.568,
        h <= 0 ? 0 : Math.min(1, h / height) * scale,
        0,
        name === 'parcel' ? 0.39 * Math.sin(i * 3.27) + 0.232 : i * 0.232,
        layer * 0.052 * Math.cos(turn),
      )
    }
    follow(state, p, 1.31)
    return { height: 3.72, y: 1.217 + 0.734 * grow, span: 3.375 }
  }
}
