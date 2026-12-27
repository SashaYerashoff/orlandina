import * as T from 'three'
import { asset, halo, TAU, softSpot, turned } from './craft.js'
import { color, standard, patch, sweep } from './shape.js'
import { sculpture } from './sculpture.js'
import { brass, glint, honey, walnut, trailing, herb, bouquet } from './props.js'
import { baltic } from './baltic.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, PI } = Math
const blackTea = 0x5d3021,
  antique = 0x9e5e22

function wicker() {
  const d = sculpture(),
    rnd = randomSeed(183226)
  const base = 0xab5e26
  const count = 36,
    rows = 12
  const r = (t) => 0.402 + 0.168 * t + 0.052 * sin(PI * t)
  const point = (a, t, offset = 0) => {
    const x = r(t) + offset
    return [sin(a) * x, t * 0.764 + 0.061, cos(a) * x]
  }
  for (let i = 0; i < count; i++) {
    const a = (TAU * i) / count
    const points = Array.from({ length: rows + 1 }, (_, j) => point(a, j / rows, 0.014 * sin(PI * (i + j))))
    d.line(points, 0.018, base, 14, 6)
  }
  for (let j = 0; j < rows; j++) {
    const t = (j + 0.5) / rows
    const hue = color([0xe39c42, 0xca7724, 0xe29b55, 0xd99051][Math.floor(rnd() * 4)])
    // With an even number of stakes the ends meet in the same phase.
    d.coat(
      patch(
        count * 4,
        7,
        (u, v) => {
          const a = u * TAU
          const x = cos(a * count * 0.5 + j * PI)
          const h = t + 0.044 * cos(TAU * v)
          const p = point(a, h, 0.0245 * sin(TAU * v) + 0.023 * x)
          const c = hue.clone().multiplyScalar(0.737 + 0.157 * x + 0.096 * sin(a * 22) + 0.081 * sin(v * PI))
          return [...p, c]
        },
        false,
        true,
      ),
    )
  }
  for (const y of [0, 1])
    for (const s of [-1, 1]) {
      const edge = Array.from({ length: count * 5 }, (_, i) => {
        const a = (i / (count * 5)) * TAU
        return point(a, y + 0.022 * s * sin(26 * a), 0.018 * s * cos(26 * a))
      })
      d.coat(sweep(edge, 0.026, 168, 6, true), s === 1 ? 0xecaf59 : 0xa36227)
    }
  const corner = Array.from({ length: 12 }, (_, i) => {
    const a = (PI * i) / 11
    return [0.558 * cos(a), 0.799 + 0.26 * sin(a), 0.052]
  })
  d.line(corner, 0.029, 0xb86528, 19)
  return d.combine()
}

export function treasures(b) {
  const x = 4.268,
    z = -4.254
  const cane = asset('reed basket', wicker)
  const wax = asset('wicker', () =>
    standard(0xffffff, { vertexColors: true, side: T.DoubleSide, roughness: 0.742 }),
  )
  b.put(cane, 0xffffff, x, 0, z, 1, 1, 1, -0.324, wax)
  b.put('pot', 0x783719, x, 0.415, z, 1.091, 0.742, 1.091)
  for (let j = 0; j < 4; j++) {
    const a = (TAU * j) / 4,
      c = [0x56384d, 0xaf3945, 0xdf8435, 0x1e6d65][j]
    b.ball(
      c,
      x + 0.263 * sin(a),
      0.812,
      z + 0.241 * cos(a),
      0.482,
      0.366,
      0.468,
      [0, 0.517 + j, 0.447],
      baltic('damask'),
    )
  }
  for (const i of [-1, 1]) {
    const skew = i * 0.17
    b.post(honey, [x - 0.09, 0.706, z - 0.108], [x - 0.195 + skew, 1.102, z + 0.032], 0.026)
    b.ball(blackTea, x - 0.195 + skew, 1.103, z + 0.032, 0.068)
  }
  softSpot(b.node, 2.14, 2.151, x, 0.009, z, 0.917)
  const chest = (x, y, z, angle, dye, scale = 1) => {
    const a = b.at(x, y, z, angle, scale)
    a.box(dye, 0, 0.314, 0, 1.381, 0.577, 0.927, 0, baltic('cowhide'))
    a.box(blackTea, 0, 0.467, 0, 1.388, 0.062, 0.936)
    a.box(dye, 0, 0.571, 0, 1.397, 0.163, 0.941, 0, baltic('cowhide'))
    a.bar(brass, 0, 0.375, 0.481, 0.21, 0.201, 0.039, 0, 'foil')
    a.put('pole', blackTea, 0, 0.383, 0.509, 0.073, 0.031, 0.073, [PI / 2, 0, 0], 'bronze')
    for (const s of [-1, 1]) {
      a.bar(blackTea, 0.391 * s, 0.342, 0.011, 0.078, 0.658, 0.947, 0, baltic('cowhide'))
      a.box(brass, 0.391 * s, 0.408, 0.497, 0.104, 0.104, 0.047, 0, 'foil')
      for (const q of [-1, 1]) {
        a.box(antique, 0.628 * s, 0.335 + 0.235 * q, 0.442, 0.167, 0.162, 0.094, 0, 'bronze', 'cushion')
        a.put('berry', glint, 0.632 * s, 0.335 + 0.235 * q, 0.499, 0.035, 0.035, 0.021, 0, 'foil')
      }
    }
    softSpot(b.node, 2.911 * scale, 2.119 * scale, x, y + 0.017, z, 0.776)
  }
  chest(5.318, 0, -4.711, 0.492, 0x994b2b, 0.781)
  chest(-4.334, 0, -4.471, 0.165, 0x8c4a31, 1.242)
  chest(-2.817, 0, -4.489, -0.319, 0x28646a, 0.75)
  chest(-2.71, 0.501, -4.531, 0.141, 0x992d21, 0.577)
}

export function lamp(b) {
  const x = -9.725,
    z = -1.443
  const a = b.at(x, 0, z)
  const shaft = asset('lamp stand', () =>
    turned(
      [
        [0, 0],
        [0.384, 0],
        [0.391, 0.074],
        [0.379, 0.124],
        [0.244, 0.162],
        [0.128, 0.237],
        [0.147, 0.266],
        [0.116, 0.335],
        [0.071, 0.377],
        [0.052, 1.697],
        [0.085, 1.702],
        [0.072, 2.118],
        [0.051, 2.14],
        [0.046, 3.349],
        [0.081, 3.415],
        [0.07, 3.451],
        [0.047, 3.541],
        [0.043, 3.579],
      ],
      21,
    ),
  )
  a.put(shaft, antique, 0, 0, 0, 1, 1, 1, 0, 'bronze')
  const wire = asset('lamp stand arch', () =>
    sweep(
      [
        [0, 3.571, 0],
        [0.057, 3.795, -0.04],
        [0.295, 4.039, -0.069],
        [0.69, 4.231, -0.08],
        [1.028, 4.266, 0.034],
        [1.143, 4.132, 0.184],
      ],
      0.042,
      32,
      12,
    ),
  )
  a.put(wire, brass, 0, 0, 0, 1, 1, 1, 0, 'bronze')
  const top = a.at(1.143, 4.129, 0.176).tilt(0.041, 0.44)
  for (const [w, y, h, c] of [
    [0.193, -0.036, 0.214, antique],
    [0.117, 0.067, 0.039, brass],
    [0.201, -0.072, 0.075, brass],
    [0.254, -0.144, 0.048, glint],
  ]) {
    top.put('coin', c, 0, y, 0, w, h, w, 0, 'foil')
  }
  top.ball(glint, 0, 0.088, 0, 0.142, 0.113, 0.121, 0, 'bronze')
  const shell = asset('lamp shade', () =>
    turned(
      [
        [0.477, -0.598],
        [0.484, -0.558],
        [0.454, -0.522],
        [0.411, -0.399],
        [0.333, -0.29],
        [0.21, -0.203],
        [0.117, -0.131],
        [0.061, -0.121],
      ],
      36,
    ),
  )
  top.put(shell, brass, 0, 0, 0, 1, 1, 1, 0, 'bronze')
  top.put('ring', glint, 0, -0.565, 0, 1.01, 1.01, 0.92, [PI / 2, 0, 0], 'foil')
  top.put('ring', 0xfcca71, 0, -0.424, 0, 0.914, 0.914, 0.532, [PI / 2, 0, 0], 'foil')
  top.put('coin', 0xffce65, 0, -0.546, 0, 0.923, 0.028, 0.923, 0, 'bulb', false)
  top.ball(0xffedb5, 0, -0.489, 0, 0.271, 0.324, 0.271, 0, 'text')
  halo(b.node, x + 1.336, 3.505, z + 0.246, 0xffa451, 2.349, 0.449)
  softSpot(b.node, 1.632, 1.542, x, 0.008, z, 0.655)
}

export function windowBox(b) {
  const x = -10.729
  for (const s of [-1, 1]) b.bar(blackTea, x, 2.451, -1.318 + 1.978 * s, 0.854, 0.32, 0.201)
  b.bar(blackTea, x, 2.606, -1.318, 0.862, 0.196, 5.104)
  b.bar(0xa34b2b, x + 0.414, 2.748, -1.318, 0.099, 0.302, 5.104)
  const tea = [0xfa4061, 0xdc1846, 0xff8292, 0xef3249, 0xf2c3ad]
  for (let j = 0; j < 6; j++) {
    const z = -3.471 + j * 0.839
    herb(b, x, 2.857, z, 1.036, 12, 448 + j)
    bouquet(b, x + 0.046, 2.986 + 0.146 * cos(j * 6.864), z, 1.079, tea, 326 + j)
    b.bar(0x692e1b, x + 0.472, 2.762, z, 0.024, 0.314, 0.048)
    b.put('berry', brass, x + 0.499, 2.778, z, 0.069, 0.069, 0.069, 0, 'bronze')
  }
  const a = b.at(-7.176, 4.953, -6.119)
  a.put('pot', 0x19384a, 0, 0.166, 0, 0.464, 0.416, 0.464, 0, 'glaze')
  a.put('coin', brass, 0, 0.32, 0, 0.512, 0.061, 0.512, 0, 'foil')
  herb(a, 0, 0.335, 0, 1.017, 21, 44117)
  trailing(a, -0.087, 0.444, 0.087, 0.771, 1.442)
}
