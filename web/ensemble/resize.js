import { actorFor, flecks } from './effects.js'
import { arc, ease, mix } from '../motion.js'

// Scale around the feet. The witness follows the eyes first, then recoils from
// the landing. Keep a tiny shadow under the tiny actor, even in low quality.
export function resize(state, role, giant) {
  const actor = actorFor(state, role),
    side = actor === state.me ? 1 : -1
  const witness = side === 1 ? state.you : state.me
  const shadowSize = actor.shadow.scale.clone()
  const dust = flecks(state.fx, 16, giant ? 0xffdda7 : 0xffe658)
  return (p) => {
    const wind = arc(ease(p, 0, 0.184))
    const move = ease(p, 0.109, giant ? 0.697 : 0.518)
    const weight = arc(ease(p, 0.695, 0.924))
    const bounce = arc(ease(p, 0.52, 0.763))
    const size = giant
      ? 1 + 1.055 * move - 0.069 * wind - 0.074 * weight
      : 1 - 0.813 * move + 0.037 * wind
    const x = side * (0.779 - (giant ? 0.12 : 0.57) * move)
    // Keep the vendor in front of the fruit cart as she outgrows it.
    const z = state.counter ? 0.887 : 0.05 + move * (giant ? -0.15 : 0.875)
    actor.step(x, giant ? 0 : 0.402 * bounce, z)
    actor.root.scale.setScalar(actor.height * size)
    actor.shadow.scale.copy(shadowSize).multiplyScalar(size)
    actor.pose({
      lift: 0.364 * arc(move) + 0.136 * move,
      turn: -side * 0.268,
      nod: move * (giant ? 0.394 : -0.438),
      look: -side,
      up: giant ? -1 : 1,
      brow: move,
      open: giant ? 0.12 : 0.567,
    })
    const recoil = ease(p, 0.453, 0.861)
    witness.step(
      -side * (0.786 + (giant ? 0.38 : -0.287) * recoil),
      giant ? weight * 0.174 : 0,
      0.092,
    )
    witness.pose({
      turn: side * 0.418,
      nod: (giant ? -0.495 : 0.413) * move,
      up: giant ? move : -move,
      look: side,
      lean: giant ? -0.165 * recoil : 0.421 * recoil,
      brow: move,
      open: 0.68 * recoil,
    })
    const puff = ease(p, giant ? 0.686 : 0.758, 1)
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        r = (0.18 + puff) * (giant ? 1.08 : 0.411)
      dust(
        i,
        x + r * Math.cos(a),
        0.052 + arc(puff) * (0.092 + (i % 3) * 0.054),
        z + r * Math.sin(a),
        arc(puff) * (giant ? 2.141 : 0.937),
      )
    }
    const shake = giant ? weight * 0.082 : 0
    return {
      span: mix(3.19, giant ? 4.04 : 2.61, move),
      height: mix(2.34, giant ? 4.85 : 2.32, move),
      z: state.counter ? 0.876 : 0,
      y: 1.098 + move * (giant ? 0.984 : -0.145) + shake,
      rise: giant ? 0.536 - 0.944 * move : 0.65,
    }
  }
}
