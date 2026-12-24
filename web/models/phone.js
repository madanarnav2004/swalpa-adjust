import { model, place, sign } from './library.js'

export function phone(parent, copy) {
  const frame = place(parent, model('phone').phone)
  const display = sign(1.36, 2.711, (ctx, write, w, h, cancelled = false) => {
    ctx.fillStyle = '#fffbf0'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#07644c'
    ctx.fillRect(0, 0, w, 111)
    write(copy.title, 61, 66, 'white')
    ctx.lineWidth = 21
    ctx.strokeStyle = '#dbd9ca'
    ctx.beginPath()
    ctx.moveTo(0, 445)
    ctx.lineTo(175, 375)
    ctx.lineTo(115, 193)
    ctx.lineTo(475, 268)
    ctx.moveTo(175, 375)
    ctx.lineTo(263, 478)
    ctx.lineTo(495, 364)
    ctx.stroke()
    ctx.fillStyle = '#cd3428'
    ctx.beginPath()
    ctx.arc(263, 478, 33, 0, Math.PI * 2)
    ctx.fill()
    write(cancelled ? copy.status : copy.price, 647, 117, cancelled ? '#b72a1d' : '#07644c')
    if (cancelled) copy.detail.forEach((line, i) => write(line, 833 + 60 * i, 54, '#332234'))
  })
  place(frame, display, 0, 0, 0.089)
  let last
  return {
    frame,
    cancel(flag) {
      if (last !== flag) display.repaint((last = flag))
    },
  }
}
