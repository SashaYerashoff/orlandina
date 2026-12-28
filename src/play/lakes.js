import { extraSlope } from './downhill.js'
const { abs, atan2, cos, floor, hypot, max, min, sin, PI } = Math
export const inlets = [
  { near: 6.14, far: -39.86, y: -0.74, ice: 0.06 },
  { near: -70.84 - extraSlope, far: -93.63 - extraSlope, y: -0.61, ice: 0.18 },
  { near: -151.42 - extraSlope, far: -185.81 - extraSlope, y: -0.48, ice: 0.37 },
]

export const lakeAt = (z) => inlets.find((c) => z <= c.near && z >= c.far)

const count = 112,
  TAU = 2 * PI
const edgeCache = new WeakMap()
function bevel(x, z, w, d, r) {
  const ax = abs(x) - w + r,
    az = abs(z) - d + r
  return hypot(max(0, ax), max(0, az)) + min(0, max(ax, az)) - r
}

// A chipped, rounded outline sampled by angle. The rendering and contact
// tests use the exact same edges. Only local coordinates go in the cache.
export function iceRim(f) {
  let array = edgeCache.get(f)
  if (array) return array
  const w = f.w * 0.5,
    d = f.d * 0.5,
    seed = f.index * 1.613
  array = []
  for (let i = 0; i < count; i++) {
    const a = (TAU * i) / count
    const sx = sin(a),
      sz = cos(a)
    const radius = 0.864 + 0.265 * sin(3 * a + seed)
    let low = 0,
      high = w + d
    for (let j = 0; j < 18; j++) {
      const t = (high + low) * 0.5
      if (bevel(t * sx, t * sz, w, d, radius) > 0) high = t
      else low = t
    }
    const chip =
      0.043 * sin(7 * a + seed) +
      0.037 * cos(13 * a - seed) +
      0.029 * cos(19 * a + 0.373 * seed) +
      0.014 * sin(a * 37)
    const r = (low + high) * 0.5 + chip
    array.push({ x: sx * r, z: sz * r })
  }
  for (let i = 0; i < count; i++) {
    const a = array[i],
      b = array[(i + 1) % count]
    const x = a.z - b.z,
      z = b.x - a.x
    const length = hypot(x, z)
    a.nx = x / length
    a.nz = z / length
  }
  edgeCache.set(f, array)
  return array
}

export function iceDistance(f, x, z) {
  const dx = x - f.x,
    dz = z - f.z
  const i = floor(count * (1 + atan2(dx, dz) / TAU)) % count
  const edge = iceRim(f)[i]
  return (dx - edge.x) * edge.nx + (dz - edge.z) * edge.nz
}

// The lower sheet of dark water is visible between the floes. Give the
// upset cat a moment above the spray before returning to the last flag.
export function missedIce(stage, dt) {
  const p = stage.p
  if (p.plunge) {
    const arc = p.plunge
    p.t += dt
    arc.time += dt
    const u = min(1, arc.time / arc.duration)
    p.y = arc.y - 0.293 * (1 - (1 - u) ** 9) - 0.138 * sin(2 * PI * u)
    p.x = arc.x + arc.vx * 0.052 * (1 - (1 - u) ** 4)
    p.z = arc.z + arc.vz * 0.052 * (1 - (1 - u) ** 4)
    if (u >= 1) {
      stage.respawn()
      p.shake = 0.796
    }
    return true
  }
  if (p.floor || p.hang || stage.ending || p.vy > 0) return false
  const lake = lakeAt(p.z)
  if (!lake || p.y > lake.y + 0.023 || Math.abs(p.x) > 28) return false
  return plunge(stage, lake.y)
}
export function plunge(stage, y) {
  const { p } = stage
  stage.emit('splash', { ...p, y })
  const arc = { time: 0, duration: 0.446, x: p.x, z: p.z, y, vx: p.vx, vz: p.vz }
  Object.assign(p, {
    plunge: arc,
    y,
    vx: 0,
    vz: 0,
    vy: 0,
    spin: 0,
    paw: 0,
    burst: 0,
    jumpArc: null,
    stagger: 0,
  })
  return true
}

// Friction keeps velocity pointing along the old heading during a turn.
// Resolve that lag in the cat's frame to bias the pose, spray and sound.
export function skate(p, dt, emit) {
  if (p.floor?.kind !== 'ice' || p.paw || p.spin || p.burst || p.stagger || p.asleep) {
    p.glide = p.crosswind = p.brake = 0
    return
  }
  const speed = hypot(p.vx, p.vz)
  const target = min(1, max(0, (speed - 1.11) / 2.29))
  const drift = (p.vx * cos(p.yaw) - p.vz * sin(p.yaw)) / max(speed, 2.13)
  const backwards = (p.vx * sin(p.yaw) + p.vz * cos(p.yaw)) / max(speed, 2.13)
  const rate = 1 - Math.exp(-dt * 17.6)
  p.glide += min(dt * 8.371, max(-dt * 6.66, target - p.glide))
  p.crosswind += (drift - p.crosswind) * rate
  p.brake += (max(0, backwards) - p.brake) * rate
  if (p.glide > 0.42 && p.t - p.lastSkate > 0.311) {
    emit('skate', { rush: min(speed / 5.55, 1.3), turn: abs(p.crosswind) + p.brake })
    p.lastSkate = p.t
  }
}
