import * as THREE from 'three'

// The flyover sits beyond the shops. Continue past the switching cameras
// so the same wet road covers both the reverse and the four-auto wide.
export function wetRoadGeometry() {
  return new THREE.PlaneGeometry(160, 80).rotateX(-Math.PI / 2).translate(0, 0, -18)
}

// Start at the kerb and continue beneath the camera, including the reverse shot.
// The texture stays on the original two triangles, even at the tallest aspect ratio.
export function roadGeometry() {
  const kerb = -0.73,
    depth = 12
  return new THREE.PlaneGeometry(48, depth)
    .rotateX(-Math.PI / 2)
    .translate(0, 0.007, kerb + depth / 2)
}

// One baked pavement map, reused along the street, including broken shop reflections.
export function asphalt(lightweight) {
  const canvas = document.createElement('canvas')
  const scale = lightweight ? 0.5 : 1
  canvas.width = 1024 * scale
  canvas.height = 512 * scale
  const g = canvas.getContext('2d')
  g.scale(scale, scale)
  let seed = 46
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const grad = g.createLinearGradient(0, 0, 0, 512)
  grad.addColorStop(0, '#40283c77')
  grad.addColorStop(0.094, '#ae666710')
  grad.addColorStop(0.56, '#1a1729b5')
  grad.addColorStop(1, '#130e23fa')
  g.fillStyle = grad
  g.fillRect(0, 0, 1024, 512)
  for (let j = 0; j < 40; j++) {
    g.fillStyle = j % 2 ? '#34273833' : '#ecc59325'
    g.beginPath()
    g.ellipse(rand() * 1024, rand() * 480, 12 + rand() * 62, 1 + rand() * 4, -0.13, 0, Math.PI * 2)
    g.fill()
  }
  for (let j = 0; j < 23000 * scale; j++) {
    g.fillStyle = j % 2 ? '#fcdabc23' : '#1a0c2045'
    g.fillRect(rand() * 1024, rand() * 512, (rand() * 3) / scale, 1 / scale)
  }
  for (const [x, color] of [
    [147, '#ff9764'],
    [398, '#ffa744'],
    [699, '#ff8644'],
    [906, '#ffeb99'],
  ]) {
    for (let i = 0; i < 490; i++) {
      const y = rand() ** 2
      g.globalAlpha = 0.04 + 0.22 * (1 - y)
      g.fillStyle = color
      g.fillRect(x + (rand() - 0.5) * (45 + y * 100), y * 116, rand() * 27, rand() * 1.8)
    }
  }
  const map = new THREE.CanvasTexture(canvas)
  map.wrapS = THREE.RepeatWrapping
  map.repeat.x = 4
  map.anisotropy = lightweight ? 1 : 4
  map.colorSpace = THREE.SRGBColorSpace
  return new THREE.Mesh(
    roadGeometry(),
    new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
    }),
  )
}
