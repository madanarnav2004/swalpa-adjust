import * as T from 'three'
import { place, pool } from '../../models/library.js'
import { actorFor, follow, flecks } from '../../ensemble/effects.js'
import { ease, arc } from '../../motion.js'

export function make(state, arg) {
  const { fx, lights } = state,
    actor = actorFor(state, arg)
  const ring = place(
    fx,
    new T.Mesh(
      new T.TorusGeometry(0.267, 0.024, 8, 37),
      new T.MeshBasicMaterial({ color: 0xffdc63 }),
    ),
  )
  const beam = place(
    fx,
    new T.Mesh(
      new T.CylinderGeometry(0.176, 0.923, 6, 24, 1, true),
      new T.MeshBasicMaterial({
        color: 0xffe67e,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
  )
  const glow = pool(fx, 2.081, 1.791, 0xffc047, 1, true)
  const light = place(fx, new T.PointLight(0xffdf87, 4, 3))
  const stars = flecks(fx, 24, 0xffede0)
  const { sky, sun } = lights
  return (p) => {
    const on = ease(p, 0, 0.257),
      up = ease(p, 0.118, 0.812),
      drift = arc(ease(p, 0.653, 1))
    const { x, z } = actor.root.position
    const y = up * 0.461 + drift * 0.059
    follow(state, p, 0.466)
    actor.step(x, y, z)
    actor.root.rotation.y *= 1 - 0.815 * on
    actor.pose({ lift: 0.582 * up, nod: -0.192 * on, blink: on, turn: 0.167, open: 0.089 })
    ring.position.set(x, actor.height * 2.145 + y, z)
    ring.rotation.x = 1.272
    ring.scale.setScalar(on)
    beam.position.set(x, 3, z)
    beam.material.opacity = 0.226 * on
    glow.position.set(x, 0.027, z)
    glow.material.opacity = on
    light.position.set(x, 2.634, z + 0.283)
    light.intensity = on * 3.424
    sky.intensity = lights.ambient * (1 - 0.635 * on)
    sun.intensity = lights.key * (1 - 0.699 * on)
    for (let i = 0; i < 24; i++)
      stars(
        i,
        x + 0.669 * Math.cos(i * 5),
        ((p + i * 0.131) % 1) * 2.886,
        z + 0.154 * Math.sin(i),
        0.461 * on,
      )
    return { y: 1.411, height: 2.974, span: 3.219 }
  }
}
