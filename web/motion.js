export const ease = (t, start = 0, end = 1) => {
  const u = Math.min(1, Math.max(0, (t - start) / (end - start)))
  return u * u * (3 - 2 * u)
}
export const mix = (a, b, t) => a + (b - a) * t
export const arc = (t) => Math.sin(Math.PI * t)
export const beat = (t) => Math.sin(2 * Math.PI * t)

export function drive(car, distance) {
  car.base.position.x = -0.885 + distance
  car.base.rotation.y = mix(car.heading, -0.031, ease(distance, 0, 2.72))
  car.driver.pose({ seat: 1, reach: 1, turn: -0.73 + 0.73 * ease(distance, 0, 1.2) })
  car.meter.rotation.y = -car.base.rotation.y
  car.shell.rotation.z = 0.041 * Math.sin(distance * 2) * Math.exp(-distance)
  car.garland.rotation.z = -0.29 * Math.sin(distance * 0.84)
}

export function ride(person, t, x, y, z, [seatX, seatY, seatZ]) {
  const hop = ease(t, 0.02, 0.48)
  const offset = person.hip.parent?.position.y ?? 0
  person.hip.scale.setScalar(1 - 0.109 * hop)
  person.hip.position.set(
    mix(x, seatX, hop),
    mix(y, seatY - offset, hop) + 0.744 * arc(hop),
    mix(z, seatZ, hop) + 1.35 * arc(hop),
  )
  person.hip.rotation.y = mix(-1.021, 0.886, ease(t, 0.1, 0.38))
  person.pose({ seat: ease(t, 0.24, 0.48), lift: 0.64 * arc(hop), turn: -0.191 * hop, open: 0.48 })
}
