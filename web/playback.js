import { stillStage } from './stills.js'
import { shared, frameKey, poseKey } from './catalog.js'
import { autoScenes } from './live.js'
import { timing, chapterScenes } from './engine.js'
import book from '../content/book.json' with { type: 'json' }

// Keep the old frame on screen until a whole replacement is ready. An abandoned
// network request must never replace a newer chapter's canvas.
export function flatScreen(canvas, c) {
  if (!shared(c)) return stillStage(canvas)
  const world = document.createElement('div')
  world.id = 'world'
  world.setAttribute('aria-hidden', 'true')
  canvas.replaceWith(world)
  const image = new Image()
  const mouth = new Image()
  image.alt = mouth.alt = ''
  mouth.hidden = true
  const url = (id, key) => '/frames/' + id + '/' + key + '.webp'
  world.append(image, mouth)
  let next,
    posed = false
  const show = () => {
    if (posed && next?.naturalWidth && image.src !== next.src) image.src = next.src
  }
  return {
    still: true,
    reset(q) {
      const pose = poseKey(c, q)
      posed = false
      next = null
      image.src = url(c.id, pose)
      mouth.src = url(c.id, pose + '-talk')
      mouth.hidden = true
    },
    idle(t, level) {
      mouth.hidden = posed || level < 0.2 || !mouth.naturalWidth
    },
    prepare({ gag }) {
      const owner =
        frameKey(c, gag) !== null
          ? c
          : book.chapters.find((ch) => shared(ch) && chapterScenes(ch).some((o) => o.gag === gag))
      next = new Image()
      next.onload = show
      next.src = url(owner?.id ?? c.id, owner ? frameKey(owner, gag) : 'stare')
    },
    reaction(gag, outcome, t) {
      if (t < timing.listen + timing.take) return
      posed = true
      mouth.hidden = true
      show()
    },
    resize(w, h, above, below, wide) {
      const y = wide ? h * 0.5 : (h + above - below) / 2
      world.style.setProperty('--centre', y + 'px')
      world.style.setProperty('--width', Math.min(w, h * 0.78) + 'px')
      world.style.setProperty('--height', Math.max(h - y, y) * 2 + 'px')
      world.classList.toggle('side', wide)
    },
    render() {},
  }
}

export function locationFor(chapter, outcome) {
  // Scripted commands always belong to their original set. Only improvised
  // replies can call for a cut to a different set (including the Auto meter).
  if (!outcome.live) return chapter
  if (Object.prototype.hasOwnProperty.call(autoScenes, outcome.gag))
    return book.chapters.find((c) => c.id === 'auto')
  // Vehicle sequences borrow the full street, with its matching parked vehicle.
  if (shared(chapter) && !/^(jam|pass):/.test(outcome.gag)) return chapter
  return (
    book.chapters.find((c) => shared(c) && chapterScenes(c).some((o) => o.gag === outcome.gag)) ??
    chapter
  )
}

export async function screen(c, budget) {
  const holder = document.createElement('div')
  const canvas = document.createElement('canvas')
  canvas.id = 'world'
  canvas.setAttribute('aria-hidden', 'true')
  holder.append(canvas)
  let timer,
    stage,
    late = false
  if (!budget.stills && navigator.onLine !== false) {
    try {
      const context = canvas.getContext('webgl2', { alpha: true, antialias: !budget.low })
      if (context) {
        const pending = shared(c)
          ? import('./ensemble/stage.js').then((m) =>
              m.makeEnsemble(canvas, c, context, budget.low),
            )
          : import('./stage.js').then((m) => m.makeStage(canvas, c.set, context, budget.low))
        const fallback = new Promise((resolve) => {
          timer = setTimeout(() => {
            late = true
            resolve(null)
          }, 3000)
        })
        stage = await Promise.race([
          pending.then((s) => {
            if (late) s.dispose?.()
            return s
          }),
          fallback,
        ])
      }
    } catch (error) {
      console.warn('Switching to still frames', error)
    } finally {
      clearTimeout(timer)
    }
  }
  stage ??= flatScreen(canvas, c)
  return { stage, element: holder.firstElementChild, c }
}
