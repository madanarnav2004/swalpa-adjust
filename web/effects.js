import * as THREE from 'three'
import { place } from './models/library.js'

export function weather(scene, low) {
  const positions = new THREE.BufferAttribute(new Float32Array(6 * (low ? 160 : 460)), 3)
  positions.setUsage(THREE.DynamicDrawUsage)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', positions)
  const drops = place(
    scene,
    new THREE.LineSegments(
      geometry,
      new THREE.LineBasicMaterial({
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
        color: 0xc5deff,
      }),
    ),
  )
  drops.frustumCulled = false
  const confetti = place(
    scene,
    new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.052, 0.117),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
      low ? 42 : 104,
    ),
  )
  confetti.frustumCulled = false
  const particle = new THREE.Object3D()
  const colors = ['#ffb117', '#f74a42', '#ffe3bb', '#35c8aa', '#e9446f'].map((c) => new THREE.Color(c))
  for (let i = 0; i < confetti.count; i++) confetti.setColorAt(i, colors[i % colors.length])
  return {
    drops,
    confetti,
    rain(time) {
      if (!drops.visible) return
      for (let i = 0; i < positions.count / 2; i++) {
        const u = (time * (1.1 + (i % 5) * 0.1) + i * 0.718) % 1
        const y = 6.4 - u * 6.4
        const x = (((i * 0.3779) % 1) - 0.5) * 17 + u * 0.69
        const z = ((i * 1.451) % 1) * 8 - 3
        positions.setXYZ(2 * i, x, y, z)
        positions.setXYZ(2 * i + 1, x + 0.024, y + 0.194 + (i % 4) * 0.024, z)
      }
      positions.needsUpdate = true
    },
    burst(t) {
      confetti.visible = true
      for (let i = 0; i < confetti.count; i++) {
        const a = i * 2.399
        const r = (0.55 + (i % 11) * 0.084) * (1 - (1 - t) ** 4)
        particle.position.set(
          1.23 + r * Math.cos(a),
          1.66 + r * Math.sin(a) + 2.44 * t - 3.18 * t * t,
          -0.18 + 0.55 * Math.cos(i * 0.52),
        )
        particle.rotation.set(i + t * 7.58, a * t * 0.097, a + t * 4)
        particle.updateMatrix()
        confetti.setMatrixAt(i, particle.matrix)
      }
      confetti.instanceMatrix.needsUpdate = true
    },
  }
}
