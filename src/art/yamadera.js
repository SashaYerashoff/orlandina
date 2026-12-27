import { asset, TAU } from './craft.js'
import { baltic } from './baltic.js'
import { maple, pagoda, mossStone, toro } from './grove.js'
import { foliage } from './canopy.js'
import { distant } from './detail.js'
import { color, standard, patch } from './shape.js'
import { sculpture } from './sculpture.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, PI } = Math
const plaster = [0x9d8e86, 0xb6aea7, 0xa49790, 0xa19286]

// Small hillside halls face the water. Landings below the shoji continue
// as a flight of irregular stone steps cradled between huge natural rocks.
export function hillsideHall(root, x, y, z, yaw, scale, index, storeys) {
  const b = root.at(x, y, z, yaw, scale)
  const rng = randomSeed(917 * index + 32)
  const granite = baltic('basalt')
  const bank = y / scale
  b.bar(0x76676a, 0, -bank * 0.5 - 0.617, 0, 6.011, bank + 1.273, 4.876, 0, granite)
  const n = Math.max(6, Math.ceil((bank + 0.812) / 0.239))
  const rise = (bank + 1.147) / n
  const run = 4.015 / n
  for (let j = 0; j < n; j++) {
    const u = j / (n - 1)
    const w = 2.381 + 0.36 * u
    const h = bank + 0.527 - rise * j + 0.314
    const depth = 2.369 + j * run
    b.bar(0x514246, 0, -bank - 0.294 + h * 0.5, depth, w - 0.111, h, run + 0.063, 0, granite)
    b.bar(
      plaster[j % 4],
      0,
      0.573 - rise * j,
      depth,
      w + 0.137,
      0.133,
      run + 0.026,
      0.013 * sin(23 * j),
      granite,
    )
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const size = 1.673 - 0.216 * i
      const h = 0.892 + 0.754 * rng()
      const u = (i + rng()) / 5
      const dx = s * (1.412 + size * 0.433 + 0.086 * rng())
      const dy = 0.389 - (0.646 + bank) * u
      const dz = 2.081 + u * 4.38
      mossStone(b, dx, dy - 0.071, dz, size + 0.461, h, 1.724, s * i + 0.219, 0xd4c4ae, false)
      if (i === 2) toro(b, dx, dy + 0.31 * h, dz, 0.718, s * 0.51, false)
      else if (i < 3)
        shrub(b, dx, dy + 0.396 * h, dz, 0.952 - rng() * 0.319, 91 + i * 73 + s, index % 3 !== 0)
    }
    mossStone(b, 3.291 * s, -0.142, 0.747, 1.933, 1.961, 4.966, s * 0.38, 0xc0ad9c, false)
  }
  pagoda(b, 0, 0, 0, 1, 0, storeys, false)
}

// Red undergrowth, pale plumes of susuki and weathered stepping stones
// break up the repeating patches of saturated green beside the pond.
function plumes(lite = false) {
  return asset('silvergrass/' + lite, () => {
    const d = sculpture(),
      rng = randomSeed(117)
    for (let i = 0; i < 24; i++) {
      const plume = i < 6
      const a = i * 2.39996 + 0.641 * rng()
      const len = (0.716 + 0.428 * rng()) * (plume ? 1.267 : 0.723)
      const spread = 0.071 + rng() * 0.183
      const sx = sin(a),
        sz = cos(a)
      const reach = 0.177 + 0.418 * rng()
      const width = 0.023 + rng() * 0.047
      const base = color(i % 3 === 0 ? 0xc8631d : 0x9a8b2f)
      const top = color(i % 2 ? 0xffd66a : 0xf8a32b)
      d.coat(
        patch(1, lite ? 2 : 6, (u, v) => {
          const w = (u - 0.5) * (plume ? 0.021 : width * (1 - v ** 2.677))
          const t = spread + v * v * reach
          const h = len * v - 0.112 + (plume ? 0 : 0.191 * sin(v * PI) - 0.285 * v ** 4)
          return [
            sx * t + sz * w,
            h,
            sz * t - sx * w,
            base
              .clone()
              .lerp(top, v ** 2)
              .multiplyScalar(0.418 + 0.641 * v),
          ]
        }),
      )
      if (!plume) continue
      d.coat(
        patch(lite ? 1 : 3, lite ? 2 : 5, (u, v) => {
          const r = 0.079 * sin(PI * v) ** 0.68 + 0.021
          const t = spread + reach + v * 0.193
          const h = len - 0.161 + 0.372 * v - 0.123 * v * v
          const a = u * TAU * (lite ? 0.5 : 1) + 0.783
          const w = cos(a) * r
          const g = t + sin(a) * r
          return [sx * g + sz * w, h, sz * g - sx * w, color(0xffcc88).lerp(color(0xfff9cd), v)]
        }),
      )
    }
    const g = d.combine()
    return lite ? g : distant(g, plumes(true), plumes(true), true)
  })
}
function shrub(b, x, y, z, size, a, autumn = true) {
  const co = autumn ? 0xffad74 : 0x8bc881
  const c = autumn ? 0xff7b5d : 0xb8de84
  const id = autumn ? 2 : 3
  foliage(
    b,
    id,
    x,
    y + 0.237 * size,
    z,
    size * 1.471,
    size * 1.746,
    size * 1.532,
    [0.281, a, -0.271],
    false,
    co,
  )
  foliage(
    b,
    id,
    x + 0.427 * size,
    y + 0.076 * size,
    z - 0.384 * size,
    size * 1.427,
    size * 1.38,
    size,
    [0.428, -a, 0.466],
    false,
    c,
  )
}

export function verge(b, x, s, h, index, open, high) {
  const rng = randomSeed(79 * index + s)
  const a = b.at(x, 0, 0)
  const stones = [0xb7af9c, 0x948978, 0xd5bb9e, 0xaaa99c]
  for (let i = 0; i < 5; i++) {
    const w = 1.537 + rng() * 1.941
    const depth = 2.861 + 1.632 * rng()
    const head = i % 2 === 0 ? 0.369 + rng() * 1.592 : 0.46 + rng() * 0.316
    const dx = s * (0.832 - 0.51 * rng())
    const z = (i - 2) * 2.209 + 0.213 * rng()
    const height = h * 0.631 + 0.168
    const bias = head * 0.684
    mossStone(
      a,
      dx,
      height - 0.577,
      z,
      w,
      1.783 + bias + 0.51 * h,
      depth,
      rng() * 0.571,
      stones[i % 4],
      false,
    )
    if (open && i > 1 && i < 4) continue
    if (i % 2 !== 0) {
      const r = 0.821 + 0.622 * rng()
      const dz = z + 0.577
      const u = dx - s * (w * 0.328 + 0.323)
      const y = height * 0.451
      mossStone(a, u, y - 0.156, dz, 1.316 * r, y * 2.37 + 0.177, 1.561 * r, rng(), 0xbeb9a8, false)
      if (high || i === 1) {
        const mat = asset('silvergrass', () =>
          standard(0xffffff, { vertexColors: true, side: 2, roughness: 0.731 }),
        )
        a.put(plumes(), 0xffe6cf, u, y * 1.43, dz, r, r, r, z, mat, false)
      }
    } else if (high || i === 2) {
      const size = 1.361 + 0.755 * rng()
      const col = (s < 0 ? i : index + i) % 4 === 0
      shrub(a, dx - s * w * 0.222, height + 0.251 + bias * 0.39, z, size, z, col)
    }
  }
}

export function crags(b, x, s, z, h, index, temple, high) {
  const rng = randomSeed((index + 71) * 273 + s * 193)
  const u = x + s * (temple ? 12.46 : 8.03)
  const alt = (0.48 + 0.38 * sin(z * 0.079 + s * 1.63)) * 6.377
  const peak = 1.821 + alt + rng() * 3.177 + h
  mossStone(b, u, -0.693, -0.073, 17.42, peak * 1.146, 19.812, s * 0.136, 0x998e7c, false)
  if (!high) return
  for (let j = 0; j < 3; j++) {
    const y = peak + 1.721 * rng()
    const span = 5.916 + rng() * 7.676
    const v = (j - 1) * 4.235
    const offset = -0.641 - 1.153 * rng()
    const pos = u + s * (j % 2 ? 5.253 : 2.33 * rng())
    mossStone(b, pos, offset, v, span, 2 * y, 9.41, s * (j - 0.541), j % 2 ? 0x858780 : 0xa7a695, false)
    if (!temple && j === 0 && index % 3 !== 0)
      maple(b, pos, y + offset - 0.241, v, 1.66 + 0.76 * rng(), 919 + index * 3 + s, false)
  }
}
