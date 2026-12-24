// Development only. Render the same rigs and cuts as the 3D game, without the HTML overlay.
import '@fontsource-variable/anek-kannada/standard.css'
import { zipSync } from 'three/addons/libs/fflate.module.js'
import book from '../content/book.json'
import { makeStage } from '../web/stage.js'
import { beats, replies } from '../web/engine.js'

const actions = import.meta.glob('../web/gags/*.js', { eager: true })
const chapter = book.chapters.find((c) => c.id === 'auto')
const canvas = document.querySelector('canvas')
const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
const stage = await makeStage(canvas, chapter.set, context)
stage.resize(480, 1280, 0, 0, false, 1)
const frames = {}
const poses = { yes: 0.55, leave: 0.29, reject: 0.49, aunty: 0.58, dance: 0.93 }
async function capture(name) {
  stage.render()
  const image = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.83))
  if (image?.type !== 'image/webp') throw Error('Use a browser with WebP export.')
  frames[name + '.webp'] = new Uint8Array(await image.arrayBuffer())
}
for (const q of chapter.moments) {
  const suffix = q.scene.rain ? '-rain' : ''
  stage.reset(q)
  stage.idle(1, 0, false)
  await capture('question' + suffix)
  for (const { outcome } of replies(chapter, q)) {
    const name = outcome.gag
    const gag = actions['../web/gags/' + name + '.js']
    stage.reset(q)
    stage.idle(1, 0, false)
    stage.reaction(gag, outcome, beats(gag.duration).event + (poses[name] ?? 1) * gag.duration, false)
    await capture(name + suffix)
  }
}
const link = document.querySelector('a')
link.href = URL.createObjectURL(new Blob([zipSync(frames, { level: 0 })], { type: 'application/zip' }))
link.hidden = false
document.querySelector('p').textContent = Object.keys(frames).length + ' frames rendered.'
