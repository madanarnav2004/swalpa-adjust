import { card, lines, box, ball, follow } from '../../ensemble/effects.js'
import { arc, ease } from '../../motion.js'

export function make(state, message) {
  const pages = message.split('|')
  const phone = card(
    state.fx,
    0.93,
    1.661,
    (ctx, write, w, h, n = 0) => {
      ctx.fillStyle = '#fff3d5'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#105f5e'
      ctx.fillRect(0, 0, w, h * 0.168)
      const digits = String(n + 1).padStart(2, '0')
      write('9:' + digits, h * 0.093, 48, '#fffce8')
      ctx.fillStyle = '#e8b945'
      ctx.beginPath()
      ctx.arc(w / 2, h * 0.301, 54, 0, Math.PI * 2)
      ctx.fill()
      write('!', h * 0.316, 94, '#162731')
      ctx.save()
      ctx.translate(0, h * 0.398)
      lines(ctx, write, w, h * 0.318, pages[n], '#21192b')
      ctx.restore()
      for (let j = 0; j < pages.length; j++) {
        ctx.beginPath()
        ctx.fillStyle = j === n ? '#1b6265' : '#cbc5b6'
        ctx.arc(w / 2 + (j - (pages.length - 1) * 0.5) * 42, h * 0.83, 11, 0, Math.PI * 2)
        ctx.fill()
      }
    },
    0x1a1828,
    0.105,
  )
  box(phone, 0.294, 0.034, 0.017, 0x151526, 0, -0.771, 0.06)
  ball(phone, 0x151526, 0, 0.819, 0.068, 0.026)
  let last = 0
  return (p) => {
    const n = Math.min(
      pages.length - 1,
      Math.floor((Math.max(0, p - 0.156) * pages.length) / 0.844),
    )
    if (n !== last) {
      phone.label.repaint(n)
      last = n
    }
    const rise = ease(p, 0, 0.221)
    phone.position.set(0, 1.222 - 2.5 * (1 - rise), 0.75)
    phone.rotation.set(
      -0.065,
      -0.104 + 0.14 * rise,
      0.08 * (1 - rise) - 0.026 + 0.038 * arc(ease(p, 0.207, 0.356)),
    )
    follow(state, p, -0.186)
    state.me.step(0.968, 0, 0.082)
    state.you.step(-0.968, 0, state.counter ? -0.682 : 0)
    return { y: 1.167, span: 3.29, height: 2.462 }
  }
}
