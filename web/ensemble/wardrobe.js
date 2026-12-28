import * as T from 'three'
import { group } from '../models/library.js'
import { ball, solid } from './effects.js'

export function monkeyCap(state) {
  const hat = group(state.fx)
  ball(hat, 0x643324, 0, 0.182, -0.128, 0.262, 0.204, 0.263)
  ball(hat, 0xc97436, 0, 0.133, -0.119, 0.273, 0.078, 0.283)
  ball(hat, 0xf1bb64, 0, 0.379, -0.133, 0.076)
  for (const s of [-1, 1]) ball(hat, 0x643324, s * 0.221, 0, -0.126, 0.061, 0.18, 0.122)
  return hat
}

// Track a point between the eyes so the glasses and moustache follow the head.
export function face(fx, me) {
  const anchor = group(fx)
  const left = me.root.getObjectByName('eyeL'),
    right = me.root.getObjectByName('eyeR')
  const point = new T.Vector3()
  function update() {
    left.getWorldPosition(anchor.position)
    anchor.position.lerp(right.getWorldPosition(point), 0.5)
    anchor.rotation.y = me.root.rotation.y
  }
  return { anchor, update }
}

export function moustache(parent) {
  const tache = group(parent, 0, -0.092, 0.087)
  for (const s of [-1, 1]) {
    const curl = new T.CatmullRomCurve3([
      new T.Vector3(s * 0.093, -0.011, 0),
      new T.Vector3(s * 0.185, -0.029, -0.008),
      new T.Vector3(s * 0.239, 0.025, -0.039),
      new T.Vector3(s * 0.211, 0.052, -0.04),
    ])
    ball(tache, 0x331c22, s * 0.069, -0.004, 0, 0.104, 0.041, 0.049).rotation.z = -s * 0.25
    solid(tache, new T.TubeGeometry(curl, 16, 0.019, 7), 0x331c22, 0, 0, 0)
  }
  return tache
}
