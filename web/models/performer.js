import * as THREE from 'three'

const sides = ['L', 'R']
const degrees = Math.PI / 180

// The GLBs share the same 25-joint rig. Express poses in upright, +Z-facing
// character space, then rotate each joint about its own Blender rest axes.
export function rigPerson(scene, driving) {
  scene.updateMatrixWorld(true)
  const joints = {}
  const angles = new THREE.Euler(0, 0, 0, 'YZX')
  const delta = new THREE.Quaternion()
  scene.traverse((bone) => {
    if (!bone.isBone) return
    const rest = bone.getWorldQuaternion(new THREE.Quaternion())
    const parent = bone.quaternion.clone().multiply(rest.clone().invert())
    const origin = bone.position.clone()
    joints[bone.name] = {
      rotate(x, y = 0, z = 0) {
        delta.setFromEuler(angles.set(x, y, z))
        bone.quaternion.copy(parent).multiply(delta).multiply(rest)
      },
      raise(amount) {
        bone.position.y = origin.y + amount
      },
      blink(amount) {
        bone.scale.z = 1 - 0.94 * amount
      },
    }
  })
  const { spine, head, jaw } = joints
  let elevation = 0
  function glance(x) {
    for (const side of sides) {
      const inward = side === 'L' ? -1 : 1
      joints['eye' + side].rotate(elevation, x * 10 + inward * 0.09)
    }
  }
  function pose({
    seat = 0,
    reach = 0,
    lift = 0,
    step = 0,
    turn = 0,
    nod = 0,
    tilt = 0,
    lean = 0,
    look = 0,
    up = 0,
    blink = 0,
    brow = 0,
    open = 0.18,
    lag = 0,
    twist = 0,
  } = {}) {
    spine.rotate(lean, twist)
    head.rotate(nod, driving ? 1.25 * turn : turn, tilt + 0.035 * lag)
    jaw.rotate(Math.min(1.4, open) * 18 * degrees)
    elevation = (driving ? 0.075 : 0) - 0.35 * up
    glance(look * 0.034)
    for (const side of sides) {
      const s = side === 'L' ? 1 : -1
      joints['eye' + side].blink(blink)
      const eyebrow = joints['brow' + side]
      eyebrow.raise(brow * 0.027)
      eyebrow.rotate(0, 0, -s * brow * 0.16)
      // Fitting angles match the seats, grip and case in art/proof.py.
      const sit = seat * degrees
      const grip = reach * degrees
      const rest = sit - grip
      joints['thigh' + side].rotate(
        -(driving ? 116 : 90) * sit - step * s,
        driving ? s * 22 * sit : 0,
      )
      joints['shin' + side].rotate((driving ? 139 : 90) * sit + Math.max(0, -s * step) * 0.6)
      joints['foot' + side].rotate(driving ? -23 * sit : 0)
      joints['upper_arm' + side].rotate(
        -64 * grip - 27 * rest + s * step * 0.68,
        s * 8 * grip,
        s * lift * 2.42,
      )
      joints['forearm' + side].rotate(-69 * grip + 6 * rest)
      joints['hand' + side].rotate(97 * grip + 23 * rest)
      joints['fingers' + side].rotate(50 * grip + 3 * rest)
    }
  }
  pose()
  scene.position.y = -0.88
  return { scene, pose, glance }
}

// Only the active mesh participates in the scene graph. Both levels respond
// to the same performance, including the eyes-only beat before the cut.
export function performer(parent, close, wide) {
  const hip = new THREE.Group()
  parent.add(hip)
  let active
  function crowd(on) {
    const next = on || !close ? wide : close
    if (next === active) return
    if (active) hip.remove(active.scene)
    active = next
    hip.add(active.scene)
  }
  crowd(false)
  return { hip, crowd, pose: (p) => active.pose(p), glance: (x) => active.glance(x) }
}
