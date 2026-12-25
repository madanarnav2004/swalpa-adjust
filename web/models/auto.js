import * as THREE from 'three'
import { group, place, model, sign, pool } from './library.js'
import { actor } from './actor.js'
import { performer } from './performer.js'
import { reflection } from './ejipura.js'

// Paint the ten glowing digits once. During fare changes we only copy three tiles.
function paintDial() {
  const sheet = document.createElement('canvas')
  sheet.width = 1390
  sheet.height = 205
  const ctx = sheet.getContext('2d')
  const segments = [
    'abcdef',
    'bc',
    'abdeg',
    'abcdg',
    'bcfg',
    'acdfg',
    'acdefg',
    'abc',
    'abcdefg',
    'abcdfg',
  ]
  for (let digit = 0; digit < 10; digit++) {
    ctx.save()
    ctx.translate(11 + digit * 139, 4)
    const strips = [
      [12, 10, 89, 17],
      [95, 23, 17, 69],
      [95, 105, 17, 69],
      [12, 170, 89, 17],
      [2, 105, 17, 69],
      [2, 23, 17, 69],
      [12, 90, 89, 17],
    ]
    strips.forEach((rect, index) => {
      const on = segments[digit].includes('abcdefg'[index])
      ctx.fillStyle = on ? '#ff6441' : '#351a23'
      ctx.shadowBlur = on ? 12 : 0
      ctx.shadowColor = '#fd3023'
      ctx.fillRect(...rect)
    })
    ctx.restore()
  }
  return (ctx, write, w, h, fare = 0) => {
    ctx.fillStyle = '#180f19'
    ctx.fillRect(0, 0, w, h)
    const digits = String(fare).padStart(3, '0')
    for (let i = 0; i < 3; i++) {
      ctx.drawImage(
        sheet,
        Number(digits[i]) * 139,
        0,
        139,
        205,
        ((49 + i * 139) * w) / 512,
        0,
        (139 * w) / 512,
        h,
      )
    }
  }
}

// Split the hanging marigolds and lemon from the single rigid export once.
// Keep the same position/colour buffers and give the thread its own pivot.
export function splitGarland(auto) {
  auto.updateMatrixWorld(true)
  let mesh
  auto.traverse((node) => {
    if (node.material?.name === 'SA · matte') mesh = node
  })
  const { index, attributes } = mesh.geometry
  const fixed = [],
    hanging = []
  const v = new THREE.Vector3()
  for (let i = 0; i < index.count; i += 3) {
    v.fromBufferAttribute(attributes.position, index.getX(i)).applyMatrix4(mesh.matrixWorld)
    const part = v.y > 1.7 && v.y < 2.19 && v.z > -0.32 ? hanging : fixed
    part.push(index.getX(i), index.getX(i + 1), index.getX(i + 2))
  }
  mesh.geometry.setIndex(fixed)
  const flowers = new THREE.BufferGeometry()
  for (const [key, attr] of Object.entries(attributes)) flowers.setAttribute(key, attr)
  flowers.setIndex(hanging)
  const bunch = new THREE.Mesh(flowers, mesh.material)
  bunch.applyMatrix4(mesh.matrixWorld)
  bunch.position.add(new THREE.Vector3(0, -2.17, 0.21))
  return bunch
}

function detailed(base, cast, levels) {
  const shell = group(base)
  const body = group(shell, 0.93, 0, 0)
  body.rotation.y = Math.PI / 2
  body.add(cast.auto.clone())
  const garland = group(body, 0, 2.17, -0.21)
  garland.add(cast.flowers.clone())
  const driver = performer(body, ...levels)
  driver.hip.position.set(0, 0.841, -0.678)
  driver.hip.scale.setScalar(1.144)
  // The new tyres are attached to the shell. Its bounce drives both.
  return { shell, driver, garland, wheels: shell }
}

function original(base, p, style, copy) {
  const shell = place(base, p.shell)
  const wheels = place(base, p.tyres)
  const garland = place(shell, p.flowers, 1.155, 1.965, 0)
  const driver = actor(shell, style)
  driver.hip.position.set(0.127, 0.852, 0)
  driver.hip.rotation.y = Math.PI / 2
  driver.hip.scale.setScalar(0.846)
  const badge = sign(1.395, 0.181, (_, write, w, h) =>
    write(copy.visor, h * 0.56, 55, '#381717', 0.95),
  )
  place(shell, badge, 1.312, 2.084, 0).rotation.y = Math.PI / 2
  const side = sign(0.442, 0.114, (_, write, w, h) => write(copy.side, h * 0.61, 92, '#802f22'))
  place(shell, side, -1.293, 1.877, 0.767)
  return { shell, driver, garland, wheels }
}

export function auto(parent, style, copy, cast, index) {
  const p = model('auto')
  const base = group(parent)
  const shade = pool(
    base,
    cast ? 3.76 : 4.53,
    cast ? 1.78 : 2.18,
    cast ? 0x070416 : 0x201329,
    cast ? 0.99 : 0.84,
  )
  shade.position.set(-0.08, 0.014, 0)
  const { shell, driver, garland, wheels } = cast
    ? detailed(base, cast, cast.drivers[index])
    : original(base, p, style, copy)
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: shade.material.map,
      color: 0xffae38,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )
  const heading = cast ? -0.115 : -0.391
  const bench = cast ? [-1.503, 1.052, 0.23] : [-1.817, 1.049, 0.65]
  let streak
  if (cast) {
    place(shell, halo, 1.114, 0.966, 0).scale.setScalar(0.62)
    halo.material.opacity = 0.77
    streak = reflection(base)
  } else {
    place(shell, halo, 1.668, 0.907, 0).scale.setScalar(0.855)
    const light = pool(base, 1.97, 0.634, 0xffb643, 0.45, true)
    light.position.set(2.182, 0.017, 0)
  }
  const meter = place(shell, p.meter, -0.17, 2.707, 0)
  let dial
  if (style === 'curly') {
    dial = place(meter, sign(1.067, 0.427, paintDial(), 256), 0, 0.018, 0.119)
    dial.material.map.generateMipmaps = false
    dial.material.map.minFilter = THREE.LinearFilter
  }
  let last
  function fare(value) {
    value = Math.round(value)
    if (dial && value !== last) dial.repaint((last = value))
  }
  function reset(value) {
    driver.crowd?.(false)
    base.scale.setScalar(1)
    base.visible = style === 'curly'
    base.position.set(-0.885, 0, 0.064)
    base.rotation.set(0, heading, 0)
    wheels.rotation.set(0, 0, 0)
    wheels.position.set(0, 0, 0)
    shell.rotation.set(0, 0, 0)
    shell.position.set(0, 0, 0)
    garland.rotation.set(0, 0, 0)
    meter.visible = style === 'curly'
    meter.position.set(-0.17, 2.707, 0)
    meter.rotation.set(0, -base.rotation.y, 0)
    meter.scale.setScalar(1)
    fare(value)
    driver.pose({ seat: 1, reach: 1, turn: -0.75, look: 1 })
  }
  return { base, shell, wheels, driver, garland, meter, fare, reset, heading, bench, streak }
}
