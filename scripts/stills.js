// Development only. Render the same rigs and cuts as the 3D game, without the HTML overlay.
import '@fontsource-variable/anek-kannada/standard.css'
import { zipSync } from 'three/addons/libs/fflate.module.js'
import book from '../content/book.json'
import { makeStage } from '../web/stage.js'
import { createBridge } from '../web/flyover.js'
import { faceCrop } from '../web/stills.js'
import { beats, chapterScenes } from '../web/engine.js'

const actions = import.meta.glob('../web/gags/*.js', { eager: true })
const chapter = book.chapters.find((c) => c.id === 'auto')
const canvas = document.querySelector('canvas')
const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
const stage = await makeStage(canvas, chapter.set, context)
if (!stage.detailed)
  throw Error('The new cast failed to load. Refusing to export fallback pictures.')
stage.resize(480, 1280, 0, 0, false, 1)
const frames = {}
const holdAt = { yes: 0.55, leave: 0.29, reject: 0.49, aunty: 0.58, dance: 0.93 }
async function capture(name, source = canvas) {
  if (source === canvas) stage.render()
  const image = await new Promise((resolve) => source.toBlob(resolve, 'image/webp', 0.83))
  if (image?.type !== 'image/webp') throw Error('Use a browser with WebP export.')
  frames[name + '.webp'] = new Uint8Array(await image.arrayBuffer())
}
for (const q of chapter.moments) {
  const suffix = q.scene.rain ? '-rain' : ''
  if (frames['question' + suffix + '.webp']) continue
  stage.reset(q)
  stage.idle(1, 0, false)
  await capture('question' + suffix)
  const { x, y, size, poses } = faceCrop
  const sheet = document.createElement('canvas')
  sheet.width = size * poses
  sheet.height = size
  const paint = sheet.getContext('2d')
  for (let i = 0; i < poses; i++) {
    stage.idle(1, (i + 1) / poses, false)
    stage.render()
    paint.drawImage(canvas, x, y, size, size, i * size, 0, size, size)
  }
  await capture('speech' + suffix, sheet)
  for (const outcome of chapterScenes(chapter)) {
    const name = outcome.gag
    const gag = actions['../web/gags/' + name + '.js']
    stage.reset(q)
    stage.idle(1, 0, false)
    stage.reaction(
      gag,
      outcome,
      beats(gag.duration).event + (holdAt[name] ?? 1) * gag.duration,
      false,
    )
    await capture(name + suffix)
  }
}
const panorama = document.createElement('canvas')
const bridge = await createBridge(panorama, false, book.chapters.length)
bridge.resize({ w: 1496, h: 952, span: 22, cx: 0, level: 0.5 })
bridge.render(0, 0, 1)
await capture('flyover', panorama)
const link = document.querySelector('a')
link.href = URL.createObjectURL(
  new Blob([zipSync(frames, { level: 0 })], { type: 'application/zip' }),
)
link.hidden = false
document.querySelector('p').textContent = Object.keys(frames).length + ' frames rendered.'
