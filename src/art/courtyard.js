import { distant } from './detail.js'
import { baltic } from './baltic.js'
import { mossStone } from './lanterns.js'
import { furrows } from './gravel.js'
import { fallen } from './momiji.js'
import { lawn } from './garden.js'
import { TAU, asset } from './craft.js'
import { randomSeed } from '../core/catalog.js'
import { patch } from './shape.js'

const { PI, abs, sin, cos, pow, ceil } = Math

function fieldstone(tier = 0) {
  return asset('fieldstone' + tier, () => {
    const g = patch(
      [13, 9, 7][tier],
      [6, 4, 3][tier],
      (u, v) => {
        const a = TAU * u,
          t = (v - 0.5) * PI
        const square = (t) => Math.sign(t) * pow(abs(t), 0.419)
        const x = square(cos(t) * sin(a)),
          y = square(sin(t)),
          z = square(cos(t) * cos(a))
        const weather = 0.028 * cos(x * 8.435 + z * 2.39) + 0.016 * sin(z * 9.336 + y * 5.122)
        return [0.509 * x + 0.017 * y, (0.492 + weather) * y, 0.51 * z + 0.027 * x + 0.016 * cos(y * 6.37)]
      },
      false,
      true,
    )
    return tier ? g : distant(g, fieldstone(1), fieldstone(2), true)
  })
}
const shades = [0xad9d98, 0xb7afac, 0x887373, 0x978888, 0xb3907c, 0x8a8187]
export function embankment(b, w, h, d, rng, detail = true) {
  const stone = baltic('basalt')
  b.bar(0x443741, 0, -h * 0.5 - 0.093, 0, w - 0.322, h, d - 0.331, 0, stone)
  const stacks = ceil(h / 0.437)
  const rise = h / stacks
  const geometry = fieldstone()
  for (let side = 0; side < 4; side++) {
    const length = side % 2 ? d : w
    const width = side % 2 ? w : d
    const wall = b.at(0, 0, 0, (side * PI) / 2).at(0, 0, width * 0.5)
    for (let row = 0; row < stacks; row++) {
      const y = -(row + 0.5) * rise - 0.121
      let at = -length * 0.5 + (row % 2 ? 0.054 : 0.097)
      const end = length * 0.5 - 0.078
      while (at < end) {
        let span = 0.772 + 0.648 * rng()
        if (end - at - span < 0.482) span = end - at
        const x = at + span / 2,
          z = -0.112 + 0.076 * row + 0.042 * (rng() - 0.5)
        const c = shades[Math.floor(rng() * shades.length)]
        wall.put(
          geometry,
          c,
          x,
          y,
          z,
          span * 1.013,
          rise * 1.116,
          0.481 + 0.098 * rng(),
          0.119 * (rng() - 0.5),
          stone,
          detail && row === 0,
        )
        if (row === 0 && rng() < 0.614) {
          mossStone(wall, x + 0.057, y + 0.093, z + 0.093, span * 0.827, 0.258, 0.567, 0.26, c, false)
        }
        at += span
      }
    }
    const n = ceil(length * 0.884)
    for (let i = 0; i < n; i++) {
      const x = ((i - (n - 1) * 0.5) * length) / n
      const c = i % 2 ? 0xa8988a : 0xb8a995
      wall.box(c, x, -0.113, 0.016, length / n - 0.014, 0.282, 0.289, 0.013 * sin(i * 1.039), stone)
      wall.bar(0x6a5551, x, -0.035, -0.128, length / n - 0.002, 0.079, 0.063, 0, stone)
      if (rng() < 0.642) {
        mossStone(wall, x - 0.116, -0.106, 0.198, 0.689, 0.208, 0.283, -0.044, 0xb5b98a, false)
        if (detail) lawn(wall, x + 0.141, -0.071, 0.271, 0.674, 3 * i + side, 0x92a640)
      }
    }
  }
}

export function island(b, f, detail) {
  const { w, d, index, y } = f
  const rng = randomSeed(index + 3791)
  const secret = index >= 100
  furrows(b, f)
  embankment(b, w, Math.max(0.49, y + 0.287), d, rng, detail)
  const granite = baltic('basalt')
  for (let j = 0; j < (secret ? 14 : 44); j++) {
    const u = (rng() - 0.5) * w
    const r = (rng() - 0.5) * d
    if (abs(u) < 1.76 && rng() < 0.897) continue
    fallen(b, u, 0.012, r, 0.118 + rng() * 0.273, rng() * TAU, j)
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < (detail ? 11 : 6); j++) {
      const z = (rng() - 0.5) * (d - 0.763)
      const x = s * (w / 2 - 0.186)
      const r = 0.038 + 0.094 * rng()
      b.put('berry', shades[j % 6], x, -0.013, z, r, r * 0.726, r * 1.11, TAU * rng(), granite, false)
    }
    if (y < 1.6) {
      for (let j = 0; j < 4; j++) {
        const z = (j - 1.534) * d * 0.249
        const x = s * (w / 2 + 0.116)
        const reach = 0.874 + rng() * 0.816
        mossStone(
          b,
          x,
          -y - 0.391,
          z,
          reach,
          1.128 + 0.341 * rng(),
          1.673 + 0.614 * rng(),
          rng() * 0.52,
          0xc0ad9a,
          detail,
        )
      }
    }
  }
  // The central gardens have room for a comb and a rake lying across
  // two wet slabs. Always keep the path into a secret branch unobstructed.
  if (!secret && y > 0.31) {
    const s = index === 14 ? -1 : 1
    const lean = b.at(s * (w / 2 + 0.257), -0.044, d * 0.286, 0.131 * s)
    const cane = baltic('screen')
    lean.put('pole', 0xdd9d5a, 0, 0.136, 0.152, 0.069, 2.218, 0.069, [PI * 0.5 + 0.054, 0, 0], cane)
    lean.put('pole', 0x604632, 0, 0.083, 1.191, 0.086, 0.242, 0.085, [PI * 0.5 + 0.041, 0, 0])
    lean.bar(0xbc6c31, 0, 0.19, -0.973, 0.698, 0.143, 0.098, 0, cane)
    for (let j = -4; j <= 4; j++) lean.bar(0xab6430, j * 0.079, 0.093, -0.989, 0.037, 0.164, 0.049, 0, cane)
    lean.bar(0xaf6b31, 0, 0.224, -0.774, 0.053, 0.063, 0.425, 0, cane)
    for (const k of [-1, 1]) {
      lean.post(0xba7b45, [0.247 * k, 0.193, -0.98], [0, 0.168, -0.597], 0.038, cane)
      mossStone(lean, 0, -0.157, k * 0.783, 0.776, 0.386, 0.847, -0.19, 0xbba18d)
    }
  }
}
