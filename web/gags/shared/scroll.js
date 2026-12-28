import * as T from 'three'
import { sign, place } from '../../models/library.js'
import { solid, follow } from '../../ensemble/effects.js'
import { ease } from '../../motion.js'
export function make(state, data) {
  const [title, ...items] = data.split('|')
  const length = 2.96
  const sheet = sign(1.223, length, (ctx, write, w, h) => {
    ctx.fillStyle = '#fff3d5'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#ce773e'
    ctx.lineWidth = 4
    ctx.strokeRect(7, 8, w - 14, h - 16)
    write(title, 72, 64, '#9b3323', 0.89)
    ctx.textAlign = 'left'
    ctx.fillStyle = '#2b2130'
    ctx.font = '720 42px "Anek Kannada Variable"'
    // An excerpt keeps the printed rule numbers, including the omitted rows.
    const excerpt = items.every((line) => /^\d+\. /.test(line))
    if (excerpt) {
      ctx.fillStyle = '#d1baa0'
      for (let i = 0; i < 35; i++) {
        if (i >= 11 && i <= 16) continue
        ctx.fillRect(38, 113 + i * 30, w * (0.53 + ((i * 0.29) % 0.33)), 7)
      }
    }
    items.forEach((line, i) => {
      const y = (excerpt ? 487 : 154) + i * 78
      ctx.fillStyle = excerpt ? '#9b3323' : '#2b2130'
      ctx.fillText(excerpt ? line : i + 1 + '. ' + line, 32, y, w - 63)
      ctx.fillStyle = '#cfb88b'
      ctx.fillRect(29, y + 28, w - 58, 2)
      ctx.fillStyle = '#2b2130'
    })
    ctx.fillStyle = '#b13020'
    ctx.fillRect(50, h - 73, w - 100, 5)
  })
  sheet.geometry.dispose()
  sheet.geometry = new T.PlaneGeometry(1.223, length, 1, 48)
  const pos = sheet.geometry.attributes.position
  sheet.frustumCulled = false
  sheet.material.side = T.DoubleSide
  place(state.fx, sheet, 0, 2.416, 0.561)
  const roller = solid(state.fx, new T.CylinderGeometry(0.074, 0.074, 1.378, 16), 0xffe8b5)
  roller.rotation.z = Math.PI / 2
  return (p) => {
    const d = length * ease(p, 0.028, 0.937)
    // The receipt rolls out against the floor and foreshortens towards the lens.
    for (let j = 0; j <= 48; j++) {
      const n = Math.min(d, (j * length) / 48),
        bend = Math.max(0, n - 2.169)
      const y = -Math.min(n, 2.169) - 0.184 * Math.sin(Math.min(bend / 0.184, Math.PI / 2))
      const z = bend ? bend * 0.912 : 0
      pos.setY(2 * j, y)
      pos.setY(2 * j + 1, y)
      pos.setZ(2 * j, z)
      pos.setZ(2 * j + 1, z)
      if (j === 48) roller.position.set(0, 2.416 + y, 0.595 + z)
    }
    pos.needsUpdate = true
    follow(state, p, 0.6 - 1.26 * ease(p, 0.224, 0.88))
    state.me.step(1.075, 0, 0.08)
    state.you.step(-1.058, 0, state.counter ? -0.682 : 0)
    return { span: 3.298, height: 2.76, y: 1.286 }
  }
}
