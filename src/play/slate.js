import { clamp } from '../cat/kinematics.js'

export const barrel = [
  [-0.506, -0.043, 0.722],
  [-0.366, -0.041, 0.891],
  [-0.244, -0.034, 1.046],
  [-0.158, -0.029, 0.654],
  [-0.132, -0.029, 0.713],
  [-0.114, -0.006, 0.991],
  [-0.069, 0.014, 1.063],
  [0, 0.021, 1.19],
  [0.069, 0.014, 0.991],
  [0.114, -0.006, 0.858],
  [0.132, -0.029, 0.647],
  [0.158, -0.029, 0.623],
  [0.244, -0.034, 0.977],
  [0.366, -0.041, 0.844],
  [0.506, -0.043, 0.723],
]
export const overlap = [
  [-0.538, -0.039, 0.411],
  [-0.537, 0.002, 0.973],
  [-0.519, 0.008, 1.271],
  [-0.489, 0.006, 0.996],
  [0.397, -0.003, 0.929],
  [0.497, -0.005, 0.517],
]

const { sin, cos, abs, min, max, round } = Math
const plots = new WeakMap()
function at(p, x, start = 0) {
  let i = start
  while (i < p.length - 2 && p[i + 1][0] < x) i++
  const a = p[i],
    b = p[i + 1]
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
}

export function courses(f) {
  if (plots.has(f)) return plots.get(f)
  const across = round(f.w / 0.512),
    deep = round(f.d / 0.439)
  const width = f.w / across,
    interval = f.d / deep
  // A cross-section of the very same tiles used by the renderer, in the
  // roof's tangent frame. The upper course overlaps the one below it.
  const sample = (x, z) => {
    const u = x / width + (across - 1) * 0.5
    const v = z / interval + (deep - 1) * 0.5
    const dx = abs(u - round(u)),
      dz = v - round(v)
    let top = at(overlap, dz, 2)
    if (dz > 0.462) top = max(top, at(overlap, dz - 1))
    return top + at(barrel, dx, 7)
  }
  const grid = { across, deep, width, interval, sample }
  plots.set(f, grid)
  return grid
}

// Collect the lower envelope of each paw in its rest frame. This small
// point cloud lets a paw bridge a rib without jumping between contact
// points, even when its centre is already over the adjacent trough.
export function soles(geometry, legs) {
  const pos = geometry.attributes.position
  const result = [[], [], [], []]
  for (let j = 0; j < pos.count; j++) {
    const y = pos.getY(j)
    if (y > 0.053) continue
    const x = pos.getX(j),
      z = pos.getZ(j)
    const i = (z > 0 ? 2 : 0) + (x < 0 ? 1 : 0)
    const toe = legs[i].joints[3].bindPoint
    result[i].push(x - toe.x, y - toe.y, z - toe.z)
  }
  return result.map((p) => new Float32Array(p))
}

export function ridges(p, root, sample = courses(p.floor).sample) {
  const f = p.floor
  const x = p.x - f.x,
    z = p.z - f.z
  const m = root.matrix.elements
  const scale = root.scale.x
  return (low, tx, tz, footYaw, roll) => {
    const c = cos(footYaw),
      s = sin(footYaw)
    const k = sin(roll),
      l = cos(roll)
    const x0 = x + tx * m[0] + tz * m[8],
      z0 = z + tx * m[2] + tz * m[10]
    const x1 = m[0] * c - m[8] * s,
      x2 = m[0] * s + m[8] * c
    const z1 = m[2] * c - m[10] * s,
      z2 = m[2] * s + m[10] * c
    let y = -1
    for (let i = 0; i < low.length; i += 3) {
      const a = low[i],
        b = low[i + 1],
        d = low[i + 2]
      const u = a * l - b * k
      const dz = sample(x0 + x1 * u + x2 * d, z0 + z1 * u + z2 * d)
      y = max(y, dz / scale - (b * l + a * k))
    }
    return clamp(y - 0.09092, -0.081, 0.061)
  }
}

export function sliding(p, dt, emit) {
  if (!p.floor || p.floor.kind !== 'tile' || !p.floor.tags.includes('slide')) {
    p.skid = 0
    return
  }
  const speed = -p.vz
  const active = speed > 3.1 && !p.paw && !p.spin && !p.burst && !p.stagger
  const amount = active ? min(1, (speed - 3.1) / 3.96) : 0
  p.skid += (amount - p.skid) * (1 - Math.exp(-dt * 21))
  if (p.skid > 0.468 && p.t - (p.lastSlide ?? -10) > 0.532) {
    emit('skid', p.floor)
    p.lastSlide = p.t
  }
}
