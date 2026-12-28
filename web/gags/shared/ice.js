import * as T from 'three'
import { group, pool, place } from '../../models/library.js'
import { box, flecks } from '../../ensemble/effects.js'
import { ease, arc } from '../../motion.js'

export function make({ fx, models, me, you, lights, low }) {
  const block = group(fx, 0.646, 0, 0.307)
  const glass = box(block, 1.11, 2.274, 0.98, 0x80dffe, 0, 1.142, 0, 0.107)
  Object.assign(glass.material, {
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    roughness: 0.132,
  })
  const frost = 0xc6f8ff
  for (const s of [-1, 1]) {
    box(block, 0.048, 2.105, 0.062, frost, 0.51 * s, 1.14, 0.449)
    box(block, 0.972, 0.074, 0.088, frost, 0, 1.139 + 1.085 * s, 0.445)
    for (let j = 0; j < 3; j++) {
      box(
        block,
        0.368 - j * 0.064,
        0.022,
        0.013,
        frost,
        0.32 * s,
        1.124 + s * (0.393 + 0.09 * j),
        0.498,
      ).rotation.z = 0.761
    }
  }
  box(block, 1.187, 0.124, 1.08, 0x88dfff, 0, 0.067, 0, 0.046)
  const bird = place(fx, models.object('penguin'))
  bird.rotation.y = 0.28
  const shade = pool(fx, 0.883, 0.547, 0x121836, 0.812)
  const snow = flecks(fx, 42, 0xe2fcff, new T.OctahedronGeometry(0.037))
  const iceLight = new T.Color(0x51dafa)
  const blue = low ? null : place(fx, new T.PointLight(iceLight, 0, 3.4), 1.1, 1.147, 1.417)
  return (p, reduced) => {
    const freeze = ease(p, 0.085, 0.542),
      set = arc(ease(p, 0.54, 0.708))
    const skid = ease(p, 0.455, 0.851),
      flap = arc(ease(p, 0.663, 0.851))
    block.scale.set(0.95 + 0.05 * freeze, freeze - 0.032 * set, 1)
    if (blue) blue.intensity = freeze * 4
    else {
      lights.sky.color.copy(lights.day).lerp(iceLight, freeze * 0.73)
      lights.sky.intensity = lights.ambient + freeze
    }
    me.step(0.646, 0, 0.307)
    me.root.rotation.y = -0.271
    me.pose({
      open: 0.792,
      brow: 1,
      look: -0.812,
      lift: 0.141,
      tilt: reduced ? 0 : 0.039 * Math.sin(57 * p) * (1 - freeze),
    })
    you.pose({ nod: 0.295 * skid, up: -skid, turn: 0.353, look: 0.798, blink: set })
    const x = -2.647 + 2.409 * skid
    bird.position.set(x, 0.044 + 0.215 * flap, 1.115)
    bird.rotation.z = 0.21 * Math.sin(3 * Math.PI * skid) - 0.113 * ease(p, 0.854, 1)
    bird.scale.setScalar(1.29)
    shade.position.set(x, 0.02, 1.115)
    for (let i = 0; i < 42; i++) {
      const a = i * 2.4,
        t = (p * 0.87 + i / 42) % 1
      snow(
        i,
        0.629 + 0.953 * Math.sin(a),
        2.598 * (1 - t),
        0.383 + 0.73 * Math.cos(a),
        freeze * (0.46 + (i % 3) * 0.256),
        a + t * 4,
      )
    }
    return { span: 3.478, height: 2.764, y: 1.157, rise: 0.387 }
  }
}
