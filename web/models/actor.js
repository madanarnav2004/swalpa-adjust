import { group, place, model } from './library.js'

// All actors share a pelvis, shoulder, neck and knee rig. The origin is the hip.
export function actor(parent, name) {
  const p = model(name)
  const hip = group(parent)
  const body = place(hip, p.chest)
  const head = place(body, p.head, 0, 0.827, 0)
  const eyes = place(head, p.whites)
  const pupils = place(eyes, p.pupils)
  const brows = place(head, p.brows)
  const mouth = place(head, p.mouth, 0, -0.196, 0.303)
  const tache = p.tache && place(head, p.tache, 0, -0.149, 0.344)
  const limbs = ['L', 'R'].map((side, i) => {
    const s = i === 0 ? -1 : 1
    const arm = place(body, p['arm' + side], s * 0.245, 0.433, 0)
    const leg = place(hip, p['thigh' + side], s * 0.122, 0, 0)
    const knee = place(leg, p['shin' + side], 0, -0.264, 0)
    return { s, arm, leg, knee }
  })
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
    for (const { s, arm, leg, knee } of limbs) {
      arm.rotation.set(-reach * 1.26 + s * step * 0.68, 0, s * (0.087 + lift * 2.42))
      leg.rotation.x = -seat * 1.5 - step * s
      knee.rotation.x = seat * 1.52 + Math.max(0, -s * step) * 0.6
    }
    body.rotation.set(lean, twist, 0)
    head.rotation.set(nod, turn, tilt, 'YXZ')
    eyes.scale.y = 1 - blink * 0.94
    eyes.position.y = blink * 0.044
    pupils.position.set(look * 0.034, up * 0.023, 0)
    brows.position.y = brow * 0.048
    mouth.scale.set(0.8 + open * 0.61, open + 0.1, 1)
    if (tache) tache.rotation.z = lag * 0.21
  }
  pose()
  return { hip, head, body, limbs, pupils, pose, glance: (x) => (pupils.position.x = x) }
}
