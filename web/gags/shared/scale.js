import * as T from 'three'
import { group } from '../../models/library.js'
import { box, card, solid, follow } from '../../ensemble/effects.js'
import { arc, ease } from '../../motion.js'

export function make(state, label) {
  return onScale(state, label, kidney)
}

function kidney(pan) {
  const bean = new T.Shape()
  bean.moveTo(0.06, 0.06)
  bean.bezierCurveTo(-0.55, -0.084, -0.587, 0.715, -0.067, 0.816)
  bean.bezierCurveTo(0.382, 0.926, 0.5, 0.482, 0.137, 0.5)
  bean.bezierCurveTo(-0.107, 0.484, 0.441, 0.179, 0.06, 0.06)
  return solid(
    pan,
    new T.ExtrudeGeometry(bean, {
      depth: 0.115,
      bevelThickness: 0.102,
      bevelSize: 0.076,
      bevelSegments: 5,
    }),
    0xc43e45,
    0.035,
    0.161,
    -0.065,
    { roughness: 0.32 },
  )
}

export function onScale(state, label, loadPan) {
  const scale = group(state.fx)
  box(scale, 1.32, 0.56, 0.74, 0x2f6863, 0, 0.28, 0, 0.064)
  box(scale, 0.42, 0.45, 0.26, 0x34404a, 0, 0.661, 0)
  const display = card(
    scale,
    1.08,
    0.346,
    (ctx, write, w, h) => {
      ctx.fillStyle = '#20172a'
      ctx.fillRect(0, 0, w, h)
      write(label, h * 0.6, h * 0.71, '#ffcb4f')
    },
    0x131b22,
  )
  display.position.set(0, 0.296, 0.406)
  const pan = group(scale)
  solid(pan, new T.CylinderGeometry(0.662, 0.535, 0.124, 24), 0xd9dacd, 0, 0, 0)
  const item = loadPan(pan)
  return (p) => {
    const up = ease(p, 0, 0.236),
      fall = ease(p, 0.231, 0.632)
    const give = arc(ease(p, 0.632, 0.869))
    scale.position.set(0, 1.81 * (up - 1), 0.522)
    pan.position.y = 0.841 - 0.123 * give
    item.position.y = 0.162 + 3.94 * (1 - fall) + 0.082 * give
    item.rotation.z = 0.61 * (1 - fall) - 0.084 * give
    display.visible = p >= 0.632
    follow(state, p, 0.88 - 1.35 * fall)
    return { span: 3.44, y: 1.047, height: 2.54 }
  }
}
