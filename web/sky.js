// Distant terraces use a single, seeded canvas, painted only on resize.
// The foreground cast and concrete spans are separate, lit 3D models.
export function paintSky(canvas, w, h) {
  const ratio = Math.min(devicePixelRatio, 1.65, 1600 / Math.max(w, h))
  canvas.width = Math.round(w * ratio)
  canvas.height = Math.round(h * ratio)
  const c = canvas.getContext('2d')
  const width = (w / h) * 1000
  c.scale(canvas.width / width, canvas.height / 1000)
  const wide = w >= h
  let seed = 560047
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function rect(x, y, w, h, color) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function path(points, color, weight) {
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    if (weight) {
      c.strokeStyle = color
      c.lineWidth = weight
      c.stroke()
    } else {
      c.fillStyle = color
      c.fill()
    }
  }
  function dot(x, y, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  function glow(x, y, r, rgb) {
    const field = c.createRadialGradient(x, y, 0, x, y, r)
    field.addColorStop(0, rgb)
    field.addColorStop(1, rgb.slice(0, 7) + '00')
    dot(x, y, r, field)
  }
  function gradient(start, end, stops) {
    const field = c.createLinearGradient(0, start, 0, end)
    for (const [at, col] of stops) field.addColorStop(at, col)
    return field
  }
  const x = width * (wide ? 0.73 : 0.76),
    y = wide ? 450 : 466,
    sun = wide ? 158 : Math.min(120, width * 0.25)
  rect(
    0,
    0,
    width,
    1000,
    gradient(0, 880, [
      [0, '#211935'],
      [0.2, '#523055'],
      [0.36, '#ae5365'],
      [0.49, '#ff9259'],
      [0.59, '#ffbc67'],
      [0.78, '#ec795a'],
      [1, '#563049'],
    ]),
  )
  glow(x, y, sun * 2.7, '#ff9b35f2')
  glow(x, y, sun * 1.5, '#ffcb4b')
  dot(
    x,
    y,
    sun,
    gradient(y - sun, y + sun, [
      [0, '#fffce3'],
      [0.5, '#fff5b1'],
      [1, '#ffbd5b'],
    ]),
  )
  // Thin, side-lit clouds and long streaks of dust.
  for (let i = 0; i < 44; i++) {
    const start = rand() * width,
      top = rand() * 335 + 181
    const breadth = rand() * 185 + 30
    const height = rand() * 9 + 1
    const edge = []
    for (let j = 0; j <= 28; j++) {
      const bend = Math.sin((Math.PI * j) / 28)
      edge.push([start + breadth * (j / 28 - 0.5), top - bend * (0.33 + 0.67 * rand()) * height])
    }
    path(edge, top < 325 ? '#ffa38322' : '#ff714532')
  }
  for (let j = 0; j < 3; j++) {
    const bx = x - sun * 1.13 - j * 23,
      by = y - sun * (0.65 + j * 0.19) + (j === 1 ? -8 : 4)
    path(
      [
        [bx - 7, by - 3],
        [bx - 1, by],
        [bx + 1, by + 2],
        [bx + 4, by - 2],
        [bx + 8, by - 3],
      ],
      '#582f46',
      1.5,
    )
  }
  function city(top, scale, wall, side, light) {
    let a = -40
    while (a < width) {
      const b = (rand() * 45 + 17) * scale
      const roof = top + (rand() + rand() - 1) * 58 * scale
      const edge = a + b * 0.78
      rect(a, roof, b, 1000 - roof, wall)
      rect(edge, roof, b * 0.23, 1000 - roof, side)
      rect(a - 1, roof - 2 * scale, b + 2, 2 * scale, side)
      if (rand() > 0.32) {
        // Stairwell and black rooftop water tank.
        rect(a + b * 0.12, roof - scale * 8, b * 0.34, scale * 8, wall)
        rect(a + b * 0.18, roof - scale * 14, 7 * scale, scale * 7, side)
        rect(a + b * 0.18 + scale, roof - scale * 15, 5 * scale, scale, side)
      }
      if (rand() > 0.72) rect(edge, roof - 16 * scale, 0.8 * scale, 17 * scale, side)
      for (let r = 0; r < 13; r++) {
        for (let col = a + scale * 3; col < edge - 4 * scale; col += 7 * scale) {
          const tint = rand() > 0.8 ? light : side
          rect(col, roof + (r * 10 + 3) * scale, 4 * scale, scale * (1 + rand() * 3), tint)
        }
      }
      a += b - 0.3
    }
  }
  city(557, 0.66, '#d67459', '#cf6656', '#ffd37b')
  city(592, 0.94, '#b75450', '#ac5253', '#ffad5b')
  city(661, 1.3, '#834054', '#79334c', '#ffb355')
  glow(x, 558, sun * 1.5, '#ffac43b5')
  const craneX = x + sun * 0.63
  c.save()
  c.translate(craneX, wide ? 335 : 387)
  const steel = '#813a39'
  for (let i = 0; i < 24; i++) {
    const u = i * 10
    path(
      [
        [0, 8 + u],
        [8, 18 + u],
        [0, 18 + u],
      ],
      steel,
      0.95,
    )
  }
  for (const offset of [0, 8]) rect(offset, 8, 1.2, 246, steel)
  rect(-91, 0, 136, 1.7, steel)
  rect(-91, 7, 136, 2.2, steel)
  for (let i = -90; i < 41; i += 9)
    path(
      [
        [i, 8],
        [i + 4, 0],
        [i + 9, 8],
      ],
      steel,
      1,
    )
  path(
    [
      [-79, 0],
      [4, -23],
      [40, 0],
    ],
    steel,
    1,
  )
  path(
    [
      [1, 0],
      [4, -23],
      [8, 0],
    ],
    steel,
    1.9,
  )
  path(
    [
      [-33, 0],
      [4, -22],
      [-10, 0],
    ],
    steel,
    0.85,
  )
  rect(-11, 3, 11, 13, steel)
  rect(-10, 4, 7, 6, '#ffb14c')
  rect(28, 6, 15, 12, steel)
  path(
    [
      [-67, 8],
      [-66, 52],
      [-64, 8],
    ],
    steel,
    0.75,
  )
  rect(-68, 51, 4, 6, steel)
  glow(4, -23, 15, '#ff4800')
  dot(4, -23, 2.3, '#ff3700')
  dot(4, -23, 1.15, '#ffffdc')
  c.restore()
  city(730, 1.75, '#562d46', '#422139', '#ffad4b')
  city(825, 2.35, '#38253e', '#2b1d34', '#ff8a42')
  for (let i = 0; i < 3; i++) {
    c.strokeStyle = '#281934'
    c.lineWidth = 1.4
    c.beginPath()
    c.moveTo(width * 0.15, 670 + i * 13)
    c.quadraticCurveTo(width * 0.6, 840 + i * 30, width, 705 + i * 3)
    c.stroke()
  }
}
