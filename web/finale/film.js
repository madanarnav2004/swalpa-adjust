import * as T from 'three'
import { ensembleModels } from '../models/shared.js'
import { ride } from '../ensemble/traffic.js'
import { group, place, pool, sign } from '../models/library.js'
import { ball, box, card, flecks } from '../ensemble/effects.js'
import { arc, ease, mix } from '../motion.js'
import { pixelRatio } from '../quality.js'
import { brigadeRoad, nightSky, wings } from './street.js'

// Everyone you argued with on the way here, and where they dance.
const guests = [
  ['landlord', -1.55, 0.35],
  ['aunty', 1.62, 0.5],
  ['cop', -2.5, -0.55],
  ['waiter', 2.52, -0.42],
  ['pguncle', -2.05, 1.25],
  ['vendor', 2.12, 1.32],
  ['conductor', -3.1, -1.7],
  ['barber', 3.1, -1.6],
]
// Seconds at which each shot starts.
export const shots = { sky: 3.7, meter: 5.35, dive: 7.4, party: 11, twist: 18.5, end: 21.9 }

function gradient(stops) {
  const canvas = document.createElement('canvas')
  canvas.width = 8
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  const fill = ctx.createLinearGradient(0, 0, 0, 256)
  stops.forEach(([at, colour]) => fill.addColorStop(at, colour))
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, 8, 256)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

export async function makeFilm(canvas, { traffic, copy, low, from, total }) {
  const cast = low ? guests.slice(0, 4) : guests
  const models = await ensembleModels(traffic, low)
  await Promise.all([
    ...cast.map(([who]) => models.warm('crowd:' + who)),
    models.warm('crowd:bouncer'),
    document.fonts.load('800 52px "Anek Kannada Variable"'),
  ])
  const renderer = new T.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'low-power' })
  const scene = new T.Scene()
  const eye = new T.PerspectiveCamera(42, 1, 0.1, 140)
  const sky = new T.HemisphereLight()
  const sun = new T.DirectionalLight()
  const rim = new T.DirectionalLight()
  scene.add(sky, sun, rim)

  // The auto, with the driver and you inside it.
  const seats = group(scene)
  const you = models.person(seats, 'auto driver')
  const me = models.person(seats)
  const drive = ride({ you, me, models, fx: seats })
  const auto = seats.children.find(
    (child) => child.isGroup && child !== you.root && child !== me.root,
  )
  const spread = wings(auto)

  // The flyover, in the same miniature as the traffic chapter's jump.
  const bridge = group(scene)
  const deck = place(bridge, models.assets.get('flyover').clone(), 0, -4.195, -2.174)
  deck.scale.setScalar(0.54)
  const town = place(bridge, models.main, 0, -2.95, -8)
  town.scale.setScalar(0.59)
  const boards = Array.from({ length: total }, (_, i) => {
    const wide = 1.84 / total
    const board = box(
      bridge,
      wide * 0.95,
      0.075,
      0.9,
      [0xec913b, 0xffbc69, 0xf6a645][i % 3],
      -0.92 + (i + 0.5) * wide,
      0,
      0.3,
      0.01,
    )
    board.rotation.y = Math.cos(i * 93) * 0.035
    return board
  })

  const night = nightSky(scene, low)
  const meter = card(
    night.root,
    1.5,
    0.5,
    (ctx, write, w, h, value = 300) => {
      ctx.fillStyle = '#211720'
      ctx.fillRect(0, 0, w, h)
      ctx.shadowBlur = 11
      ctx.shadowColor = '#f32'
      write('₹' + value.toLocaleString('en-IN'), h * 0.59, h * 0.86, '#ff5137')
    },
    0x32232c,
    0.12,
  )
  let fare

  const road = brigadeRoad(scene, copy, low)
  const people = cast.map(([who, x, z], i) => {
    const person = models.person(road.root, who, false)
    const shades = i % 2 ? null : glasses(road.root)
    return { person, x, z, i, shades }
  })
  const own = [glasses(road.root), glasses(road.root)]
  const bouncer = models.person(road.root, 'bouncer', false)
  const price = group(road.root)
  const notice = card(
    price,
    1.72,
    0.86,
    (ctx, write, w, h) => {
      ctx.fillStyle = '#17101c'
      ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = '#ff5f94'
      ctx.lineWidth = 7
      ctx.strokeRect(12, 12, w - 24, h - 24)
      write(copy.entry, h * 0.35, h * 0.34, '#ff5f94', 0.84)
      write(copy.price, h * 0.7, h * 0.42, '#fff0c6', 0.84)
    },
    0x2a2430,
    0.07,
  )
  for (const s of [-1, 1]) box(price, 0.022, 6, 0.022, 0x6d5a4a, s * 0.52, 3.4, 0)
  const colours = [0xffcf3f, 0xff4f86, 0x3fd0ff]
  const flakes = low ? 20 : 44
  const confetti = colours.map((c) =>
    flecks(road.root, flakes, c, new T.PlaneGeometry(0.075, 0.12)),
  )

  // Sunglasses follow the point between the eyes, whoever is wearing them.
  function glasses(parent) {
    const pair = group(parent)
    box(pair, 0.412, 0.029, 0.026, 0xffbb45, 0, 0.058, 0.051)
    for (const s of [-1, 1]) box(pair, 0.182, 0.134, 0.052, 0x180f21, s * 0.102, 0, 0.062, 0.042)
    pair.visible = false
    return pair
  }
  const a = new T.Vector3(),
    b = new T.Vector3()
  function wear(pair, person, up = 0) {
    pair.visible = true
    person.root.updateMatrixWorld(true)
    person.root.getObjectByName('eyeL').getWorldPosition(a)
    person.root.getObjectByName('eyeR').getWorldPosition(b)
    pair.position.copy(a.lerp(b, 0.5))
    pair.position.y += up
    pair.rotation.y = person.root.rotation.y
    pair.scale.setScalar(person.root.scale.x)
  }

  const backs = {
    dusk: gradient([
      [0, '#512f60'],
      [0.6, '#ff9959'],
      [0.82, '#ffdf97'],
      [1, '#97656b'],
    ]),
    night: gradient([
      [0, '#0d0c2b'],
      [0.6, '#2c2463'],
      [1, '#5b3a74'],
    ]),
    road: gradient([
      [0, '#140f2c'],
      [1, '#41254f'],
    ]),
  }
  const fogs = {
    dusk: new T.Fog(0x895781, 6.3, 26),
    night: new T.Fog(0x2c2463, 30, 70),
    road: new T.Fog(0x2a1a3d, 13, 58),
  }
  function light(name) {
    scene.background = backs[name]
    scene.fog = fogs[name]
    bridge.visible = name === 'dusk'
    night.root.visible = name === 'night'
    road.root.visible = name === 'road'
    if (name === 'dusk') {
      sky.color.set(0xe4d5ff)
      sky.groundColor.set(0xb3a4d9)
      sky.intensity = 1.64
      sun.color.set(0xffc996)
      sun.intensity = 2.1
      sun.position.set(5, 4.75, 4.4)
      rim.color.set(0xff4724)
      rim.intensity = 3.6
      rim.position.set(-3, 2, -4)
    } else if (name === 'night') {
      sky.color.set(0xbcc4ff)
      sky.groundColor.set(0x7a5a9e)
      sky.intensity = 1.5
      sun.color.set(0xfff0d0)
      sun.intensity = 1.9
      sun.position.set(3, 5, 6)
      rim.color.set(0xffe2a0)
      rim.intensity = 3
      rim.position.set(0, 3, -6)
    } else {
      sky.color.set(0xffd9c2)
      sky.groundColor.set(0xa0608c)
      sky.intensity = 1.55
      sun.color.set(0xffdca8)
      sun.intensity = 2.3
      sun.position.set(2.5, 5, 6)
      rim.color.set(0xff5fa0)
      rim.intensity = 3.4
      rim.position.set(-2, 4, -5)
    }
  }

  let w = 1,
    h = 1
  function resize(width, height, dpr = devicePixelRatio) {
    w = width
    h = height
    renderer.setPixelRatio(pixelRatio(w, h, dpr, low))
    renderer.setSize(w, h, false)
  }
  // Frame a box of the scene on any screen. Captions sit over the lower third.
  function look({ x = 0, y = 1, z = 0, span, height, distance, rise = 0, side = 0, tilt = 0 }) {
    const width = Math.max(span, (height * w) / h)
    eye.fov = T.MathUtils.radToDeg(2 * Math.atan((width * h) / (2 * w * distance)))
    eye.aspect = w / h
    eye.position.set(x + side, y + rise, z + distance)
    eye.up.set(Math.sin(tilt), Math.cos(tilt), 0)
    eye.lookAt(x, y, z)
    eye.updateProjectionMatrix()
  }

  const total20 = boards.length
  function takeoff(t) {
    light('dusk')
    boards.forEach((board, i) => {
      const start = i < from ? -1 : 0.1 + ((i - from) / Math.max(1, total20 - from)) * 0.8
      const drop = i < from ? 1 : ease(t, start, start + 0.24)
      board.visible = drop > 0
      board.position.y = 0.118 + 2.6 * (1 - drop)
    })
    const go = Math.max(0, t - 1.35)
    const x = -2.45 + 1.05 * go + 1.32 * go * go
    const climb = Math.max(0, x - 1)
    const pitch = 0.52 * ease(x, 0.8, 2.6)
    drive(t, {
      x,
      y: 0.125 + 0.24 * climb ** 1.55 + 0.006 * Math.sin(t * 47),
      z: 0.33,
      heading: 1.42,
      scale: 0.672,
      pitch,
    })
    me.pose({
      seat: 1,
      turn: -0.7,
      open: go ? 0.9 : 0.25,
      brow: go ? 1 : 0.4,
      lift: 0.62 * ease(go, 0.2, 0.7),
      up: ease(go, 0, 0.5),
    })
    spread(ease(x, 0.4, 1.7), climb ? Math.sin(t * 13) : 0)
    const follow = Math.max(-1.35, x * 0.88 + 0.22)
    look({
      x: follow,
      y: 0.78 + climb * 0.42,
      z: 0,
      span: 3.6,
      height: 4.2,
      distance: 7.2,
      rise: 0.25,
    })
  }

  function crossing(t) {
    light('night')
    night.moon.visible = true
    meter.visible = false
    const u = (t - shots.sky) / (shots.meter - shots.sky)
    drive(t, {
      x: mix(-5.6, 5.8, u),
      y: 1.1 + 1.5 * arc(u),
      z: -8,
      heading: 1.5,
      scale: 1,
      pitch: 0.25 * Math.cos(u * Math.PI),
      roll: 0.05 * Math.sin(t * 5),
    })
    spread(1, Math.sin(t * 13))
    night.update(t, 1.5)
    look({ x: 0.3, y: 2.7, z: -10, span: 7.6, height: 11.4, distance: 14 })
  }

  function flight(t) {
    light('night')
    night.moon.visible = false
    const u = (t - shots.meter) / (shots.dive - shots.meter)
    const fall = ease(u, 0.8, 1)
    const x = 0.22 * Math.sin(t * 1.3)
    const y = 0.16 * Math.sin(t * 2.1) - 3.6 * fall * fall
    drive(t, {
      x,
      y,
      z: 0,
      heading: 0.34 * (1 - fall),
      scale: 1,
      pitch: 0.05 - 0.95 * fall,
      roll: -0.13 * Math.sin(t * 1.3),
    })
    const shock = ease(u, 0.46, 0.62)
    me.pose({
      seat: 1,
      turn: -0.3,
      lift: 0.72,
      open: 0.4 + 0.9 * shock,
      brow: shock,
      up: 0.9 * shock,
      nod: -0.22 * shock,
    })
    spread(1, Math.sin(t * 13))
    night.update(t, 12)
    // The meter is still running.
    const value = Math.round((300 + 9200 * ease(u, 0.08, 0.76)) / 10) * 10
    meter.visible = true
    meter.position.set(x, y + 2.36, 0.62)
    if (value !== fare) meter.label.repaint((fare = value))
    look({ x: 0, y: 1.25, z: 0, span: 4.1, height: 5.9, distance: 7, rise: 0.5, side: 0.5 })
  }

  function dive(t) {
    light('road')
    const u = Math.min(1, (t - shots.dive) / (shots.party - shots.dive))
    const back = (1 - u) ** 1.5
    const z = -56 * back
    const y = 2.2 * Math.min(1, (1 - u) * 3.4) + 5.5 * Math.max(0, 1 - u / 0.24) ** 2
    const x = Math.sin(u * 10.5) * 0.95 * (1 - u)
    drive(t, {
      x,
      y,
      z,
      heading: 0.1 * Math.cos(u * 10.5) * (1 - u),
      scale: 1,
      pitch: -0.3 * Math.max(0, 1 - u / 0.3) + 0.2 * arc(ease(u, 0.72, 1)),
      roll: -6.2832 * (1 - ease(u, 0, 0.32)) - 0.27 * Math.cos(u * 10.5) * (1 - u),
    })
    me.pose({ seat: 1, turn: -0.2, lift: 0.95, open: 1.15, brow: 1 })
    spread(1 - ease(u, 0.93, 1), Math.sin(t * 13))
    crew(t, 0)
    road.update(t, { autoZ: z, party: 0 })
    hideTwist()
    look({
      x: x * 0.4,
      y: 1.35 + Math.max(0, y - 1) * 0.72,
      z,
      span: mix(6.2, 5.2, u),
      height: mix(7.6, 6.6, u),
      distance: mix(8.4, 9.2, u),
      rise: 0.55,
      tilt: 0.05 * Math.sin(u * 10.5),
    })
  }

  function crew(t, party, shock = 0) {
    for (const { person, x, z, i, shades } of people) {
      const enter = 1.35 * Math.sign(x) * (1 - party)
      const move = Math.sin(t * 6.8 + i * 0.8) * party * (1 - shock)
      person.step(x + enter, 0.17 * move * move, z - 0.25 * (1 - party))
      person.root.scale.setScalar(person.height)
      person.root.rotation.y = -x * 0.1 + 0.34 * Math.sin(t * 3.4 + i) * party * (1 - shock)
      person.pose({
        lift: shock ? 0.9 * (1 - ease(shock, 0.4, 1)) : 0.72 + 0.23 * move,
        step: 0.32 * move,
        tilt: 0.17 * move,
        lean: 0.05 * move,
        open: shock ? 1.1 : 0.42 + 0.3 * party,
        brow: shock,
        turn: shock ? -Math.sign(x) * 0.42 : 0,
        look: shock ? -Math.sign(x) : 0,
      })
      if (!shades) continue
      if (party > 0.2) wear(shades, person, 1.7 * (1 - ease(party, 0.2, 0.9)))
      else shades.visible = false
    }
  }

  function hideTwist() {
    bouncer.root.visible = bouncer.shadow.visible = false
    price.visible = false
    own[0].visible = own[1].visible = false
    for (const draw of confetti) for (let i = 0; i < flakes; i++) draw(i, 0, -9, 0)
  }

  function dance(t, shock) {
    light('road')
    const s = t - shots.party
    const party = ease(s, 0.1, 0.75)
    const still = ease(shock, 0, 0.2)
    const move = Math.sin(t * 6.8) * (1 - still)
    drive(t, {
      x: 0,
      y: 0.07 * move * move * party,
      z: -0.55,
      heading: 0,
      scale: 1,
      roll: 0.045 * Math.sin(t * 3.4) * party * (1 - still),
    })
    spread(0, 0)
    // Out of the back seat and on to the roof.
    const climb = ease(s, 0.15, 0.75)
    const roof = 1.84
    me.step(
      0,
      mix(0.9, roof, climb) + 0.9 * arc(climb) + 0.2 * move * move * climb,
      mix(-1.3, -0.62, climb),
    )
    me.root.scale.setScalar(me.height)
    me.root.rotation.set(0, 0.42 * Math.sin(t * 3.4) * (1 - still), 0)
    me.shadow.material.opacity = 0
    me.pose({
      lift: still ? 0.9 - 0.75 * ease(shock, 0.45, 1) : 0.85 + 0.2 * move,
      step: 0.3 * move,
      tilt: 0.16 * move,
      open: still ? 1.2 : 0.8,
      brow: still ? 1 : 0.4,
      nod: 0.24 * still,
      look: 0.5 * still,
    })
    const out = ease(s, 0.3, 0.85)
    const beside = low ? -0.98 : -0.92
    you.step(mix(-0.4, beside, out), 0.16 * move * move * out, mix(-0.3, 0.72, out))
    you.root.scale.setScalar(1.02)
    you.root.rotation.set(0, 0.16 - 0.36 * Math.sin(t * 3.4) * (1 - still), 0)
    you.pose({
      lift: still ? 0.2 : 0.8 - 0.22 * move,
      step: -0.32 * move,
      tilt: -0.17 * move,
      open: still ? 0.9 : 0.6,
      brow: still,
      turn: 0.35 * still,
    })
    wear(own[0], me, 1.7 * (1 - ease(s, 0.7, 1.05)))
    wear(own[1], you, 1.7 * (1 - ease(s, 0.8, 1.15)))
    crew(t, party, shock ? Math.max(0.01, shock) : 0)
    road.update(shock ? shots.twist : t, { autoZ: 0, party, power: 1 - 0.86 * still })
    confetti.forEach((draw, k) => {
      for (let i = 0; i < flakes; i++) {
        const born = ((i * 0.618 + k * 0.33) % 1) * 2.4
        const age = (s + 2.4 - born) % 2.4
        const show = !shock && s > 0.05 && (s > age || s > 2.4)
        const side = Math.sin(i * 12.9 + k * 4.1)
        draw(
          i,
          side * (0.5 + age * 1.45),
          show ? 1.6 + 3.9 * age - 2.45 * age * age : -9,
          1.35 + Math.cos(i * 7.7) * 0.9,
          1,
          t * (3 + (i % 5)) + i,
        )
      }
    })
    sky.intensity = mix(1.55, 0.72, still)
    sun.intensity = mix(2.3, 1.75, still)
    if (!shock) {
      bouncer.root.visible = bouncer.shadow.visible = price.visible = false
      const drift = ease(s, 0.8, 7)
      look({
        x: 0.28 * Math.sin(s * 0.55),
        y: 1.62,
        z: 0,
        span: mix(5.5, 4.7, drift),
        height: mix(7.2, 6.5, drift),
        distance: 9.2,
        rise: 0.3 - 0.35 * drift,
        side: 0.7 * Math.sin(s * 0.5),
      })
      return
    }
    // The music stops. Somebody would like a word.
    const q = t - shots.twist
    const walk = ease(q, 0.55, 1.55)
    bouncer.root.visible = bouncer.shadow.visible = q > 0.5
    bouncer.step(mix(4.6, 0.76, walk), 0.07 * Math.abs(Math.sin(q * 11)) * (1 - walk), 2.35)
    bouncer.root.scale.setScalar(bouncer.height)
    bouncer.root.rotation.y = mix(-1.35, -0.12, ease(q, 1.2, 1.65))
    const stop = ease(q, 1.6, 2)
    bouncer.pose({
      step: 0.6 * Math.sin(q * 11) * (1 - walk),
      nod: 0.09 * stop,
      open: 0.02,
      brow: -0.5,
      look: -0.4 * stop,
      turn: -0.12 * stop,
    })
    const drop = ease(q, 1.75, 2.05)
    price.visible = q > 1.7
    price.scale.setScalar(0.72)
    price.position.set(-0.4, mix(6, 1.42, drop) + 0.12 * arc(ease(q, 2.05, 2.35)), 2.3)
    price.rotation.z = 0.075 * Math.sin((q - 2) * 4.6) * Math.exp(-Math.max(0, q - 2) * 0.7)
    notice.rotation.y = 0.08
    const near = ease(q, 0.35, 1.5)
    look({
      x: mix(0, 0.08, near),
      y: mix(1.62, 1.5, near),
      z: mix(0, 1, near),
      span: mix(4.7, 3.25, near),
      height: mix(6.5, 5.3, near),
      distance: mix(9.2, 8, near),
      rise: mix(-0.05, 0.22, near),
    })
  }

  function render(t) {
    if (t < shots.sky) takeoff(t)
    else if (t < shots.meter) crossing(t)
    else if (t < shots.dive) flight(t)
    else if (t < shots.party) dive(t)
    else if (t < shots.twist) dance(t, 0)
    else dance(t, ease(t, shots.twist, shots.twist + 0.9))
    // The rig's roots live in one group, so nobody is left standing on a cloud.
    renderer.render(scene, eye)
    return renderer.info.render
  }
  // Decode and compile every set now. The cuts must not stutter.
  function prepare() {
    for (const t of [0.1, 4, 6, 8.2, 13, 21]) {
      render(t)
    }
  }
  return {
    resize,
    render,
    prepare,
    dispose() {
      scene.traverse((item) => {
        item.geometry?.dispose?.()
        for (const m of [item.material].flat()) {
          m?.map?.dispose()
          m?.dispose?.()
        }
      })
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
