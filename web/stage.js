import * as THREE from 'three'
import { timing } from './engine.js'
import { pixelRatio } from './quality.js'
import { group, pool } from './models/library.js'
import { loadCast } from './models/cast.js'
import { performer } from './models/performer.js'
import { ejipura, twilight } from './models/ejipura.js'
import { actor } from './models/actor.js'
import { auto } from './models/auto.js'
import { suitcase } from './models/suitcase.js'
import { street } from './models/street.js'
import { phone } from './models/phone.js'
import { cameraRig } from './camera.js'
import { weather } from './effects.js'

export async function makeStage(canvas, copy, context, low = false) {
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true })
  renderer.setClearColor(0, 0)
  const [cast] = await Promise.all([
    loadCast(low),
    document.fonts.load('800 60px "Anek Kannada Variable"'),
  ])
  const scene = new THREE.Scene()
  scene.fog = cast ? new THREE.Fog(0x785569, 22, 93) : new THREE.FogExp2(0xf0a079, 0.027)
  const sky = new THREE.HemisphereLight(0xffeddf, 0xe4b5cf, 1.69)
  const sun = new THREE.DirectionalLight(0xffdd9c, 2.12)
  sun.position.set(6, 4, 4)
  const rim = new THREE.DirectionalLight(0xff9641, 3.55)
  rim.position.set(-2, 2, -4)
  scene.add(sky, sun, rim)
  if (cast) {
    const fill = new THREE.DirectionalLight(0x7ecaff, 1.68)
    fill.position.set(-5, 2, 0.3)
    scene.add(fill)
  }
  const set = cast ? ejipura(scene, copy, cast, low) : street(scene, copy, low)
  const fx = weather(scene, low)
  const rig = cameraRig(!!cast)
  const fleet = ['curly', 'elder', 'twist', 'beard'].map((name, i) =>
    auto(scene, name, copy, cast, i),
  )
  const car = fleet[0]
  // The new pavement sits at ground level and the pelvis is 0.88 m high.
  const boy = cast ? performer(group(scene, 0, 0.074, 0), ...cast.boy) : actor(scene, 'bachelor')
  const aunty = actor(scene, 'aunty')
  const bag = suitcase(scene, cast?.suitcase)
  const mobile = phone(scene, copy.phone)
  const shadow = pool(scene, 1.076, 0.692, cast ? 0x010412 : 0x35142b, cast ? 1 : 0.8)
  const state = { car, fleet, boy, bag, aunty, shadow, mobile, fx, set, detailed: !!cast }
  let stationary = 0,
    line,
    clock = 0,
    shot = {},
    cameraTime = 0
  const stand = () => {
    boy.crowd?.(false)
    boy.hip.scale.setScalar(1)
    boy.hip.position.set(1.188, 0.806, -1.052)
    boy.hip.rotation.set(0, -1.013, 0)
    boy.pose({ turn: 0.289, look: -1, nod: 0.084 })
    shadow.position.set(1.188, cast ? 0.012 : 0.18, -1.052)
  }
  function reset(q) {
    line = q
    stationary = 0
    shot = {}
    const wet = q.scene.rain
    if (cast) twilight({ sky, sun, rim, fog: scene.fog }, wet)
    else {
      sky.color.set(wet ? 0xc6d2ff : 0xffeddf)
      sun.color.set(wet ? 0xffead0 : 0xffdd9c)
      sun.intensity = wet ? 1.38 : 2.12
      rim.intensity = wet ? 2.18 : 3.55
      scene.fog.color.set(wet ? 0x8883ac : 0xf0a079)
    }
    canvas.classList.toggle('wet', wet)
    set.root.position.x = 0
    fx.drops.visible = wet
    if (wet) fx.rain(clock)
    fx.confetti.visible = false
    mobile.frame.visible = aunty.hip.visible = false
    shadow.visible = true
    for (const a of fleet) a.reset(q.scene.fare)
    stand()
    bag.visible = true
    bag.position.set(2.004, cast ? 0 : 0.171, -1.1)
    bag.rotation.set(0, -0.21, 0)
    bag.scale.setScalar(0.811)
    cameraTime = 0
  }
  function idle(time, talking, reduced) {
    if (reduced) return
    clock = time
    cameraTime = time * 0.78
    fx.rain(time)
    set.lamps.material.color.setScalar(time % 8 < 0.093 ? 0.38 : 1.36)
    const blink = (t) => Math.max(0, 1 - Math.abs((t % 3.53) - 3.22) / 0.094)
    car.driver.pose({
      seat: 1,
      reach: 1,
      turn: -0.75 + 0.027 * Math.cos(time * 1.7),
      look: 1,
      blink: blink(time),
      open: talking * 1.45,
      nod: -0.045 * talking,
      lag: talking * 0.35,
      lean: 0.017 * Math.sin(time * 2.7),
    })
    boy.pose({
      turn: 0.289,
      look: -1,
      nod: 0.084,
      blink: blink(time + 0.97),
      lean: 0.011 * Math.sin(time * 1.82),
    })
    car.garland.rotation.x = 0.031 * Math.sin(time * 3.24)
    stationary = car.garland.rotation.x
  }
  function reaction(gag, outcome, t, reduced) {
    // Settle the eyes first. All other joints and the street stay on their last frame.
    const glance = Math.min(1, t / 0.18)
    car.driver.glance(0.034 - 0.06 * glance)
    boy.glance(-0.034 + 0.042 * glance)
    const start = timing.listen + timing.take
    if (t < timing.listen) return
    if (reduced && t < start) return
    const take = THREE.MathUtils.smoothstep(t, timing.listen, start)
    const move = Math.max(0, (t - start) / gag.duration)
    const p = reduced ? 1 : Math.min(1, move)
    const wind = take * (1 - THREE.MathUtils.smoothstep(p, 0, 0.29))
    const lag = take * (1 - THREE.MathUtils.smoothstep(p, 0.1, 0.41))
    const anticipate =
      THREE.MathUtils.smoothstep(t, timing.listen + 0.115, start) *
      (1 - THREE.MathUtils.smoothstep(p, 0, 0.32))
    car.driver.pose({
      seat: 1,
      reach: 1,
      turn: -0.75 - 0.18 * wind,
      look: -0.7,
      nod: -0.137 * wind,
      lean: -0.096 * anticipate,
      lag,
    })
    car.shell.rotation.z = 0.027 * anticipate
    car.garland.rotation.x = stationary + 0.159 * lag
    if (t < start) return
    if (!reduced) fx.rain(clock + p * gag.duration)
    shot = gag.play(state, p, line.scene.fare, outcome.fare, reduced) || {}
    if (!reduced) cameraTime = clock * 0.78 + p
  }
  let limit = Infinity,
    width,
    height,
    ratio
  function resize(w, h, above, below, landscape, density = devicePixelRatio) {
    rig.resize(w, h, above, below, landscape)
    const dpr = Math.min(limit, pixelRatio(w, h, density, low))
    if (w === width && h === height && dpr === ratio) return
    width = w
    height = h
    ratio = dpr
    renderer.setDrawingBufferSize(w, h, dpr)
  }
  function render() {
    // Headlight reflections extend toward the viewer regardless of steering.
    if (cast) for (const { base, streak } of fleet) streak.rotation.y = -base.rotation.y
    rig.shoot(shot, cameraTime)
    renderer.render(scene, rig.eye)
    return renderer.info.render
  }
  return {
    detailed: !!cast,
    reset,
    idle,
    reaction,
    render,
    resize,
    dispose() {
      renderer.dispose()
      renderer.forceContextLoss()
    },
    conserve() {
      if (ratio <= 0.75) return
      limit = ratio = Math.max(0.75, ratio * 0.75)
      renderer.setDrawingBufferSize(width, height, ratio)
      render()
    },
  }
}
