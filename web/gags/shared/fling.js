import * as T from 'three'
import { group, place } from '../../models/library.js'
import { arc, ease, mix } from '../../motion.js'
import { flecks } from '../../ensemble/effects.js'
export function make({ fx, models, me, you }, name) {
  const pivot = group(fx)
  const item = place(pivot, models.object(name))
  const box = new T.Box3().setFromObject(item)
  const size = box.getSize(new T.Vector3())
  item.position.copy(box.getCenter(new T.Vector3())).negate()
  pivot.scale.setScalar(0.523 / Math.max(size.x, size.y, size.z))
  const rays = flecks(fx, 12, 0xffd675, new T.BoxGeometry(0.029, 0.119, 0.019))
  const hands = ['handL', 'handR'].map((k) => me.root.getObjectByName(k))
  const left = new T.Vector3(),
    right = new T.Vector3()
  return (p) => {
    const wind = arc(ease(p, 0, 0.271)),
      flight = Math.min(1, Math.max(0, (p - 0.145) / 0.652))
    const catchIt = ease(p, 0.593, 0.793),
      recoil = arc(ease(p, 0.779, 0.951))
    const lift = ease(p, 0.812, 1)
    you.pose({ turn: 0.242, look: 1, reach: 0.771 * wind, lean: 0.18 * wind, brow: 0.338 })
    me.root.rotation.y = -0.57 + 0.32 * catchIt
    me.pose({
      turn: -0.125,
      up: arc(flight),
      nod: -0.507 * arc(flight),
      lean: 0.202 * recoil,
      open: 0.788,
      brow: 0.989,
      reach: 0.765 * catchIt + 0.168 * lift,
      lift: 0.192 * arc(flight) + 0.209 * lift,
    })
    hands[0].getWorldPosition(left)
    hands[1].getWorldPosition(right)
    const target = left.add(right).multiplyScalar(0.5)
    pivot.position.set(
      mix(-0.67, target.x, flight),
      mix(1.229 + 0.266 * wind, target.y + (name === 'key' ? 0 : 0.162), flight) +
        1.267 * 4 * flight * (1 - flight),
      mix(0.293, target.z + 0.066, flight),
    )
    if (name === 'key') pivot.rotation.set(0, -0.15, (Math.PI * 2 - 1.033) * flight)
    else pivot.rotation.set(0, flight * 2.349, Math.PI * 2 * flight)
    for (let i = 0; i < 12; i++) {
      const a = (2 * Math.PI * i) / 12
      rays(
        i,
        pivot.position.x + 0.412 * Math.sin(a),
        pivot.position.y + 0.408 * Math.cos(a),
        pivot.position.z,
        arc(ease(p, 0.761, 1)),
        -a,
      )
    }
    return { y: 1.389, span: 3.262, height: 2.96 }
  }
}
