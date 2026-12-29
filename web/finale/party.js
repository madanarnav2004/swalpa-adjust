import './party.css'
import { score } from './score.js'

const $ = (selector) => document.querySelector(selector)
// Seconds on the film's clock. This file stays free of Three, so the captions
// and the still ending work on any phone.
const beats = { title: 11.9, clear: 18.3, twist: 21.3, end: 21.9 }

export function openParty({ book, budget, reduced, sound, laid, leave, bonus }) {
  const copy = book.ui.home.finale
  const root = $('#finale')
  const caption = root.querySelector('section')
  const title = caption.querySelector('h1'),
    line = caption.querySelector('p')
  const total = book.chapters.length
  const track = score(sound())
  const words = {
    title: [copy.endTitle, laid === total ? copy.end : copy.early],
    twist: [copy.twistTitle, copy.twist],
  }
  let film,
    frame,
    previous,
    time = 0,
    closed = false,
    shown
  root.hidden = false
  $('#takeBonus').textContent = copy.bonus
  $('#takeBonus').onclick = bonus

  function say(name) {
    if (shown === name) return
    shown = name
    const [heading, text] = words[name] ?? ['', '']
    title.textContent = heading
    line.textContent = text
    caption.className = name
    const last = name === 'twist'
    $('#takeBonus').hidden = !last
    $('#leaveParty').textContent = last ? copy.leave : copy.skip
    if (last) $('#takeBonus').focus({ preventScroll: true })
  }
  function captions() {
    if (time >= beats.twist) say('twist')
    else say(time >= beats.title && time < beats.clear ? 'title' : '')
  }
  function resize() {
    film?.resize(root.clientWidth, root.clientHeight)
    if (film && !frame) film.render(time)
  }
  function tick(now) {
    // A slow frame must not skip a shot, and a hidden tab must not play one.
    const step = previous ? Math.min(0.05, (now - previous) / 1000) : 0
    previous = now
    time = Math.min(beats.end, time + step)
    film.render(time)
    track.at(time)
    captions()
    frame = time < beats.end ? requestAnimationFrame(tick) : null
  }
  function resume() {
    cancelAnimationFrame(frame)
    frame = previous = null
    if (document.hidden) return track.hush()
    if (film && !closed && time < beats.end) frame = requestAnimationFrame(tick)
  }
  // Straight to the last shot, for the skip button, reduced motion and Lite.
  function finish() {
    cancelAnimationFrame(frame)
    frame = null
    track.stop()
    time = beats.end
    film?.render(time)
    captions()
  }
  function still() {
    root.classList.add('still')
    finish()
  }
  $('#leaveParty').onclick = () => (shown === 'twist' ? leave() : finish())
  say('')
  window.addEventListener('resize', resize)
  document.addEventListener('visibilitychange', resume)

  // A disposed WebGL canvas can't be used twice.
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  root.querySelector('canvas').replaceWith(canvas)
  canvas.addEventListener('webglcontextlost', () => {
    if (closed) return
    film = null
    still()
  })
  async function load() {
    const { makeFilm } = await import('./film.js')
    const made = await makeFilm(canvas, {
      traffic: book.chapters.find((c) => c.id === 'traffic'),
      copy,
      low: budget.low,
      from: laid,
      total,
    })
    if (closed) return made.dispose()
    film = made
    resize()
    film.prepare()
    root.classList.add('ready')
    if (reduced.matches || time >= beats.end) finish()
    else resume()
  }
  if (budget.stills || navigator.onLine === false) still()
  else
    load().catch((error) => {
      console.warn('Showing the still ending', error)
      film = null
      if (!closed) still()
    })

  return {
    close() {
      closed = true
      cancelAnimationFrame(frame)
      track.stop()
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', resume)
      film?.dispose()
      root.hidden = true
      root.classList.remove('ready', 'still')
    },
  }
}
