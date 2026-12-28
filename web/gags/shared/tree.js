import * as T from 'three'
import { group, pool } from '../../models/library.js'
import { follow, solid } from '../../ensemble/effects.js'
import { arc, ease } from '../../motion.js'

export function make(state, count) {
  const { fx, lights } = state
  const trees = Array.from({ length: Number(count) }, (_, i) => {
    const side = i % 2 ? 1 : -1,
      x = side * Math.ceil(i / 2) * 0.849
    const root = group(fx, x, 0, i === 0 ? 0.369 : -0.773)
    const canopy = group(root, 0, 2.373, 0)
    const pink = i % 2 === 0
    solid(root, new T.CylinderGeometry(0.055, 0.124, 2.426, 9), 0x754833, 0, 1.211, 0)
    for (const s of [-1, 1]) {
      solid(
        root,
        new T.CylinderGeometry(0.031, 0.062, 0.791, 7),
        0x754833,
        s * 0.166,
        2.03,
        0,
      ).rotation.z = -s * 0.54
    }
    const colors = pink ? [0xf57995, 0xec617f, 0xffb494] : [0x71a438, 0x3e713a, 0xadc345]
    const crown = new T.InstancedMesh(
      new T.IcosahedronGeometry(0.343, 1),
      new T.MeshStandardMaterial({ flatShading: true }),
      11,
    )
    canopy.add(crown)
    const branch = new T.Object3D()
    for (let j = 0; j < 11; j++) {
      const a = j * 2.4,
        r = j < 7 ? 0.394 : 0.237
      branch.position.set(r * Math.cos(a), j < 7 ? 0 : 0.313, r * Math.sin(a))
      branch.rotation.z = a
      branch.updateMatrix()
      crown.setMatrixAt(j, branch.matrix)
      crown.setColorAt(j, new T.Color(colors[j % 3]))
    }
    pool(root, 1.22, 0.615, 0x2b1d36, 0.824).position.y = 0.02
    return (p) => {
      const grow = ease(p, 0.043 + i * 0.082, 0.63 + i * 0.082)
      const size = i === 0 ? 1.06 : 0.83 + 0.16 * (i % 2)
      root.scale.setScalar(size * grow)
      canopy.scale.setScalar(ease(grow, 0.35, 0.95))
      canopy.rotation.y = 1.67 * grow
    }
  })
  return (p, reduced) => {
    for (const tree of trees) tree(p)
    const night = reduced ? 0 : arc(p * 2) ** 2
    lights.sun.intensity = lights.key * (1 - night * 0.84)
    lights.sky.intensity = lights.ambient * (1 - night * 0.76)
    follow(state, p, -0.45 + 1.4 * ease(p, 0.14, 0.65))
    return { span: trees.length === 1 ? 3.937 : 4.93, height: 3.829, y: 1.676 }
  }
}
