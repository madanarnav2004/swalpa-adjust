import { paintSky } from './sky.js'

export function showSunset({ front, budget, reduced, count, total }) {
  const panorama = document.getElementById('panorama')
  const canvas = document.getElementById('bridge')
  const poster = document.getElementById('poster')
  const sky = document.getElementById('sunset')
  const debug = new URLSearchParams(location.search).has('perf')
  let stage,
    layout,
    frame,
    previous = 0,
    elapsed = 0,
    drop,
    adding = false
  let low = budget.low,
    samples = 0,
    seconds = 0
  function visible() {
    return (
      !document.hidden &&
      !front.hidden &&
      !front.classList.contains('searching') &&
      front.scrollTop < front.clientHeight
    )
  }
  function render(now) {
    frame = null
    if (!visible() || !stage) return
    const gap = now - previous
    if (previous && gap < 1000 / (low ? 30 : 60) - 2) {
      frame = requestAnimationFrame(render)
      return
    }
    if (adding) {
      drop = now
      adding = false
    }
    const progress = reduced.matches || drop == null ? 1 : Math.min(1, (now - drop) / 420)
    if (previous && !reduced.matches) elapsed += Math.min(0.08, gap / 1000)
    const { calls, triangles } = stage.render(elapsed, count, progress)
    panorama.classList.add('ready')
    if (previous) {
      samples++
      seconds += gap / 1000
      if (seconds >= 1) {
        const fps = Math.round(samples / seconds)
        if (debug) canvas.dataset.performance = JSON.stringify({ fps, calls, triangles })
        if (fps < 28 && !low) {
          low = true
          stage.resize(layout, true)
        }
        samples = seconds = 0
      }
    }
    // Don't charge first-use shader compilation to the steady frame rate.
    previous = previous ? now : performance.now()
    if (!reduced.matches) frame = requestAnimationFrame(render)
  }
  function refresh() {
    cancelAnimationFrame(frame)
    previous = 0
    if (!visible()) return
    const w = panorama.offsetWidth,
      h = panorama.offsetHeight
    if (!w || !h) return
    if (layout?.w !== w || layout?.h !== h) {
      const span = Math.min(22, Math.max(7.1, (w / h) * 12))
      const cx = w >= h ? Math.max(-span * 0.1, span / 2 - 11.12) : -1.04
      const level = w >= h ? 0.68 : 0.637
      layout = { w, h, span, cx, level }
      paintSky(sky, w, h)
      stage?.resize(layout, low)
      // Match the orthographic camera even when WebGL isn't available.
      const unit = w / span
      poster.style.backgroundSize = 22 * unit + 'px ' + 14 * unit + 'px'
      poster.style.backgroundPosition =
        w / 2 - (11 + cx) * unit + 'px ' + (h * level - 7 * unit) + 'px'
      poster.style.setProperty('--board-left', w / 2 + (-1.67 - cx) * unit + 'px')
      poster.style.setProperty('--board-top', h * level - 0.12 * unit + 'px')
      poster.style.setProperty('--board-width', (3.34 * unit) / total + 'px')
    }
    if (stage) frame = requestAnimationFrame(render)
  }
  function setCount(n) {
    adding = n > count
    count = n
    poster.textContent = ''
    for (let i = 0; i < count; i++) {
      const board = document.createElement('i')
      board.style.left = 'calc(var(--board-left) + ' + i + ' * var(--board-width))'
      board.style.top = 'var(--board-top)'
      board.style.width = 'var(--board-width)'
      poster.append(board)
    }
    refresh()
  }
  let inView = true
  front.addEventListener('scroll', () => {
    const current = front.scrollTop < front.clientHeight
    if (current !== inView) {
      inView = current
      refresh()
    }
  })
  window.addEventListener('resize', refresh)
  document.addEventListener('visibilitychange', refresh)
  reduced.addEventListener?.('change', refresh)
  setCount(count)
  poster.style.backgroundImage = 'url(' + new URL('./stills/flyover.webp', import.meta.url) + ')'
  function still() {
    stage = null
    panorama.classList.remove('ready')
  }
  canvas.addEventListener('webglcontextlost', still)
  if (budget.stills || navigator.onLine === false) still()
  else {
    import('./flyover.js')
      .then(({ createBridge }) => createBridge(canvas, budget.low, total))
      .then((bridge) => {
        stage = bridge
        stage.resize(layout)
        refresh()
      })
      .catch(still)
  }
  return { setCount, refresh }
}
