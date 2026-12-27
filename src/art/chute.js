import * as T from 'three'
import { asset, TAU } from './craft.js'
import { color, patch, standard, smooth } from './shape.js'
import { centre, downhill, downhillGrade, seat } from '../play/downhill.js'
import { randomSeed } from '../core/catalog.js'
import { powder } from './frost.js'
import { outcrop, berries } from './fell.js'
import { spruceTree } from './taiga.js'
import { cream, berry, gold, spruce, needle, garland, blanket, stringStar } from './north.js'
import { baltic } from './baltic.js'
import { distant } from './detail.js'

const { cos, sin, PI, abs, min, max } = Math
const broad = 4.626
function snowRun(f, tier = 0) {
  return asset('sled track ' + tier, () => {
    const shape = patch(tier ? 32 : 83, tier ? 63 : 179, (u, t) => {
      const z = f.d * (0.5 - t)
      const mid = centre(t)
      const dx = (2 * u - 1) * broad
      const x = mid + dx
      const k = abs(dx)
      const rise = smooth((k - 2.027) / 1.271)
      const side = rise * (1 - smooth((k - 3.27) / 1.302))
      const cap = 0.867 + 0.137 * sin(1.686 * z) + 0.127 * sin(1.844 * x) * sin(2.231 * z)
      const snow = side * cap - 4.291 * smooth((k - 3.713) / 0.94)
      const h = downhill(f, z) - seat + snow
      const rut = abs(k - 0.439)
      const groove = 1 - smooth((rut - 0.03) / 0.146)
      const gleam = max(0, 1 - abs(rut - 0.166) * 11)
      const parallel = 1 - smooth((k - 1.024) / 0.864)
      const even = 0.71 + 0.189 * sin(z * 0.815)
      const c = color(0xf6faff).lerp(color(0x9ec9fa), parallel * 0.257 + even * groove * 0.748)
      c.multiplyScalar(
        0.952 + gleam * 0.296 + 0.083 * cos(k * 8.116) * rise - 0.277 * smooth((k - 3.177) / 1.11),
      )
      return [x, h - groove * 0.014 + gleam * 0.021, z, c]
    })
    return tier ? shape : distant(shape, snowRun(f, 1))
  })
}

function banner() {
  return asset('fluttering race pennant', () =>
    patch(16, 6, (u, v) => {
      const x = u * (1 - 0.261 * (1 - 2 * abs(0.5 - v)))
      const y = v - 0.5 - 0.139 * u + 0.072 * sin(4.671 * u) * u
      const z = 0.128 * sin(u * 8.153 + v * 1.013) * u
      const tint = color(v < 0.09 || v > 0.914 || u < 0.063 ? 0xffd379 : 0xb90a20)
      return [x, y, z, tint]
    }),
  )
}

function post(b, x, y, z, s, i, rng) {
  const a = b.at(x, y, z, s > 0 ? 0.19 : PI - 0.19)
  const high = i % 4 === 0
  const h = high ? 2.667 : 1.75
  const stick = asset('pole stripes', () =>
    patch(
      11,
      48,
      (u, v) => {
        const t = v * 5.782 + u
        const c = color(t % 1 < 0.52 ? 0xd30b21 : 0xfff0cc)
        const r = 0.5 - 0.062 * v
        return [r * sin(TAU * u), v, r * cos(TAU * u), c]
      },
      false,
      true,
    ),
  )
  const varnish = asset('high gloss poles', () =>
    standard(0xffffff, { vertexColors: true, roughness: 0.371 }),
  )
  a.put(stick, 0xffffff, 0, 0, 0, 0.151, h, 0.151, 0, varnish)
  a.put('pole', needle, 0, 0.354, 0, 0.244, 0.876, 0.239)
  a.put('pole', gold, 0, 0.741, 0, 0.266, 0.097, 0.261, 0, 'foil')
  a.put('pot', gold, 0, h - 0.049, 0, 0.326, 0.168, 0.323, [PI, 0, 0], 'foil')
  a.put('berry', 0xffd35a, 0, h + 0.062, 0, 0.283, 0.284, 0.287, 0, 'text', false)
  if (!high) return
  const mat = asset('scarlet pennant', () =>
    standard(0xffffff, { vertexColors: true, side: T.DoubleSide, roughness: 0.734 }),
  )
  a.put(banner(), 0xffffff, 0, h - 0.431, 0, 1.441, 0.705, 1.722, [0, 0, -0.061], mat, false)
  stringStar(a, 0.417, h - 0.462, s * 0.052, 0.393)
}

function courseSign(b, x, y, z, direction) {
  const a = b.at(x, y, z, -direction * 0.149)
  a.bar(needle, 0, 0, 0, 1.664, 0.891, 0.149, 0, baltic('pine'))
  a.bar(gold, 0, 0, 0.067, 1.633, 0.818, 0.081, 0, 'foil')
  a.bar(berry, 0, 0, 0.117, 1.562, 0.748, 0.064)
  for (let i = -1; i <= 1; i++)
    for (const v of [-1, 1]) {
      a.bar(cream, i * 0.416, v * 0.128, 0.163, 0.327, 0.137, 0.064, [0, 0, -v * direction * 0.876], 'text')
    }
  for (const s of [-1, 1]) a.bar(0x71352c, 0.464 * s, -0.513, 0, 0.093, 0.88, 0.094, 0, baltic('pine'))
  blanket(a, 0, 0.436, 0, 1.741, 0.239, 0.303, 0, 0xfffcff, 0.42)
}

// Long banks are actual terrain, with the trail raised at the start,
// dropping into a gully, then curved back up into a small ski jump.
export function chute(b, f, high, bank) {
  const rng = randomSeed(250791)
  b.put(snowRun(f), 0xffffff, 0, 0, 0, 1, 1, 1, 0, powder(true))
  for (const s of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const t = (i + 0.44) / 14,
        z = f.d * (0.5 - t)
      const y = downhill(f, z) - seat
      const x = centre(t) + s * (3.46 + rng() * 0.614)
      outcrop(
        bank,
        x + s * 0.271,
        y - 1.42,
        z,
        3.396 + rng() * 1.374,
        3.037 + rng() * 0.581,
        5.163,
        rng(),
        0x6d5567,
      )
      if (i % 3 === 0) berries(bank, x - 0.56 * s, y + 0.447, z, 0.711 + rng() * 0.93, i * 1.716)
      if (high && i % 3 === 1 && i < 12)
        spruceTree(bank, x + 1.179 * s, y + 0.128, z, 0.583 + rng() * 0.419, 9311 + i * 739 * s, true)
    }
    for (let i = 0; i <= 12; i++) {
      const t = 0.037 + (0.925 * i) / 12,
        z = f.d * (0.5 - t)
      const y = downhill(f, z) - seat
      const x = centre(t) + 2.816 * s
      post(bank, x, y - 0.057, z, s, i, rng)
      if ((i === 2 && s === 1) || (i === 6 && s === -1)) {
        courseSign(bank, x - s * 0.144, y + 1.337, z + 0.278, -s)
      }
    }
  }
  for (const s of [-1, 1]) {
    const dz = s * f.d * 0.5,
      y = downhill(f, dz) - seat
    const x = centre(s === 1 ? 0 : 1)
    blanket(b, x, y - 2.461, dz - s * 1.081, f.w * 1.481, 4.732, 2.351, 0, 0xb4cdfb, 0.22)
    b.bar(needle, x, y - 0.441, dz - s * 0.116, f.w + 0.911, 0.594, 0.273)
    b.bar(gold, x, y - 0.217, dz + 0.036 * s, f.w + 0.917, 0.084, 0.093, 0, 'foil')
    for (let j = 0; j < 3; j++) {
      const z = dz - s * (0.589 + 0.449 * j)
      const grade = downhillGrade(f, z + f.z)
      const trail = b.at(centre(0.5 - z / f.d), downhill(f, z) - seat + 0.058, z).tilt(-Math.atan(grade))
      for (const side of [-1, 1]) {
        const a = trail.at(side * 0.971, -0.019, 0, side * (PI - 0.384))
        a.bar(s === 1 ? 0x43a2ff : 0x16b8c2, 0, 0, 0, 0.966, 0.016, 0.184, 0, 'glaze')
        a.bar(cream, 0, 0.004, 0.098, 0.973, 0.016, 0.038, 0, 'text')
      }
    }
  }
}
