import * as T from 'three'
import { group, place, sign } from '../models/library.js'
import { box, card } from '../ensemble/effects.js'

// One repeatable source keeps every window, bulb and dancer in the same place.
function dice(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

let dot
export function glow(positions, size, colours) {
  if (!dot) {
    const spot = document.createElement('canvas')
    spot.width = spot.height = 32
    const ctx = spot.getContext('2d')
    const fade = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
    fade.addColorStop(0, '#fff')
    fade.addColorStop(0.28, '#fffd')
    fade.addColorStop(1, '#fff0')
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, 32, 32)
    dot = new T.CanvasTexture(spot)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  shape.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  const points = new T.Points(
    shape,
    new T.PointsMaterial({
      size,
      map: dot,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
    }),
  )
  points.frustumCulled = false
  return points
}

// Every wall, ledge and window is the same unit box, drawn in two calls.
function blocks(parent, list, material) {
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), material, list.length)
  const item = new T.Object3D()
  const tint = new T.Color()
  list.forEach(([w, h, d, x, y, z, colour], i) => {
    item.position.set(x, y, z)
    item.scale.set(w, h, d)
    item.updateMatrix()
    mesh.setMatrixAt(i, item.matrix)
    mesh.setColorAt(i, tint.set(colour))
  })
  mesh.frustumCulled = false
  parent.add(mesh)
  return mesh
}

function silhouette() {
  // Far enough away that a head, a shirt and two raised arms are enough.
  const pieces = [
    [new T.CapsuleGeometry(0.2, 0.62, 3, 8), 0, 0.95, 0, 0],
    [new T.SphereGeometry(0.2, 10, 8), 0, 1.62, 0, 0],
    [new T.CapsuleGeometry(0.06, 0.52, 2, 6), -0.33, 1.62, 0, 0.42],
    [new T.CapsuleGeometry(0.06, 0.52, 2, 6), 0.33, 1.62, 0, -0.42],
  ]
  const position = [],
    normal = [],
    index = []
  for (const [shape, x, y, z, turn] of pieces) {
    shape.rotateZ(turn).translate(x, y, z)
    const start = position.length / 3
    position.push(...shape.attributes.position.array)
    normal.push(...shape.attributes.normal.array)
    for (const n of shape.index.array) index.push(n + start)
    shape.dispose()
  }
  const merged = new T.BufferGeometry()
  merged.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  merged.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  merged.setIndex(index)
  return merged
}

export function brigadeRoad(parent, copy, low) {
  const root = group(parent)
  const random = dice(733)
  const walls = [],
    windows = []
  const paint = ['#7d4a44', '#5d4a6d', '#93683f', '#46606a', '#86434f', '#6b5b49']
  const length = low ? 9 : 12
  for (let row = 0; row < length; row++) {
    const z = 5 - row * 6.4
    for (const s of [-1, 1]) {
      const n = row * 2 + (s > 0 ? 1 : 0)
      const h = 6.6 + ((n * 7) % 5) * 0.92
      const x = s * 6.2
      walls.push([3.2, h, 6.1, x, h / 2, z, paint[(n * 5) % 6]])
      walls.push([3.5, 0.2, 6.3, x, h, z, '#d9bf9c'])
      walls.push([0.62, 0.16, 6.1, s * 4.46, 3.02, z, '#d9bf9c'])
      windows.push([0.05, 2.1, 5.1, s * 4.58, 1.3, z, ['#ffd18a', '#ffbd63', '#ffe3b0'][n % 3]])
      for (let bar = 0; bar < 4; bar++)
        walls.push([0.12, 2.2, 0.1, s * 4.54, 1.3, z - 2.55 + bar * 1.7, '#291d2b'])
      for (let floor = 0; floor < Math.floor((h - 3.6) / 1.6); floor++)
        for (let i = 0; i < 3; i++) {
          const lit = random() > 0.36
          const pane = [0.05, 0.98, 1, s * 4.58, 4.25 + floor * 1.6, z - 1.9 + i * 1.9]
          if (lit) windows.push([...pane, ['#ffc974', '#ffb155', '#c79dff'][n % 3]])
          else walls.push([...pane, '#251d33'])
        }
    }
  }
  for (const s of [-1, 1]) walls.push([1.5, 0.2, 90, s * 3.85, 0.08, -30, '#5f4c5e'])
  blocks(root, walls, new T.MeshLambertMaterial())
  blocks(root, windows, new T.MeshBasicMaterial())

  // The shop signs face up the road so they read as the auto comes past.
  const colours = [
    ['#0c6048', '#fff4d2'],
    ['#a91e22', '#ffe06a'],
    ['#f2b423', '#26161f'],
    ['#223f7c', '#fff4d2'],
    ['#c7457a', '#fff4d2'],
    ['#2a2036', '#ffd35c'],
  ]
  copy.shops.forEach((text, i) => {
    const s = i % 2 ? 1 : -1
    const [bg, fg] = colours[i % colours.length]
    const board = card(
      root,
      1.72,
      0.62,
      (ctx, write, w, h) => {
        ctx.fillStyle = bg
        ctx.fillRect(0, 0, w, h)
        write(text, h * 0.56, h * 0.62, fg, 0.9)
      },
      0x2a1c2b,
      0.07,
    )
    board.position.set(s * 3.52, 3.62 + (i % 3) * 0.38, 0.8 - Math.floor(i / 2) * 6.4)
  })
  const banner = sign(
    6.4,
    1.05,
    (ctx, write, w, h) => {
      ctx.fillStyle = '#17543f'
      ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = '#fff4d2'
      ctx.lineWidth = 5
      ctx.strokeRect(8, 8, w - 16, h - 16)
      write(copy.road, h * 0.56, h * 0.62, '#fff4d2', 0.92)
    },
    1024,
  )
  place(root, banner, 0, 6.05, -9.4)

  // Strings of bulbs in a shallow arch over the road, with drops hanging off.
  const bulbs = [],
    tints = [],
    family = []
  const palette = [
    [1, 0.72, 0.29],
    [1, 0.32, 0.52],
    [1, 0.9, 0.68],
    [0.3, 0.86, 1],
  ]
  const top = (x) => 4.35 + 1.5 * Math.cos((x / 4.5) * 1.45)
  const strings = low ? 13 : 20
  for (let a = 0; a < strings; a++) {
    const z = 1.8 - a * 3.1
    const steps = low ? 24 : 36
    for (let i = 0; i <= steps; i++) {
      const x = -4.5 + (9 * i) / steps
      bulbs.push(x, top(x), z)
      family.push(a % 3)
      if (i % 3 !== 1) continue
      for (let drop = 1; drop < 2 + ((i + a) % 4); drop++) {
        bulbs.push(x, top(x) - drop * 0.2, z)
        family.push(i % 2 ? 2 : 3)
      }
    }
  }
  for (const kind of family) tints.push(...palette[kind])
  const lights = glow(bulbs, 0.27, tints)
  const base = Float32Array.from(tints)
  root.add(lights)
  // The same bulbs upside down, seen through a wet road.
  const wet = new T.Points(lights.geometry, lights.material)
  wet.scale.y = -1
  wet.frustumCulled = false
  root.add(wet)
  const road = new T.Mesh(
    new T.PlaneGeometry(40, 110),
    new T.MeshLambertMaterial({ color: 0x2c203b, transparent: true, opacity: 0.66 }),
  )
  road.rotation.x = -Math.PI / 2
  place(root, road, 0, 0, -36)

  const count = low ? 36 : 74
  const crowd = new T.InstancedMesh(
    silhouette(),
    new T.MeshLambertMaterial({ color: 0xffffff }),
    count,
  )
  crowd.frustumCulled = false
  root.add(crowd)
  const shirts = ['#7c2d3e', '#b98a56', '#2b6a6c', '#a9802f', '#54417c']
  const spots = Array.from({ length: count }, (_, i) => {
    crowd.setColorAt(i, new T.Color(shirts[i % shirts.length]))
    return {
      side: i % 2 ? 1 : -1,
      edge: 2.75 + random() * 1.15,
      middle: (random() - 0.5) * 5.4,
      z: -2.7 - (i / count) ** 1.25 * 34,
      phase: random() * 6,
      size: 0.93 + random() * 0.16,
    }
  })
  const person = new T.Object3D()

  // Coloured beams from the rooftops, only while the music is on.
  const beams = [
    [-4.4, 0xff4f93],
    [4.4, 0xffc02e],
    [-4.4, 0x46cfff],
    [4.4, 0x4de28d],
  ].map(([x, color], i) => {
    const shape = new T.ConeGeometry(1.15, 11, 18, 1, true).translate(0, -5.5, 0)
    const beam = new T.Mesh(
      shape,
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        fog: false,
      }),
    )
    return place(root, beam, x, 7.6, -4 - i * 2.2)
  })

  function update(t, { autoZ = 99, power = 1, party = 0 }) {
    const colour = lights.geometry.attributes.color
    const beat = Math.max(0, Math.sin(t * 6.8))
    for (let i = 0; i < family.length; i++) {
      const z = bulbs[i * 3 + 2]
      const near = Math.exp(-(((z - autoZ) / 3.6) ** 2))
      const level = power * (0.62 + 0.3 * Math.sin(t * 3.4 + z * 0.5) + 0.22 * beat + near)
      for (let c = 0; c < 3; c++) colour.array[i * 3 + c] = base[i * 3 + c] * level
    }
    colour.needsUpdate = true
    spots.forEach((p, i) => {
      const hop = Math.abs(Math.sin(t * 6.8 * 0.5 + p.phase)) * (0.07 + 0.25 * party)
      const x = T.MathUtils.lerp(p.side * p.edge, p.middle, party * (p.z < -4 ? 1 : 0))
      person.position.set(x, hop, p.z)
      person.rotation.set(0, 0, Math.sin(t * 3.4 + p.phase) * 0.08 * (0.3 + party))
      person.scale.setScalar(p.size)
      person.updateMatrix()
      crowd.setMatrixAt(i, person.matrix)
    })
    crowd.instanceMatrix.needsUpdate = true
    beams.forEach((beam, i) => {
      beam.material.opacity = party * power * (0.13 + 0.06 * Math.sin(t * 6.8 + i))
      beam.rotation.z = (i % 2 ? -0.52 : 0.52) + Math.sin(t * 1.7 + i * 2) * 0.33
      beam.rotation.x = 0.2 + 0.22 * Math.sin(t * 1.3 + i)
    })
  }
  return { root, update }
}

export function nightSky(parent, low) {
  const root = group(parent)
  const random = dice(419)
  const moon = new T.Mesh(
    new T.CircleGeometry(4.7, 48),
    new T.MeshBasicMaterial({ color: 0xfff0c6, fog: false }),
  )
  place(root, moon, 0.4, 2.6, -26)
  place(moon, glow([0, 0, 0.2], 24, [0.42, 0.33, 0.2]))
  const stars = [],
    shine = []
  for (let i = 0; i < (low ? 90 : 190); i++) {
    stars.push((random() - 0.5) * 90, -4 + random() * 42, -40 - random() * 12)
    const v = 0.35 + random() * 0.65
    shine.push(v, v, v)
  }
  root.add(glow(stars, 0.42, shine))
  // The city underneath. The red lights are traffic. None of them move.
  const city = [],
    lamps = []
  for (let i = 0; i < (low ? 320 : 760); i++) {
    const jam = i % 3 === 0
    city.push((random() - 0.5) * 100, -15 - random() * 3, -4 - random() * 46)
    lamps.push(...(jam ? [1, 0.17, 0.1] : [0.62, 0.45, 0.21]))
  }
  root.add(glow(city, 0.58, lamps))
  const count = low ? 42 : 84
  const clouds = new T.InstancedMesh(
    new T.SphereGeometry(1, 12, 8),
    new T.MeshLambertMaterial({ color: 0x9a90c8 }),
    count,
  )
  clouds.frustumCulled = false
  root.add(clouds)
  const puffs = Array.from({ length: count }, (_, i) => {
    const heap = Math.floor(i / 6)
    const side = heap % 2 ? 1 : -1
    return [
      side * (3.7 + ((heap * 37) % 13) * 0.8) + (random() - 0.5) * 3.3,
      -3.3 + ((heap * 5) % 6) * 0.36 + random() * 0.5,
      -((heap * 29) % 19) * 2 + (random() - 0.5) * 1.6,
      0.62 + random() * 0.95,
    ]
  })
  const puff = new T.Object3D()
  return {
    root,
    moon,
    update(t, speed) {
      puffs.forEach(([x, y, z, size], i) => {
        const span = 42
        puff.position.set(x, y, ((((z + t * speed) % span) + span) % span) - span + 5)
        puff.scale.set(size * 1.45, size * 0.76, size)
        puff.updateMatrix()
        clouds.setMatrixAt(i, puff.matrix)
      })
      clouds.instanceMatrix.needsUpdate = true
    },
  }
}

// Wings from the planks you laid. He did say it was not airplane.
export function wings(auto) {
  const timber = [0xd99445, 0xf2ad5b, 0xc78138]
  const pair = [-1, 1].map((s) => {
    const wing = group(auto, s * 0.52, 1.62, 0.1)
    timber.forEach((color, i) =>
      box(wing, 1.72 - i * 0.2, 0.06, 0.29, color, s * (0.83 - i * 0.09), 0, -0.31 + i * 0.32),
    )
    box(wing, 0.09, 0.09, 1.02, 0x84522e, s * 0.36, 0.055, 0)
    return wing
  })
  return (open, flap) =>
    pair.forEach((wing, i) => {
      wing.visible = open > 0.01
      wing.scale.setScalar(Math.max(0.01, open))
      wing.rotation.z = (i ? 1 : -1) * (0.13 + 0.36 * flap)
    })
}
