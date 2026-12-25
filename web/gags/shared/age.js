import * as T from 'three'
import { arc, ease } from '../../motion.js'
import { ball } from '../../ensemble/effects.js'
import { group } from '../../models/library.js'

export function make({ me, you, lights, fx }) {
  const tuft = group(fx),
    dusk = new T.Color(0x556694)
  for (let i = -4; i <= 4; i++) {
    const length = 0.707 - 0.009 * i * i + 0.023 * Math.sin(i * 4)
    const lock = ball(
      tuft,
      i % 2 === 0 ? 0xe5d7be : 0xc6bcaf,
      i * 0.036,
      -length,
      0.203 + 0.033 * Math.cos(i * 0.449),
      0.067,
      length + 0.033,
      0.086,
    )
    lock.rotation.z = -i * 0.023
  }
  return (p, reduced) => {
    const time = ease(p, 0, 0.953),
      night = reduced ? 0 : Math.sin(time * 2.5 * Math.PI) ** 2
    lights.sun.intensity = lights.key * (1 - 0.814 * night)
    lights.sky.color.copy(lights.day).lerp(dusk, night)
    lights.edge.intensity = lights.back * (1 - 0.863 * night)
    me.root.rotation.y = -0.625 + 0.438 * ease(p, 0, 0.212)
    me.pose({ turn: 0.026, look: -0.97, tilt: -0.065 * time, nod: 0.053, brow: 0.446, open: 0.034 })
    you.pose({ turn: 0.254, look: 1, blink: arc(ease(p, 0.4, 0.513)) })
    tuft.position.set(0.811, 1.532, 0.13)
    tuft.rotation.y = me.root.rotation.y
    tuft.scale.set(1, 0.011 + 1.029 * ease(p, 0.054, 0.943), 1)
    return { x: 0.161 * time, span: 3.184 - 0.208 * time, height: 2.322 }
  }
}
