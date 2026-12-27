import { asset, turned } from './craft.js'
import { baltic } from './baltic.js'
import { shoji } from './shoji.js'
import { roof } from './irimoya.js'
import { lawn } from './garden.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, PI } = Math
export const vermilion = 0xc9371b,
  darkRed = 0x8c1f1f,
  gilt = 0xffb846,
  iron = 0x2a2330,
  bark = 0x4f2621,
  pine = 0x305345,
  paper = 0xffd08a,
  tile = 0x34304a
export { maple, fallen, scarlet } from './momiji.js'

import { mossStone, toro, lantern } from './lanterns.js'
export { mossStone, toro, lantern }
export function cluster(b, x, y, z, s = 1, seed = 421, detail = true) {
  mossStone(b, x, y, z, s * 3.09, s * 0.83, s * 1.927, seed, 0xc3b7ab, detail)
  const rng = randomSeed(seed)
  for (let i = 0; i < 5; i++) {
    const h = s * (0.37 + rng() * 0.93)
    const u = x + sin(i * 4.44) * s
    const v = z + cos(i * 4.44) * s * 0.632
    mossStone(b, u, y + 0.21 * s, v, s * 0.841, h, s * 1.382, i * 2.7, 0xdedacc, detail)
    if (detail) lawn(b, u, y + h * 0.32 + 0.042, v, 1.02 * s, i, 0x748224)
  }
}
export { bamboo } from './bamboo.js'

export { torii } from './torii.js'

export { roof as eave } from './irimoya.js'
export function pagoda(builder, x, y, z, size = 1, yaw = 0, floors = 2, high = false) {
  const base = builder.at(x, y, z, yaw, size)
  const stone = baltic('basalt'),
    timber = baltic('screen'),
    red = baltic('lacquer')
  base.bar(0x877677, 0, 0.112, 0, 6.229, 0.432, 4.914, 0, stone)
  base.bar(0xb4a090, 0, 0.316, 0, 6.353, 0.114, 5.067, 0, stone)
  let next = 0.371,
    k = 1
  for (let j = 0; j < floors; j++) {
    const b = base.at(0, next, 0, 0, k)
    b.bar(iron, 0, 0.151, 0, 5.961, 0.312, 4.866, 0, timber)
    b.bar(gilt, 0, 0.318, 0, 5.868, 0.051, 4.694, 0, 'foil')
    b.bar(darkRed, 0, 0.468, 0, 4.83, 0.278, 3.988, 0, timber)
    for (const s of [-1, 1]) {
      shoji(b.at(s * 2.293, 0.569, 0, PI * s * 0.5), 3.439, 2.073, 4, 5, high)
      shoji(b.at(0, 0.569, s * 1.72, s === 1 ? 0 : PI), 4.576, 2.073, 5, 5, high)
      for (const v of [-1, 1]) {
        const a = b.at(s * 2.451, 0, v * 1.912)
        a.put('pole', vermilion, 0, 1.523, 0, 0.239, 2.682, 0.239, 0, red)
        a.put('pole', gilt, 0, 0.532, 0, 0.281, 0.123, 0.281, 0, 'foil')
        a.bar(darkRed, 0, 2.438, 0, 0.516, 0.193, 0.509, 0, red)
        a.bar(gilt, 0, 2.553, 0, 0.491, 0.074, 0.497, 0, 'foil')
        a.bar(vermilion, 0, 2.686, 0, 0.812, 0.189, 0.713, 0, red)
        if (high || (v === 1 && j === 0)) {
          a.put('pole', iron, 0.248 * s, 2.441, v * 0.176, 0.046, 0.701, 0.047)
          lantern(a, 0.248 * s, 1.813, 0.176 * v, 0.769)
        }
      }
      if (j > 0) {
        for (let i = -2; i <= 2; i++) b.bar(vermilion, i * 1.297, 0.667, s * 2.29, 0.116, 0.71, 0.106, 0, red)
        b.bar(vermilion, 0, 0.947, s * 2.29, 5.329, 0.087, 0.112, 0, red)
        b.bar(vermilion, 0, 0.651, s * 2.29, 5.307, 0.073, 0.08, 0, red)
        b.bar(iron, 0, 1.017, s * 2.29, 5.363, 0.062, 0.141, 0, red)
      }
    }
    b.bar(iron, 0, 2.659, 0, 5.028, 0.137, 3.929, 0, timber)
    b.bar(vermilion, 0, 2.841, 0, 6.037, 0.292, 4.663, 0, red)
    roof(b, 0, 3.137, 0, 7.261, 1.577, 5.971, high)
    if (j + 1 < floors) {
      next += k * 3.426
      k *= 0.824
    }
  }
  const finial = base.at(0, next + 4.57 * k, 0, 0, k)
  const top = asset('pagoda/spire', () => {
    const p = [
      [0.001, -0.234],
      [0.358, -0.234],
      [0.336, -0.115],
      [0.197, -0.051],
      [0.208, 0.191],
      [0.131, 0.218],
    ]
    for (let i = 0; i < 7; i++) {
      const r = 0.386 - i * 0.034,
        v = i * 0.167 + 0.257
      p.push([r, v], [r, v + 0.048], [0.113, v + 0.091], [0.096, v + 0.137])
    }
    p.push([0.078, 1.41], [0.162, 1.576], [0.073, 1.671], [0.017, 1.894], [0, 1.943])
    return turned(p, 13)
  })
  finial.put(top, gilt, 0, 0, 0, 1, 1, 1, 0, 'foil')
}
