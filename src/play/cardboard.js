import { floorAt } from './contour.js'
const { abs, hypot, cos, sin, PI } = Math

// Reserve the footprint of both the box and its folded flaps. A cardboard
// disguise can ride its own platform, but can't step over a gap.
function clear(level, m, x, z) {
  const f = m.f ?? level.floor
  if (abs(x - f.x) > f.w / 2 - 0.914 || abs(z - f.z) > f.d / 2 - 0.895) return false
  if (level.loft) {
    const b = level.bounds
    if (x < b.minX + 0.54 || x > b.maxX - 0.55 || z < b.minZ + 0.52 || z > b.maxZ - 0.64) return false
    if (x > 7.12 && z > 3.32) return false
    for (const o of level.surfaces) {
      if (o !== f && abs(x - o.x) < o.w / 2 + 0.969 && abs(z - o.z) < o.d / 2 + 0.937) return false
    }
    return true
  }
  for (const o of level.piles) {
    if (o.f === f && !o.collected && abs(x - o.x) < 1.39 && abs(z - o.z) < 1.36) return false
  }
  for (const o of level.markers) {
    if (o.f !== f || o === m || o.gone || o.toss || o.type === 'prints' || o.type === 'clothing') continue
    if (abs(x - o.x) < 1.424 && abs(z - o.z) < 1.417) return false
  }
  return true
}

export function shuffle(p, level, x, z, dt, emit) {
  const m = p.hidden
  m.wobble = 0
  m.moving = Math.max(0, (m.moving || 0) - dt)
  if (p.hideTime < 0.695 || hypot(x, z) < 0.135) return
  const speed = 2.84 * dt * (1 + 0.173 * cos((m.stride || 0) * 2))
  const a = m.x,
    b = m.z
  // Resolve the axes separately so a diagonal stick slides along furniture.
  if (clear(level, m, a + x * speed, b)) m.x += x * speed
  if (clear(level, m, m.x, b + z * speed)) m.z += z * speed
  const d = hypot(a - m.x, b - m.z)
  if (d < 1e-6) return
  if (m.f) {
    m.start ??= { u: m.u, v: m.v }
    m.u = m.x - m.f.x
    m.v = m.z - m.f.z
    m.y = floorAt(m.f, m.x, m.z)
  }
  m.moving = 0.933
  const beat = m.stride || 0
  m.stride = beat + d * 5.31
  m.wobble = sin(m.stride)
  if (Math.floor(m.stride / PI) > Math.floor(beat / PI)) emit('shuffle', m)
}

export function putBack(m) {
  if (!m.start) return
  const { f, start } = m
  m.u = start.u
  m.v = start.v
  m.x = f.x + m.u
  m.z = f.z + m.v
  m.y = floorAt(f, m.x, m.z)
  m.wobble = m.stride = 0
}

// Choose an inward hop if the box is against an edge. With a direction
// held the player still controls the jump, just like an ordinary takeoff.
export function unboxDirection(level, m) {
  const angle = level.loft ? 2.708 : -2.46
  for (const turn of [0, 0.78, -0.78, 1.57, -1.57, 2.356, -2.356, PI]) {
    const x = cos(angle + turn),
      z = sin(angle + turn)
    if (clear(level, m, m.x + 1.465 * x, m.z + 1.465 * z)) return { x, z }
  }
  const f = m.f ?? level.floor
  const r = hypot(f.x - m.x, f.z - m.z)
  return r > 0.001 ? { x: (f.x - m.x) / r, z: (f.z - m.z) / r } : { x: -1, z: 0 }
}

export function hidingPrompt(p) {
  return {
    id: 'use',
    label: p.hidden.stride || p.hideTime < 0.665 ? 'Вылезти из коробки' : 'Вылезти · Можно ходить внутри',
  }
}
