import { clamp, saturate, TAU } from '../cat/kinematics.js'
const { abs, atan2, cos, sin, hypot, min, max, floor } = Math

// Use the very same triangular fans for the visible fabric, the leap,
// and the last submillimetre of paw contact. Work in a pair of neighbouring
// rib directions, so a query costs one atan2 and two cross products.
export const panels = 72,
  hoops = 24
const step = TAU / panels
const rays = Array.from({ length: panels + 1 }, (_, i) => {
  const a = i * step
  const fold = cos(a * 12)
  const r = 0.738 * (1 + 0.047 * fold)
  const h = Array.from({ length: hoops + 1 }, (_, j) => {
    const v = j / hoops
    return 0.559 + 0.751 * (1 - v ** 3) ** 0.566 + 0.064 * fold * v * v
  })
  return { x: r * cos(a), z: r * sin(a), h }
})

export function paper(u, v) {
  const ray = rays[Math.round(u * panels)]
  return [v * ray.x, ray.h[Math.round(v * hoops)], v * ray.z]
}

export function silk(x, z) {
  const a = atan2(z, x)
  const i = min(panels - 1, floor((a < 0 ? a + TAU : a) / step))
  const l = rays[i],
    r = rays[i + 1]
  const inv = hoops / (l.x * r.z - l.z * r.x)
  const u = max(0, (x * r.z - z * r.x) * inv)
  const v = max(0, (z * l.x - x * l.z) * inv)
  const d = u + v
  if (d > hoops + 0.000001) return -Infinity
  const j = min(hoops - 1, floor(d))
  const high = d - j,
    low = 1 - high
  const b = j ? min(low, v / j) : 0
  const c = (v - j * b) / (j + 1)
  return (low - b) * l.h[j] + b * r.h[j] + (high - c) * l.h[j + 1] + c * r.h[j + 1]
}

export function cloth(e) {
  const s = sin(e.turn) / (e.open * 1.04),
    c = cos(e.turn) / (e.open * 1.04)
  const y = e.squash * 1.04
  return (x, z) => {
    const dx = x - e.x,
      dz = z - e.z
    return e.y + y * silk(dx * c - dz * s, dx * s + dz * c)
  }
}

export function limbs(j) {
  return { x: j % 2 ? -0.18 : 0.18, z: j < 2 ? -0.528 : 0.582 }
}
export function approachCanopy(p, e) {
  const surface = cloth(e)
  const s = sin(p.yaw) * 0.605,
    c = cos(p.yaw) * 0.605
  let top = -Infinity
  for (let j = 0; j < 4; j++) {
    const { x, z } = limbs(j)
    for (const [a, b] of [
      [0, -0.071],
      [0.063, 0],
      [-0.063, 0],
      [0.054, -0.171],
      [-0.054, -0.171],
    ]) {
      top = max(top, surface(p.x + c * (x + a) + s * (z + b), p.z - s * (x + a) + c * (z + b)))
    }
  }
  // Bring the belly down a little so a paw on a steep rib can reach
  // without straightening the elbow to its limit.
  return top - 0.029
}
