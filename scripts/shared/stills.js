// Development only. Reuse the game camera and the actor rigs, without UI.
import '@fontsource-variable/anek-kannada/standard.css'
import { zipSync } from 'three/addons/libs/fflate.module.js'
import { allPages, chapterScenes, beats } from '../../web/engine.js'
import { makeEnsemble } from '../../web/ensemble/stage.js'
import { frameKey, shared, poseKey } from '../../web/catalog.js'
import book from '../../content/book.json'

const frames = {}
const button = document.querySelector('button')
const status = document.querySelector('output')
async function render(c) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  })
  const stage = await makeEnsemble(canvas, c, context)
  stage.resize(480, 1344, 0, 0, false, 1)
  let peak = 0,
    calls = 0
  async function capture(key) {
    const info = stage.render()
    peak = Math.max(peak, info.triangles)
    calls = Math.max(calls, info.calls)
    const image = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.8))
    if (image?.type !== 'image/webp') throw Error('Use a browser with WebP export')
    frames[c.id + '/' + key + '.webp'] = new Uint8Array(await image.arrayBuffer())
  }
  const seen = new Set()
  for (const q of c.moments) {
    const pose = poseKey(c, q)
    if (seen.has(pose)) continue
    seen.add(pose)
    stage.reset(q)
    stage.idle(0, 0, false)
    await capture(pose)
    stage.idle(0, 0.96, false)
    await capture(pose + '-talk')
  }
  for (const outcome of [...chapterScenes(c), { gag: 'unbuilt' }]) {
    const key = frameKey(c, outcome.gag)
    if (seen.has(key)) continue
    seen.add(key)
    stage.reset()
    const action = stage.gag(outcome.gag)
    stage.prepare(outcome)
    // Keep a readable action pose even for exits and mid-air effects.
    const peakTime = {
      launch: 0.613,
      exit: 0.364,
      fling: 0.804,
      cry: 0.901,
      age: 0.806,
      price: 1,
      phone: 1,
      'jam:jump': 0.515,
      'jam:squeeze': 0.628,
      'jam:dance': 0.698,
      'jam:honk': 0.71,
      disco: 0.611,
    }
    const p = peakTime[outcome.gag] ?? peakTime[outcome.gag.split(':')[0]] ?? 1
    stage.reaction(action, outcome, beats(action.duration).event + action.duration * p, false)
    await capture(key)
  }
  console.log(c.id, calls, peak)
  stage.dispose()
}
button.onclick = async () => {
  button.disabled = true
  await document.fonts.load('800 56px "Anek Kannada Variable"', 'ಶ್ರೀ Adjust')
  const requested = new URLSearchParams(location.search).getAll('chapter')
  for (const c of allPages(book).filter(shared)) {
    if (requested.length && !requested.includes(c.id)) continue
    status.textContent = c.title
    await render(c)
  }
  const a = document.createElement('a')
  a.download = 'frames.zip'
  a.href = URL.createObjectURL(
    new Blob([zipSync(frames, { level: 0 })], { type: 'application/zip' }),
  )
  a.click()
  status.textContent = 'Ready'
}
