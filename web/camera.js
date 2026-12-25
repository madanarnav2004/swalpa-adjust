import * as THREE from 'three'

// Frame the street in the space between the dialogue and the player's thumb.
export function cameraRig(detailed = false) {
  const eye = new THREE.PerspectiveCamera(45, 1, 0.1, detailed ? 120 : 65)
  const point = new THREE.Vector3()
  let width, height, top, bottom, pan
  function resize(w, h, above, below, landscape = false) {
    width = w
    height = h
    top = above
    bottom = below
    pan = landscape ? w * 0.2 : 0
  }
  function shoot({ x = 0, y = 1.442, z = 0, span = 5.24, rise = 3.2, offset = 0 } = {}, sway = 0) {
    const room = Math.max(height * 0.36, height - top - bottom)
    const scale = Math.min(width / span, room / rise, height * 0.161)
    const distance = detailed ? Math.max(14, span * 2.85) : 9
    const centre = (height + top - bottom) * 0.5 + offset * height
    eye.fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / (2 * scale * distance)))
    eye.aspect = width / height
    eye.setViewOffset(width, height, pan, height / 2 - centre, width, height)
    eye.position.set(
      x + 0.046 * Math.sin(sway),
      (detailed ? 1.59 : 2.14) + 0.021 * Math.sin(sway * 1.87),
      z + distance,
    )
    point.set(x, y + 0.011 * Math.sin(sway * 1.1), z)
    eye.lookAt(point)
  }
  return { eye, resize, shoot }
}
