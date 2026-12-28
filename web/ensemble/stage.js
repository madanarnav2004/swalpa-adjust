import * as T from 'three'
import { timing } from '../engine.js'
import { kind, duration, sharedNames } from '../catalog.js'
import { pixelRatio } from '../quality.js'
import { ensembleModels } from '../models/shared.js'
import { group } from '../models/library.js'
import { scenery } from './scenery.js'
import { poses } from './poses.js'
import { ease, mix } from '../motion.js'

const actions = import.meta.glob('../gags/shared/*.js', { eager: true })
const routines = new Map(
  sharedNames.map((id) => [
    id,
    { make: actions['../gags/shared/' + id + '.js'].make, duration: duration(id) },
  ]),
)
export const gag = (command) => routines.get(kind(command)) ?? routines.get('stare')
const blink = (t) => Math.max(0, 1 - Math.abs((t % 3.53) - 3.21) / 0.098)

function clear(root, keep) {
  const disposed = new Set()
  function free(x) {
    if (!x || keep?.has(x) || disposed.has(x)) return
    disposed.add(x)
    x.dispose?.()
  }
  root.traverse((m) => {
    if (m.isInstancedMesh) free(m)
    free(m.skeleton)
    free(m.geometry)
    free(m.material?.map)
    free(m.material)
  })
  root.clear()
}

export async function makeEnsemble(canvas, chapter, context, low = false) {
  const [models] = await Promise.all([
    ensembleModels(chapter, low),
    document.fonts.load('800 52px "Anek Kannada Variable"'),
  ])
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true })
  renderer.shadowMap.enabled = !low
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene()
  const lights = scenery(scene, models, chapter, low)
  const me = models.person(scene),
    you = models.person(scene, chapter.who)
  const counter =
    chapter.place === 'counter' || chapter.decor === 'wedding' || chapter.decor === 'cart'
  const fx = group(scene)
  const mainColor = scene.background
  const keep = new Set()
  const preserve = (m) => {
    for (const a of [m.geometry, m.material, m.material?.map]) if (a) keep.add(a)
  }
  scene.traverse(preserve)
  for (const model of models.assets.values()) model.traverse(preserve)
  const state = { scene, lights, models, chapter, me, you, fx, low, counter }
  const business = poses(state)
  const eye = new T.PerspectiveCamera(42, 1, 0.055, 90)
  let w = 1,
    h = 1,
    wide = false,
    above = 0,
    below = 0,
    scale,
    cap = Infinity
  let clock = 0,
    shot = {},
    act,
    progress = 0
  function resize(width, height, head, feet, side, dpr = devicePixelRatio) {
    above = head
    below = feet
    wide = side
    const next = Math.min(cap, pixelRatio(width, height, dpr, low))
    if (w === width && h === height && scale === next) return
    w = width
    h = height
    scale = next
    renderer.setDrawingBufferSize(w, h, scale)
  }
  function render() {
    // Position the stage inside the clear space between prompt and answer panel.
    const reveal = ease(progress, 0.15, 0.72)
    const top = wide ? 0 : mix(above, Math.min(above, 68), reveal)
    const bottom = wide ? 0 : mix(below, Math.min(h * 0.32, 246), reveal)
    const centre = (h + top - bottom) / 2
    const room = Math.max(h * 0.36, h - top - bottom)
    const width = Math.max(
      (shot.span ?? 3.14) / (wide ? 0.54 : 1),
      ((shot.height ?? 2.32) * w) / room,
    )
    const depth = shot.distance ?? 5.86
    const x = (shot.x ?? 0) + 0.021 * Math.sin(clock * 0.96)
    const y = (shot.y ?? 1.117) + 0.012 * Math.sin(clock * 1.56)
    const z = shot.z ?? 0
    eye.fov = T.MathUtils.radToDeg(2 * Math.atan((width * h) / (2 * w * depth)))
    eye.aspect = w / h
    eye.position.set(x + 0.031 * Math.cos(clock), y + (shot.rise ?? 0.535), z + depth)
    eye.lookAt(x, y, z)
    eye.setViewOffset(w, h, wide ? w * 0.2 : 0, h * 0.5 - centre, w, h)
    eye.updateProjectionMatrix()
    renderer.render(scene, eye)
    return renderer.info.render
  }
  const leftX = counter ? -0.824 : -0.783
  const leftZ = counter ? -0.655 : -0.107
  const shadowSize = me.shadow.scale.clone()
  function stand() {
    me.step(0.811, 0, 0.12)
    you.step(leftX, 0, leftZ)
    me.root.rotation.set(0, -0.628, 0)
    you.root.rotation.set(0, 0.598, 0)
    me.shadow.scale.copy(shadowSize)
    you.shadow.scale.copy(shadowSize)
    me.root.scale.setScalar(me.height)
    you.root.scale.setScalar(you.height)
  }
  function reset(q) {
    act?.dispose?.()
    clear(fx, keep)
    act = null
    progress = 0
    shot = {}
    clock = 0
    lights.set.visible = true
    lights.parked.visible = true
    if (models.extra) models.extra.visible = true
    if (lights.queue) lights.queue.visible = true
    lights.sun.intensity = lights.key
    lights.sky.intensity = lights.ambient
    lights.sky.color.copy(lights.day)
    lights.edge.intensity = lights.back
    scene.background = mainColor
    stand()
    business.show(q)
    idle(0, 0, false)
  }
  function idle(t, level, reduced) {
    if (reduced) t = 0
    clock = t
    business.poseActors(
      t,
      {
        turn: 0.256 + 0.034 * Math.sin(t * 1.73),
        look: 0.92,
        open: level * 1.42,
        blink: blink(t),
        brow: level * 0.38,
        nod: -0.066 * level,
        lean: 0.018 * Math.sin(2.7 * t),
        lag: level * 0.51,
      },
      {
        turn: -0.25,
        look: -0.92,
        open: 0.043,
        blink: blink(t + 0.86),
        nod: 0.023 * Math.cos(2 * t),
        lean: 0.017 * Math.sin(1.82 * t),
      },
    )
  }
  function prepare(outcome) {
    const mode = gag(outcome.gag)
    const data = outcome.gag.slice(outcome.gag.indexOf(':') + 1)
    const arg = outcome.gag.includes(':') ? data : ''
    act = mode.make(state, arg)
    fx.visible = false
  }
  function reaction(g, outcome, t, reduced) {
    const start = timing.listen + timing.take
    const eyes = ease(t, 0, 0.177)
    you.glance(0.03 - 0.059 * eyes)
    me.glance(-0.03 + 0.045 * eyes)
    if (t < timing.listen || (reduced && t < start)) return
    business.show(null)
    stand()
    const p = reduced ? 1 : Math.min(1, Math.max(0, t - start) / g.duration)
    progress = p
    const wind = ease(t, timing.listen, start) * (1 - ease(p, 0, 0.26))
    const lag = ease(t, timing.listen + 0.1, start) * (1 - ease(p, 0.09, 0.36))
    you.pose({
      turn: 0.25 + 0.183 * wind,
      look: -0.85,
      nod: -0.137 * wind,
      lean: -0.109 * lag,
      lag,
    })
    me.pose({
      turn: -0.25,
      look: 0.27,
      brow: wind * 0.88,
      nod: 0.052 * wind,
      open: 0.079 + wind * 0.17,
    })
    if (t < start) return
    fx.visible = true
    shot = act(p, reduced) || {}
  }
  return {
    reset,
    resize,
    idle,
    render,
    reaction,
    prepare,
    gag,
    async warm(command) {
      await models.warm(command)
      for (const model of models.assets.values()) model.traverse(preserve)
    },
    conserve() {
      if (scale <= 0.76) return
      renderer.shadowMap.enabled = false
      cap = scale = Math.max(0.76, scale * 0.78)
      renderer.setDrawingBufferSize(w, h, scale)
    },
    dispose() {
      act?.dispose?.()
      clear(scene)
      lights.sun.shadow.dispose()
      mainColor.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
