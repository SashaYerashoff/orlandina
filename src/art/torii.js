import * as T from 'three'
import { asset, TAU, turned } from './craft.js'
import { baltic } from './baltic.js'
import { patch, sweep, color, standard } from './shape.js'
import { sculpture } from './sculpture.js'
import { distant } from './detail.js'
import { lantern } from './lanterns.js'

const { PI, sin, cos, abs } = Math
const black = 0x291e34,
  red = 0xc42c16,
  wine = 0x781b19,
  honey = 0xc16632,
  gold = 0xf5bd4a,
  cream = 0xffe6bd
const rope = [0xc9812e, 0xffd185, 0xcd9450]

function lintel(small = false) {
  return asset('gate/curve/' + small, () => {
    const d = sculpture()
    const stages = [
      [-0.317, 0.291, 0x76271c],
      [-0.275, 0.316, 0xc93213],
      [-0.073, 0.316, 0xe33419],
      [-0.041, 0.349, 0xdb4b18],
      [0.002, 0.417, 0x471a1b],
      [0.007, 0.426, 0xf5bd4a],
      [0.043, 0.426, 0xeda343],
      [0.059, 0.407, 0x18162b],
      [0.148, 0.408, 0x331931],
      [0.189, 0.407, 0x382234],
      [0.233, 0.373, 0x1d1b32],
      [0.304, 0.019, 0x453440],
    ]
    const shape = stages.concat(
      stages
        .slice()
        .reverse()
        .map(([h, z, tint]) => [h, -z, tint]),
      [stages[0]],
    )
    const span = (h) => 4.127 + 0.18 * h + 0.101 * Math.sin(PI * (h + 0.171))
    const rise = (x) => 0.324 * x ** 4 + 0.073 * x * x + 0.063 * x ** 10
    d.coat(
      patch(small ? 14 : 32, shape.length - 1, (u, v) => {
        const [h, z, tint] = shape[Math.round(v * (shape.length - 1))]
        const x = 2 * u - 1
        return [
          span(h) * x,
          h + rise(x),
          z,
          color(tint).multiplyScalar(0.709 + x * x * 0.237 + 0.107 * cos(0.3 + u * 5.63)),
        ]
      }),
    )
    for (const s of [-1, 1]) {
      d.coat(
        patch(
          stages.length - 1,
          4,
          (u, v) => {
            const [h, z] = stages[Math.round(u * (stages.length - 1))]
            return [
              s * span(h),
              h + rise(1),
              z * (2 * v - 1),
              color(v < 0.1 || v > 0.9 ? gold : h > 0 ? black : red),
            ]
          },
          s < 0,
        ),
      )
      const path = Array.from({ length: 13 }, (_, j) => {
        const x = (j / 12) * s
        return [x * 4.202, 0.294 + rise(x), 0]
      })
      d.line(path, 0.037, black, small ? 8 : 17, 6)
      d.line(
        path.map(([x, y, z]) => [x, y - 0.053, z]),
        0.051,
        0x292c3c,
        small ? 8 : 17,
        6,
      )
      for (let j = 0; j < 4; j++) {
        const a = j * PI * 0.5 + 0.785
        d.ball([s * 4.139, 0.437 + 0.115 * sin(a), 0.219 * cos(a)], [0.053, 0.044, 0.047], gold, 6, 4)
      }
    }
    const g = d.combine()
    if (!small) distant(g, lintel(true))
    return g
  })
}

const yAt = (x) => 3.663 + 0.238 * (x / 2.63) ** 2
function shimenawa(small = false) {
  return asset('gate/shimenawa/' + small, () => {
    const d = sculpture()
    const steps = small ? 58 : 107
    for (let i = 0; i < 3; i++) {
      d.coat(
        patch(
          small ? 4 : 6,
          steps,
          (u, v) => {
            const a = TAU * (i / 3 + v * 13.47)
            const b = u * TAU
            const x = (v - 0.5) * 5.438
            const span = (0.43 + 0.64 * sin(PI * v) ** 0.543) * 0.053
            return [x, yAt(x) + span * (cos(a) + cos(b)), 0.327 + span * (sin(a) + sin(b)), color(rope[i])]
          },
          true,
          true,
        ),
      )
    }
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.939,
        z = 0.339
      const y = yAt(x)
      if (!small) {
        d.coat(
          turned(
            [
              [0.017, -0.557],
              [0.063, -0.591],
              [0.097, -0.57],
              [0.061, -0.237],
              [0.029, -0.163],
              [0.067, -0.134],
              [0.048, -0.091],
              [0.028, -0.071],
              [0.041, -0.015],
            ],
            11,
          ).translate(x, y, z),
          gold,
        )
        d.coat(
          turned(
            [
              [0.017, -0.273],
              [0.068, -0.254],
              [0.072, -0.194],
              [0.05, -0.161],
              [0.031, -0.162],
            ],
            9,
          ).translate(x, y, z),
          red,
        )
      }
      if (j < 2) {
        const u = x + 0.46
        const sides = [
          [-0.023, 0.014],
          [-0.059, -0.142],
          [0.048, -0.142],
          [-0.007, -0.271],
          [0.099, -0.271],
          [0.034, -0.428],
          [0.131, -0.413],
          [0.083, -0.555],
        ]
        d.coat(
          patch(
            3,
            sides.length - 1,
            (s, t) => {
              const [dx, dy] = sides[Math.round(t * (sides.length - 1))]
              const fold = 0.103 * (s - 0.5)
              return [
                u + dx + fold,
                yAt(u) + dy,
                z + t * 0.073 + 0.046 * sin(t * 9.67) + 0.013 * sin(s * PI),
                color(cream).multiplyScalar(0.843 + 0.217 * cos(t * 16.6)),
              ]
            },
            false,
          ),
        )
      }
    }
    const g = d.combine()
    if (!small) distant(g, shimenawa(true), shimenawa(true), true)
    return g
  })
}

const gilding = () =>
  asset('gate/metalwork', () =>
    standard(0xffffff, { vertexColors: true, metalness: 0.146, roughness: 0.48, side: T.DoubleSide }),
  )

function seal(small = false) {
  return asset('gate/blossom/' + small, () => {
    const d = sculpture()
    for (let j = 0; j < 6; j++) {
      const a = (TAU * j) / 6
      const col = j % 2 === 0 ? 0xffce68 : 0xffe18f
      const cord = patch(
        small ? 6 : 14,
        small ? 5 : 9,
        (u, v) => {
          const side = sin(PI * v) ** 0.751
          const x = side * 0.128 * cos(TAU * u)
          const y = 0.039 + v * 0.316
          const z = 0.059 * side * sin(TAU * u) + 0.033 * v
          return [cos(a) * x - sin(a) * y, sin(a) * x + cos(a) * y, z]
        },
        true,
        true,
      )
      d.coat(cord, col)
    }
    d.ball([0, 0, 0.063], [0.139, 0.139, 0.089], red, 11, 7)
    d.ball([0, 0, 0.121], [0.073, 0.073, 0.043], gold, 9, 6)
    const g = d.combine()
    if (!small) distant(g, seal(true), seal(true), true)
    return g
  })
}

export function crest(b, x, y, z, size = 1, angle = 0) {
  b.put(seal(), 0xffffff, x, y, z, size, size, size, angle, gilding(), false)
}

export function torii(b, x, y, z, size = 1, angle = 0, detail = true) {
  const a = b.at(x, y, z, angle, size)
  const paint = baltic('lacquer')
  const base = asset('gate/shoe', () =>
    turned(
      [
        [0.101, -0.008],
        [0.347, -0.008],
        [0.361, 0.087],
        [0.354, 0.134],
        [0.326, 0.181],
        [0.308, 0.22],
        [0.322, 0.245],
        [0.313, 0.306],
        [0.301, 0.319],
        [0.266, 0.329],
        [0.247, 0.772],
        [0.288, 0.811],
        [0.231, 0.843],
        [0.116, 0.848],
      ],
      15,
    ),
  )
  const flared = asset('gate/cap', () =>
    turned(
      [
        [0.177, 0],
        [0.247, 0],
        [0.262, 0.036],
        [0.263, 0.084],
        [0.332, 0.138],
        [0.352, 0.177],
        [0.354, 0.253],
        [0.334, 0.287],
        [0.227, 0.296],
        [0.171, 0.296],
      ],
      15,
    ),
  )
  for (const s of [-1, 1]) {
    const tilt = 0.0317 * s
    const u = a.at(s * 2.813, 0, 0).tilt(0, tilt)
    u.put('pot', red, 0, 2.532, 0, 0.484, 5.064, 0.484, [PI, 0, 0], paint)
    u.put(base, black, 0, 0, 0, 1.099, 1.062, 1.097, 0, 'bronze')
    for (const ht of [0.143, 0.756, 0.918, 3.737, 4.369, 4.752]) {
      const r = ht < 0.3 ? 0.787 : ht < 3 ? 0.543 : 0.462
      u.put('pole', gold, 0, ht, 0, r, 0.051, r, 0, 'foil')
    }
    u.put(flared, wine, 0, 4.656, 0, 1.211, 1.289, 1.231, 0, paint)
    u.put('pole', gold, 0, 4.868, 0, 0.851, 0.061, 0.874, 0, 'foil')
    if (detail) {
      for (let i = -1; i <= 1; i++) {
        const q = u.at(0, 0.542, 0, i * 1.52)
        q.put('berry', gold, 0, 0, 0.303, 0.066, 0.074, 0.061, 0, 'foil', false)
      }
      a.put('pole', black, 3.439 * s, 3.779, 0.079, 0.031, 0.573, 0.03)
      lantern(a, 3.439 * s, 2.851, 0.079, 1.124)
    }
    a.bar(wine, 3.767 * s, 4.033, 0, 0.146, 0.389, 0.423, 0, paint)
    a.bar(gold, 3.739 * s, 4.049, 0, 0.124, 0.297, 0.43, 0, 'foil')
    a.bar(black, 3.677 * s, 4.052, 0, 0.06, 0.312, 0.437, 0, paint)
    a.bar(0x362231, 2.927 * s, 4.039, 0, 0.119, 0.322, 0.42, 0, paint)
    a.bar(gold, 2.94 * s, 4.039, 0.213, 0.051, 0.297, 0.029, 0, 'foil')
  }
  a.bar(red, 0, 4.043, 0, 7.618, 0.304, 0.391, 0, paint)
  a.bar(wine, 0, 4.526, 0, 0.731, 0.874, 0.318, 0, paint)
  a.bar(0x49202b, 0, 4.55, 0.181, 0.799, 1.129, 0.187, 0, paint)
  a.bar(gold, 0, 4.548, 0.263, 0.69, 0.998, 0.084, 0, 'foil')
  a.bar(black, 0, 4.542, 0.316, 0.617, 0.906, 0.067, 0, paint)
  crest(a, 0, 4.541, 0.376, 0.741)
  a.put(lintel(), 0xffffff, 0, 5.143, 0, 1, 1, 1, 0, gilding())
  a.put(shimenawa(), 0xffffff, 0, 0.037, 0, 1, 1, 1, 0, gilding(), false)
}
