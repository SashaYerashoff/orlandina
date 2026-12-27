import * as T from 'three'
import { asset, Craft, TAU, turned } from './craft.js'
import { color, group, mesh, patch, standard, sweep, table, vec } from './shape.js'
import { distant } from './detail.js'
import { spruceTree } from './taiga.js'
import { beam, crystalWindow, foliage } from './pinewood.js'
import { baltic } from './baltic.js'
import { powder } from './frost.js'
import { randomSeed } from '../core/catalog.js'

export const cream = 0xffefcd,
  berry = 0xb91831,
  lacquer = 0xdc2021,
  spruce = 0x106559,
  needle = 0x093841,
  gold = 0xffb64d,
  steel = 0x372943,
  oak = 0x914033,
  log = 0x924b2b,
  sky = 0x93b0f2,
  snow = 0xf0f6ff,
  light = 0xffc745
const { cos, sin, PI } = Math
function powShape(value, power) {
  return Math.sign(value) * Math.abs(value) ** power
}
function pile(roundness, tier = 0) {
  return asset('fluffy-' + roundness + '/' + tier, () => {
    const g = patch(
      [25, 15, 11][tier],
      [14, 9, 7][tier],
      (u, v) => {
        const a = TAU * u,
          t = (v - 0.5) * PI
        const x = powShape(cos(a), roundness) * powShape(cos(t), roundness)
        const z = powShape(sin(a), roundness) * powShape(cos(t), roundness)
        const ripple = sin(x * 4.113 + z * 2.489) * 0.064 + 0.026 * cos(x * 8.15 + z * 6.831)
        const y = powShape(sin(t), 0.782) + ripple
        return [
          x * 0.5 + 0.016 * cos(y * 3 - z * 2.26),
          y * 0.5,
          z * 0.5 + 0.021 * cos(x * 6.3 + y * 2.7),
          color(0xffffff).lerp(color(0x6984e3), 0.467 * (1 - y)),
        ]
      },
      true,
      true,
    )
    return tier ? g : distant(g, pile(roundness, 1), pile(roundness, 2))
  })
}
export function blanket(builder, x, y, z, w, h, d, angle = 0, base = 0xeaf0ff, roundness = 0.46) {
  const shape = pile(roundness)
  const material = powder(true)
  builder.put(shape, base, x, y, z, w, h, d, angle, material)
}
export function snowdrift(b, x, y, z, s = 1, seed = 271) {
  const rng = randomSeed(seed)
  for (let j = 0; j < 4; j++) {
    const a = (TAU * j) / 4
    b.put(
      'berry',
      snow,
      x + s * 0.314 * sin(a),
      y + s * 0.043,
      z + s * 0.181 * cos(a),
      s * (rng() + 0.514),
      s * (0.225 + rng() * 0.502),
      s * (0.613 + rng() * 0.711),
      a,
      'snow',
    )
  }
}
export { birch } from './fell.js'
export { spruceTree }
export function garland(b, from, to, drop, count, mode = 'lights') {
  const mid = (t) => [
    T.MathUtils.lerp(from[0], to[0], t),
    T.MathUtils.lerp(from[1], to[1], t) - drop * 4 * t * (1 - t),
    T.MathUtils.lerp(from[2], to[2], t),
  ]
  const colors = [0xffbf42, 0xd1ffe7, 0xff3535, 0xffd251, 0x71ffd6]
  for (let j = 0; j < count; j++) {
    const p = mid(j / count),
      q = mid((j + 1) / count)
    b.post(needle, p, q, mode === 'fir' ? 0.143 : 0.029)
    const [x, y, z] = mid((j + 0.5) / count)
    if (mode === 'fir') {
      b.put('berry', spruce, x, y, z, 0.292, 0.244, 0.234)
      b.put('berry', j % 3 === 0 ? berry : gold, x, y - 0.061, z + 0.117, 0.144, 0.146, 0.119, 0, 'foil')
    } else {
      b.put('pole', steel, x, y - 0.054, z, 0.052, 0.109, 0.054)
      b.put('berry', colors[j % 5], x, y - 0.132, z, 0.142, 0.169, 0.146, 0, 'text', false)
    }
  }
}
export function ornament(b, x, y, z, size = 1, angle = 0) {
  const a = b.at(x, y, z, angle, size)
  for (let j = 0; j < 12; j++) {
    const t = (j / 12) * TAU
    a.put('berry', j % 2 ? spruce : 0x0e4635, 0.378 * cos(t), 0.373 * sin(t), 0, 0.232, 0.311, 0.221, [
      0,
      0,
      t,
    ])
    if (j % 2 === 0)
      a.put(
        'berry',
        j % 4 === 0 ? lacquer : gold,
        0.387 * cos(t),
        0.364 * sin(t),
        0.101,
        0.092,
        0.096,
        0.096,
        0,
        'foil',
      )
  }
  for (const s of [-1, 1]) {
    a.put('pot', berry, s * 0.139, -0.349, 0.133, 0.237, 0.269, 0.23, [0, 0, -s * 1.64], 'velvet')
    a.box(lacquer, s * 0.112, -0.49, 0.129, 0.117, 0.343, 0.066, [0, 0, s * 0.419], 'velvet')
  }
  a.put('berry', lacquer, 0, -0.361, 0.187, 0.178, 0.134, 0.112, 0, 'glaze')
}
export function parcel(builder, x, y, z, size = 1, shade = berry, ribbon = gold, angle = 0) {
  const b = builder.at(x, y, z, angle, size)
  b.box(shade, 0, 0.319, 0, 0.741, 0.618, 0.713, 0, 'velvet')
  b.box(shade, 0, 0.609, 0, 0.781, 0.146, 0.757, 0, 'glaze')
  b.box(ribbon, 0, 0.337, 0, 0.132, 0.687, 0.779, 0, 'foil')
  b.box(ribbon, 0, 0.343, 0, 0.798, 0.681, 0.138, 0, 'foil')
  for (const d of [-1, 1]) {
    b.put('hoop', ribbon, d * 0.124, 0.752, 0, 0.337, 0.178, 0.641, [0.142, 0, 0.383 * d], 'foil')
  }
  b.put('berry', ribbon, 0, 0.728, 0, 0.138, 0.136, 0.146, 0, 'foil')
}
export function windowBox(b, x, y, z, s = 1, angle = 0) {
  crystalWindow(b, x, y, z, s * 0.833, angle, true)
}
export function cottage(builder, x, y, z, s = 1, yaw = 0, index = 0, detail = false) {
  const b = builder.at(x, y, z, yaw, s)
  const colorA = [0x903735, 0x583549, 0x236364, 0xa54a29][index % 4]
  const c = colorA ?? berry
  b.bar(0x554251, 0, -0.462, 0.061, 5.934, 1.721, 4.811, 0, 'stone')
  b.bar(c, 0, 1.56, 0, 5.712, 3.019, 4.543)
  for (let j = 0; j < 11; j++) {
    beam(b, 0, 0.207 + j * 0.264, 2.238, 6.136 + 0.041 * cos(2.117 * j), 0.309, j % 2 ? c : log)
  }
  for (const v of [-1, 1]) {
    const a = b.at(v * 2.93, 0, 0, (v * PI) / 2)
    for (let j = 0; j < 11; j++) beam(a, 0, 0.204 + j * 0.264, 0, 5.129, 0.317, j % 2 ? c : log)
    windowBox(a, 0, 1.64, 0.173, 1.277)
    windowBox(b, v * 1.788, 1.714, 2.362, 0.947)
  }
  for (let j = 0; j < 10; j++) {
    b.bar(c, 0, 3.074 + j * 0.171, 0, 5.966 - 0.537 * j, 0.188, 4.57)
  }
  for (const v of [-1, 1]) {
    const a = [0, 0, -v * 0.519]
    b.box(steel, v * 1.741, 3.797, 0, 4.069, 0.319, 5.49, a)
    const drift = b.at(v * 1.844, 4.026, 0).tilt(0, -v * 0.519)
    blanket(drift, 0, 0, 0, 4.338, 0.63, 5.848, 0, snow, 0.166)
    drift.bar(0xa6522b, 0, -0.183, 2.759, 4.29, 0.226, 0.221, 0, baltic('pine'))
    for (let j = 0; j < (detail ? 13 : 7); j++) {
      const z = (j / (detail ? 12 : 6) - 0.5) * 5.311
      b.put('berry', snow, v * 3.539, 3.016, z, 0.469, 0.443, 0.874, 0, 'snow')
      if (j % 2 === 0) b.put('sprig', 0xccf5ff, v * 3.485, 2.636, z, 0.116, 0.764, 0.111, [PI, 0, 0], 'glaze')
    }
    if (detail) {
      garland(b, [v * 3.41, 2.84, 2.759], [0, 4.813, 2.759], 0.414, 12)
    }
  }
  blanket(b, 0, 5.011, 0.023, 0.671, 0.682, 5.874, 0, snow, 0.363)
  b.bar(0x52343d, 0, 1.107, 2.377, 1.265, 2.151, 0.229)
  for (let j = -2; j <= 2; j++)
    b.bar(
      j % 2 ? 0xa82d21 : 0xb74427,
      j * 0.211,
      1.091,
      2.516,
      1.987,
      0.209,
      0.162,
      [0, 0, PI / 2],
      baltic('pine'),
    )
  for (let i = 0; i < 2; i++)
    b.bar(0x5c2018, 0, 0.471 + 1.462 * i, 2.592, 1.056, 0.136, 0.083, 0, baltic('pine'))
  b.put('berry', gold, -0.337, 0.965, 2.618, 0.139, 0.149, 0.143, 0, 'foil')
  b.bar(0xf1ad52, 0, 2.221, 2.456, 1.499, 0.127, 0.352)
  b.bar(steel, -1.69, 4.729, -0.741, 0.689, 2.03, 0.754, 0, 'stone')
  b.box(0x854454, -1.69, 5.644, -0.746, 0.814, 0.317, 0.89, 0, 'stone')
  b.box(snow, -1.69, 5.831, -0.734, 0.831, 0.221, 0.913, 0, 'snow', 'cushion')
  foliage(b, 0, 1.55, 2.665, 0.794)
  windowBox(b, 0, 3.666, 2.311, 0.821)
  snowdrift(b, -1.59, 0.189, 2.509, 1.438, 42 + index)
  snowdrift(b, 1.841, 0.18, 2.377, 1.286, 11)
}

export function stringStar(builder, x, y, z, s = 1, shade = 0xffda73) {
  const b = builder.at(x, y, z, 0, s)
  const star = asset('baumstern', () =>
    patch(
      10,
      4,
      (u, v) => {
        const a = TAU * u
        const radius = (Math.round(u * 10) % 2 ? 0.233 : 0.556) * sin(PI * v)
        return [radius * sin(a), radius * cos(a), 0.089 * cos(v * PI)]
      },
      false,
      true,
    ),
  )
  const mat = asset(
    'star-glow',
    () => new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide, toneMapped: false }),
  )
  b.put(star, shade, 0, 0, 0, 1, 1, 1, 0, mat)
}

export function christmasTree(builder, x, y, z, s = 1, seed = 4, indoors = false) {
  const b = builder.at(x, y, z, 0, s)
  spruceTree(b, 0, 0, 0, 1, seed, true, indoors)
  const rng = randomSeed(seed)
  for (let layer = 0; layer < 5; layer++) {
    const h = 1.177 + layer * 0.731
    const r = 1.422 - 0.223 * layer
    const lights = indoors
      ? [0xffab2a, 0xffef99, 0xffe6a1, 0xff5255, 0xffea89]
      : [0xffbc41, 0xff6435, 0xffe6a1, 0x68fff4, 0xffea89]
    for (let j = 0; j < 13; j++) {
      const a = (j * TAU) / 13 + layer * 0.763
      const x = sin(a) * r,
        z = cos(a) * r,
        y = h + 0.123 * sin(a * 4)
      b.put('berry', lights[j % 5], x, y, z, 0.13, 0.149, 0.124, 0, 'text', false)
      if (j % 2 === 0) {
        const q = indoors ? 1.371 : 1
        b.ball(j % 3 === 0 ? berry : gold, x, y - 0.214, z, 0.216 * q, 0.239 * q, 0.226 * q, 0, 'glaze')
        if (indoors) b.put('pole', gold, x, y - 0.047, z, 0.113, 0.109, 0.114, 0, 'foil')
      }
    }
  }
  stringStar(b, 0, 5.831, 0, 0.993)
  for (let j = 0; j < 5; j++) {
    const a = (TAU * j) / 7 - 1.719
    parcel(
      b,
      1.141 * sin(a),
      0.028,
      1.256 * cos(a),
      0.517 + 0.539 * rng(),
      j % 2 ? berry : spruce,
      j % 2 ? gold : cream,
      j * 3.81,
    )
  }
}
