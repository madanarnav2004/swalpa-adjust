import * as T from 'three'
import { queue } from './traffic.js'
import { box, ball } from './effects.js'
import { suitcase } from '../models/suitcase.js'
import { group, sign, place, pool } from '../models/library.js'
import book from '../../content/book.json' with { type: 'json' }

// Sky, bounce, key and back light in the same palette as the flyover.
const lighting = {
  street: [0xffe5d1, 0xd0b4de, 0xffd292, 0xff813e, 0xa97586],
  gate: [0xfff3d4, 0xc9d9ed, 0xffe5b4, 0xffa561, 0xb3cdb0],
  room: [0xa0c5e2, 0xac96ba, 0xcfffdc, 0xff8a4e, 0x756387],
  counter: [0xffefd9, 0xeeb5a2, 0xffdd98, 0xff9539, 0xf2be97],
  park: [0xf6e5db, 0x95cfc2, 0xffce83, 0xff993f, 0xe6b996],
}
export function scenery(scene, models, c, low) {
  const set = group(scene)
  const ui = book.ui.scenery
  const jam = models.assets.has('flyover')
  const [top, bounce, key, rim, haze] = jam
    ? [0xe4d5ff, 0xb3a4d9, 0xffc996, 0xff4724, 0x895781]
    : lighting[c.place]
  const night = c.place === 'room',
    park = c.place === 'park'
  const sky = new T.HemisphereLight(top, bounce, night ? 1.39 : 1.64)
  const sun = new T.DirectionalLight(key, night ? 1.92 : 2.11)
  sun.position.set(5, night ? 8 : 4.75, 4.4)
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { near: 0.25, far: 19, left: -4, right: 4, bottom: -4, top: 4 })
  sun.shadow.normalBias = 0.012
  sun.shadow.bias = -0.0005
  sun.castShadow = !low
  const edge = new T.DirectionalLight(rim, night ? 2.2 : 3.62)
  edge.position.set(-3, 2.02, -4)
  const fill = new T.DirectionalLight(0x91caff, night ? 1.65 : 1.29)
  fill.position.set(-5, 2, 0.41)
  scene.add(sky, sun, edge, fill)
  scene.fog = new T.Fog(haze, 6.3, park ? 15 : 26)
  const skyMap = document.createElement('canvas')
  skyMap.width = 32
  skyMap.height = 512
  const ctx = skyMap.getContext('2d')
  const grad = ctx.createLinearGradient(0, 0, 0, 512)
  grad.addColorStop(0, night ? '#202246' : park ? '#7179a0' : '#512f60')
  grad.addColorStop(0.63, night ? '#735b78' : '#ff9959')
  grad.addColorStop(0.82, night ? '#a27c87' : '#ffdf97')
  grad.addColorStop(1, '#97656b')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 32, 512)
  scene.background = new T.CanvasTexture(skyMap)
  scene.background.colorSpace = T.SRGBColorSpace
  set.add(models.main)
  const traffic = jam ? group(set) : null
  if (traffic) {
    const { bus, car } = queue(traffic, models)
    bus.position.set(-1.176, 0, -1.318)
    car.position.set(1.085, 0, -1.261)
    traffic.add(models.extra)
    models.extra.position.set(0.357, 0, -1.083)
    models.extra.rotation.y = 0.437
  } else if (models.extra) {
    set.add(models.extra)
    if (c.decor === 'auto') {
      models.extra.position.set(-0.35, 0, -1.89)
      models.extra.rotation.y = 1.15
    }
  }
  set.traverse((m) => {
    if (m.isMesh) {
      m.receiveShadow = true
      m.castShadow = !!models.extra && m.parent !== models.main && m.material.emissiveIntensity < 2
    }
  })
  // Keep the walls and roof out of the key light's path.
  models.main.traverse((m) => {
    if (m.isMesh) m.castShadow = false
  })
  function board(text, x, y, z, w, h, bg = '#822d26', fg = '#fff0b6') {
    const panel = sign(w, h, (ctx, write, W, H) => {
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)
      ctx.strokeStyle = fg
      ctx.lineWidth = 2
      ctx.strokeRect(6, 6, W - 12, H - 12)
      write(text, H * 0.57, H * 0.75, fg, 0.91)
    })
    return place(set, panel, x, y, z)
  }
  function prop(name, x, y, z, scale = 1) {
    const item = place(set, models.object(name), x, y, z)
    item.scale.setScalar(scale)
    item.traverse((m) => {
      if (m.isMesh) m.castShadow = true
    })
    return item
  }
  // Hide the parked shadow and sign when the vehicle drives away.
  const parked = group(set)
  let busSign
  if (c.place === 'street') {
    const shift = { car: 0, scooter: 1, barricade: 2, auto: 3, cart: 4 }[c.decor] ?? 0
    ui.street.forEach((line, i) =>
      board(
        ui.street[(i + shift) % ui.street.length],
        (i - 2) * 3.22 + 0.2,
        2.695,
        -4.03 - (i % 2 ? 0.28 : 0),
        3.1,
        0.569,
        (i + shift) % 2 ? '#165450' : '#a03121',
      ),
    )
    pool(parked, 4.33, 1.492, 0x24132d, 0.84).position.set(-0.538, 0.019, -1.426)
    if (c.decor === 'car') board(ui.car, -0.422, 1.591, -1.64, 0.462, 0.13, '#ffbb27', '#201a24')
    if (c.decor === 'bus') {
      busSign = board(ui.bus, -0.361, 2.749, -1.019, 2.785, 0.409, '#23253a', '#ffb446')
      parked.add(busSign)
    }
    if (c.decor === 'barricade') board(ui.barricade, 0, 0.495, -1.159, 0.805, 0.345)
  }
  if (jam) {
    const brake = new T.PointLight(0xff341a, 3.3, 3.9)
    place(set, brake, -1.17, 0.858, -0.462)
  }
  if (models.bag) {
    const luggage = suitcase(set, models.bag)
    luggage.position.set(-0.292, 0.009, 0.252)
    luggage.rotation.y = -0.244
  }
  if (c.place === 'gate') {
    if (c.who === 'landlord') {
      board(ui.gate, -0.092, 0.826, -1.029, 0.82, 0.349, '#fff7d0', '#a73022').rotation.z = -0.067
      prop('key', -0.312, 0.954, -1.094, 0.753).rotation.z = Math.PI - 0.109
    } else if (c.who === 'watchman') {
      const register = group(set, -0.236, 0, 0.121)
      box(register, 0.484, 0.052, 0.369, 0xb1773e, 0, 0.813, 0)
      box(register, 0.297, 0.746, 0.276, 0x395154, 0, 0.412, 0)
      box(register, 0.371, 0.056, 0.333, 0x252735, 0, 0.066, 0)
      box(register, 0.453, 0.035, 0.308, 0x9e3223, 0, 0.861, 0)
      for (const sign of [-1, 1])
        box(register, 0.204, 0.032, 0.273, 0xffe9bf, sign * 0.106, 0.889, 0).rotation.z =
          sign * 0.106
      box(register, 0.116, 0.021, 0.029, 0x181c3a, 0.094, 0.921, 0.039).rotation.y = -0.41
      register.rotation.y = 0.418
    } else {
      // A string of marigolds above the milk bag and rangoli.
      for (let i = 0; i < 23; i++)
        ball(
          set,
          i % 5 === 0 ? 0xf04724 : 0xffb332,
          (i - 11) * 0.113,
          1.457 - 0.203 * Math.sin((i * Math.PI) / 22),
          -1.124,
          0.064,
        )
    }
  }
  if (c.place === 'counter') {
    board(c.sign, -0.31, 2.747, -2.492, 3.25, 0.57)
    ui.counter.forEach((t, i) => board(t, 1.799, 2.414 - i * 0.379, -2.465, 0.959, 0.36, '#173e38'))
    prop('idli', -0.77, 1.01, 0.137, 1.34)
    prop('coffee', -0.184, 1.01, 0.095, 0.9)
  }
  if (c.decor === 'wedding') {
    prop('leaf', -0.67, 0.917, 0.055, 1.33)
    prop('bucket', -1.375, 0.917, 0.098).name = 'pail'
  }
  if (c.decor === 'pipe' || c.decor === 'beds')
    prop(c.decor === 'pipe' ? 'bucket' : 'slipper', -0.24, 0.01, -0.91, 1.55)
  if (c.decor === 'salon') board(ui.salon, 0, 2.276, -1.78, 1.11, 0.32, '#922138')
  if (c.decor === 'beds') board(ui.beds, 0.078, 2.338, -1.82, 1.58, 0.361, '#11545e')
  if (c.decor === 'pub') {
    board(c.sign ?? ui.pub, 0, 2.138, -1.486, 1.953, 0.791, '#132834', '#f7d64c')
    const lamp = new T.PointLight(0xff2658, 6, 4)
    place(set, lamp, -1.88, 2.4, -0.4)
  }
  if (night) {
    const tube = new T.PointLight(0xccffea, 3.4, 4.3)
    place(set, tube, 0, 2.44, -1.27)
  }
  // Faint mottled leaf shadows and stray patches of sunlight on the floor.
  if (park || c.place === 'gate') {
    const dapple = sign(7, 4, (ctx, _, w, h) => {
      for (let i = 0; i < 420; i++) {
        const x = Math.sin(357 * i) * w * 0.32 + Math.cos(27 * i) * w * 0.15 + w * 0.5
        const y = Math.sin(242 * i) * h * 0.47 + h * 0.5
        ctx.fillStyle = 'rgba(39,26,56,.093)'
        ctx.beginPath()
        ctx.ellipse(x, y, 7 + 13 * (i % 3), 8, i, 0, Math.PI * 2)
        ctx.fill()
      }
    })
    place(set, dapple, 0, 0.017, 0.1).rotation.x = -Math.PI / 2
  }
  return {
    set,
    queue: traffic,
    parked,
    busSign,
    sky,
    sun,
    edge,
    fill,
    ambient: sky.intensity,
    key: sun.intensity,
    back: edge.intensity,
    day: sky.color.clone(),
  }
}
