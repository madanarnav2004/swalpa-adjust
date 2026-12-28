import * as T from 'three'
import { group, place } from '../../models/library.js'
import { ease, arc } from '../../motion.js'
import { box } from '../../ensemble/effects.js'

// Hair and eyebrows share one skinned mesh. Separate by bone, not by a
// height cutoff, so both LODs keep their eyebrows when the hair lifts off.
function haircut(me, fx) {
  let hair
  me.root.traverse((m) => {
    if (m.isSkinnedMesh && m.material.name === 'SA · hair') hair = m
  })
  const original = hair.geometry
  const part = original.attributes.skinIndex
  const head = hair.skeleton.bones.findIndex((b) => b.name === 'head')
  const eyebrows = [],
    top = []
  for (let i = 0; i < original.index.count; i += 3) {
    const a = original.index.getX(i)
    const target = part.getX(a) === head ? top : eyebrows
    target.push(a, original.index.getX(i + 1), original.index.getX(i + 2))
  }
  const brows = original.clone()
  brows.setIndex(eyebrows)
  // Capture the actual quiff as a rigid object in world space.
  me.root.updateMatrixWorld(true)
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(part.count * 3), 3)
  const v = new T.Vector3()
  for (let i = 0; i < part.count; i++) {
    hair.getVertexPosition(i, v).applyMatrix4(hair.matrixWorld)
    positions.setXYZ(i, v.x, v.y, v.z)
  }
  geometry.setIndex(top)
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', original.attributes.color.clone())
  geometry.computeVertexNormals()
  const center = new T.Box3()
  for (const i of top) center.expandByPoint(v.fromBufferAttribute(positions, i))
  center.getCenter(v)
  geometry.translate(-v.x, -v.y, -v.z)
  const quiff = place(fx, new T.Mesh(geometry, hair.material))
  return {
    fly(p) {
      const cut = p >= 0.275
      hair.geometry = cut ? brows : original
      quiff.visible = cut
      const t = ease(p, 0.275, 0.936)
      quiff.position.set(
        0.706 - 1.182 * t,
        1.87 + 1.172 * arc(t) - 1.784 * t * t,
        0.337 + 0.568 * t,
      )
      quiff.rotation.z = t * Math.PI * 2
      quiff.rotation.y = 1.46 * t
    },
    restore() {
      hair.geometry = original
      brows.dispose()
    },
  }
}

export function make({ fx, models, me, you }) {
  const cut = haircut(me, fx)
  const clippings = models.batch('hair', 17, fx)
  const glint = group(fx, 0.804, 1.929, 0.46)
  for (const angle of [0, Math.PI / 2]) box(glint, 0.035, 0.251, 0.025, 0xffffdc).rotation.z = angle
  const play = (p) => {
    const zip = ease(p, 0.044, 0.277),
      off = ease(p, 0.277, 0.55)
    const blink = arc(ease(p, 0.226, 0.416)),
      reveal = ease(p, 0.349, 0.837)
    you.step(-0.474, 0, -0.057)
    you.pose({ turn: 0.352, reach: zip - off, open: 0.287, brow: zip, nod: -0.152 * off })
    me.step(0.686, 0, 0.218)
    me.root.rotation.y = -0.402
    me.pose({
      nod: 0.112 * blink,
      blink,
      turn: 0.25 * reveal,
      up: reveal,
      brow: reveal,
      open: 0.827 * reveal,
    })
    cut.fly(p)
    for (let i = 0; i < 17; i++) {
      const t = ease(p, 0.275 + i * 0.006, 0.83 + i * 0.009),
        s = i % 2 ? 1 : -1
      clippings(
        i,
        0.665 + s * (0.171 + t * (0.28 + (i % 6) * 0.192)),
        1.831 + 0.353 * arc(t) - 1.806 * t * t,
        0.477 + 0.549 * t * Math.sin(i),
        0.877 * ease(t, 0, 0.08),
        0,
        i,
        (i + 3.4) * t,
      )
    }
    glint.scale.setScalar(ease(p, 0.655, 0.816) + 0.682 * arc(ease(p, 0.73, 0.946)))
    glint.rotation.z = 1.42 * reveal
    return { x: 0.15, y: 1.351, span: 2.856, height: 2.765 }
  }
  play.dispose = cut.restore
  return play
}
