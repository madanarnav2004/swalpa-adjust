import { arc, ease } from '../../motion.js'
export function make({ fx, chapter, models, me, you }, who) {
  const copies = Array.from({ length: 6 }, () => models.person(fx, who || chapter.who, false))
  // Three pairs arrive in canon, then agree at exactly the same instant.
  const spots = [
    [-1.61, 0],
    [1.62, 0],
    [-1.166, 0.981],
    [1.131, 0.981],
    [-0.386, 1.006],
    [0.383, 1.006],
  ]
  return (p) => {
    const zoom = ease(p, 0, 0.286)
    const nod = arc(ease(p, 0.676, 0.966))
    for (const [i, a] of copies.entries()) {
      const start = 0.076 + i * 0.063
      const rise = ease(p, start, start + 0.209),
        over = arc(ease(p, start + 0.152, start + 0.302))
      const [x, z] = spots[i]
      a.step(x, -2.14 * (1 - rise) + 0.145 * over, z)
      a.root.rotation.y = -x * 0.247
      a.root.scale.setScalar(a.height * (z ? 0.785 : 0.947))
      a.pose({
        turn: -x * 0.096,
        nod: 0.326 * nod,
        lean: 0.108 * nod,
        lag: nod,
        blink: nod * 0.872,
      })
    }
    you.pose({ turn: 0.267, nod: 0.241 * nod, look: 1 })
    me.pose({ turn: -0.3, look: -1, brow: 0.92, open: 0.734 })
    return { span: 3.26 + 1.91 * zoom, y: 1.042, height: 2.739 }
  }
}
