import * as T from 'three'
import { group } from '../../models/library.js'
import { box, ball, solid } from '../../ensemble/effects.js'
import { arc, beat, ease } from '../../motion.js'

export function make({ fx, you, me, lights, low }) {
  const mirror = solid(fx, new T.IcosahedronGeometry(0.294, 2), 0xbabcd8, 0, 2.495, 0, {
    flatShading: true,
    roughness: 0.13,
    metalness: 0.4,
  })
  // Adding a light mid-shot recompiles the whole set on smaller phones.
  const spot = low ? lights.sky : new T.PointLight(0xff318f, 9, 4.5)
  if (!low) fx.add(spot)
  const pink = new T.Color(0xff4398),
    blue = new T.Color(0x3989ff)
  const right = new T.Vector3()
  const dancers = [you, me].map((person, i) => {
    const shades = group(fx)
    box(shades, 0.412, 0.029, 0.026, 0xffbb45, 0, 0.058, 0.051)
    for (const sign of [-1, 1]) {
      box(shades, 0.182, 0.134, 0.052, 0x180f21, sign * 0.102, 0, 0.062, 0.042)
      box(shades, 0.068, 0.014, 0.012, 0x8ed5d9, sign * 0.102, 0.018, 0.091).rotation.z = 0.52
    }
    const s = i ? 1 : -1
    const speaker = group(fx, s * 0.301, 0.452, 0.327)
    box(speaker, 0.567, 0.891, 0.486, 0x29213f, 0, 0, 0, 0.033)
    for (const y of [-0.185, 0.188]) {
      ball(speaker, 0xff863a, 0, y, 0.243, 0.177, 0.177, 0.057)
      ball(speaker, 0x1f172d, 0, y, 0.26, 0.151, 0.151, 0.059)
    }
    const leftEye = person.root.getObjectByName('eyeL'),
      rightEye = person.root.getObjectByName('eyeR')
    return (p, move) => {
      person.step(s * 0.936, 0.181 * move ** 2, 0)
      person.root.rotation.y = -0.13 * s + 0.18 * move
      person.pose({
        lift: 0.681 + 0.208 * move * s,
        tilt: move * 0.173,
        step: 0.292 * move,
        open: 0.518,
      })
      leftEye.getWorldPosition(shades.position)
      shades.position.lerp(rightEye.getWorldPosition(right), 0.5)
      shades.rotation.set(0, person.root.rotation.y, move * 0.173)
      shades.position.y += 1.89 * (1 - ease(p, 0, 0.23))
      speaker.scale.y = ease(p, 0, 0.22) * (1 + 0.162 * Math.abs(move))
    }
  })
  return (p, reduced) => {
    const move = reduced ? 0.74 : beat(1.96 * p + 0.09)
    const light = reduced ? 0.32 : arc(p)
    lights.sun.intensity = lights.key * 0.5
    if (low) spot.intensity = lights.ambient * 1.49
    else spot.position.set(move, 1.79, 1.15)
    spot.color.copy(pink).lerp(blue, light)
    mirror.rotation.y = p * 5
    for (const dance of dancers) dance(p, move)
    return { span: 3.974, height: 3.03, y: 1.339 }
  }
}
