import { timing } from './engine.js'

// Driver in the 480 × 1280 question frame. The stills exporter uses this same crop.
export const faceCrop = { x: 144, y: 568, size: 96, poses: 3 }

// Vite supplies hashed URLs only. Fetch one pose at a time, without the Three.js bundles.
const frames = import.meta.glob('./stills/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
export function stillStage(canvas) {
  const world = document.createElement('div')
  world.id = 'world'
  world.setAttribute('aria-hidden', 'true')
  canvas.replaceWith(world)
  const face = document.createElement('span')
  face.style.position = 'absolute'
  face.style.backgroundSize = faceCrop.poses * 100 + '% 100%'
  let pose = 0
  function idle(time, level) {
    const frame = Math.round(level * faceCrop.poses)
    if (pose === frame) return
    pose = frame
    face.style.visibility = frame ? 'visible' : 'hidden'
    if (frame) face.style.backgroundPositionX = ((frame - 1) * 100) / (faceCrop.poses - 1) + '%'
  }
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
      if (!showing) world.append(face)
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
      face.style.visibility = 'hidden'
      pose = 0
      face.style.backgroundImage = 'url(' + frames['./stills/speech' + suffix + '.webp'] + ')'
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
      const width = Math.min(w, wide ? h * 0.92 : h * 0.82)
      const height = 2 * Math.max(y, h - y)
      world.style.setProperty('--width', width + 'px')
      world.style.setProperty('--height', height + 'px')
      // Same scaling and centring as object-fit: cover on the picture underneath.
      const scale = Math.max(width / 480, height / 1280)
      face.style.width = face.style.height = faceCrop.size * scale + 'px'
      face.style.top = y + (faceCrop.y - 640) * scale + 'px'
      face.style.left = w * (landscape ? 0.3 : 0.5) + (faceCrop.x - 240) * scale + 'px'
      world.classList.toggle('side', landscape)
    },
    idle,
    render() {},
  }
}
