import { timing } from './engine.js'

// Vite supplies hashed URLs only. Fetch one pose at a time, without the Three.js bundles.
const frames = import.meta.glob('./stills/*.webp', { eager: true, query: '?url', import: 'default' })
export function stillStage(canvas) {
  const world = document.createElement('div')
  world.id = 'world'
  world.setAttribute('aria-hidden', 'true')
  canvas.replaceWith(world)
  let suffix,
    next,
    showing = false,
    current
  function show(image) {
    current = image
    function swap() {
      if (current !== image || !image.naturalWidth) return
      world.textContent = ''
      world.append(image)
    }
    if (image.complete) swap()
    else image.onload = swap
  }
  function load(name) {
    const image = new Image()
    image.src = frames['./stills/' + name + suffix + '.webp']
    return image
  }
  return {
    still: true,
    reset(question) {
      suffix = question.scene.rain ? '-rain' : ''
      world.classList.toggle('wet', question.scene.rain)
      showing = false
      next = null
      show(load('question'))
    },
    prepare(outcome) {
      next = load(outcome.gag)
    },
    reaction(gag, outcome, t) {
      if (showing || t < timing.listen + timing.take) return
      showing = true
      show(next)
    },
    resize(w, h, above, below, landscape) {
      // Match the centre of the live camera, with extra sky and road for tall displays.
      const y = (h + above - below) / 2
      const wide = w > h
      world.style.setProperty('--centre', y + 'px')
      world.style.setProperty('--width', Math.min(w, wide ? h * 0.92 : h * 0.82) + 'px')
      world.style.setProperty('--height', 2 * Math.max(y, h - y) + 'px')
      world.classList.toggle('side', landscape)
    },
    idle() {},
    render() {},
  }
}
