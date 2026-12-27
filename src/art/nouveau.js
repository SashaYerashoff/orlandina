import * as T from 'three'
import { sculpture } from './sculpture.js'
import { asset, TAU } from './craft.js'
import { color, patch, smooth, table } from './shape.js'

const { sin, cos, sqrt, PI, abs, max, min } = Math
const fall = (x) => Math.exp(-x * x)
const ivory = 0xffeed9,
  honey = 0xebcdaf,
  sand = 0xc99a74
const stone = () =>
  asset(
    'stucco',
    () => new T.MeshStandardMaterial({ roughness: 0.79, vertexColors: true, side: T.DoubleSide }),
  )

// A single indexed relief, including the surrounding scrollwork. Coils
// and floral stems share the sandstone face's cross sections at the brow.
const relief = () => sculpture(ivory)

const profile = [
  [-0.541, 0.009, 0.265, 0.217],
  [-0.512, 0.103, 0.341, 0.17],
  [-0.437, 0.19, 0.373, 0.117],
  [-0.296, 0.28, 0.388, 0.074],
  [-0.095, 0.359, 0.389, 0.038],
  [0.115, 0.362, 0.38, 0.042],
  [0.32, 0.356, 0.401, 0.036],
  [0.48, 0.29, 0.327, 0.036],
  [0.581, 0.117, 0.157, 0.052],
  [0.601, 0.008, 0.076, 0.054],
]
function features(x, y) {
  const u = abs(x)
  const nose = fall(u / (0.032 + 0.062 * fall((y + 0.153) / 0.093)))
  const bridge = 0.143 * nose * fall((y + 0.118) / 0.226)
  const chin = 0.023 * fall((y + 0.442) / 0.047) * fall(u / 0.116)
  const eye = fall((u - 0.145) / 0.121) * fall((y - 0.028) / 0.08)
  const cheek = fall((u - 0.213) / 0.097) * fall((y + 0.105) / 0.091)
  const brow = fall((u - 0.152) / 0.129) * fall((y - 0.136) / 0.057)
  const lip = fall((y + 0.283) / 0.08) * fall(u / 0.134)
  const width = max(0.001, table(profile, y, 1))
  const depth = table(profile, y, 2),
    edge = table(profile, y, 3)
  const fx = sqrt(max(0, 1 - (u / width) ** 2))
  const z =
    edge +
    (depth - edge) * fx +
    (0.052 * brow - 0.045 * eye + 0.054 * cheek + bridge + 0.029 * lip + chin) * smooth(fx * 2.7)
  const shade =
    0.91 +
    0.115 * fx -
    0.311 * eye -
    0.16 * fall((y + 0.207) / 0.059) * fall(x / 0.073) -
    0.129 * fall((y - 0.41) / 0.059)
  return [x, y, z, shade]
}
function sculpt() {
  const { line, ball, coat, combine } = relief()
  coat(
    patch(62, 65, (u, v) => {
      const a = PI * (u - 0.5),
        y = v * 1.142 - 0.541
      const [x, h, z, shade] = features(table(profile, y, 1) * sin(a), y)
      return [x, h, z, color(ivory).multiplyScalar(shade)]
    }),
  )
  const facePoint = (x, y, d) => [x, y, features(x, y)[2] + d]
  ball([0, -0.153, 0.498], [0.055, 0.046, 0.048])
  for (const s of [-1, 1]) {
    ball([s * 0.056, -0.161, 0.439], [0.04, 0.029, 0.045])
    ball([s * 0.045, -0.181, 0.472], [0.024, 0.012, 0.011], 0x835338)
    const upper = [],
      lower = [],
      brow = [],
      crease = [],
      mouth = [],
      smile = [],
      bottom = []
    for (let i = 0; i <= 15; i++) {
      const t = i / 15
      const x = s * (0.057 + 0.206 * t),
        y = 0.008 + 0.047 * t
      const bell = sin(t * PI)
      upper.push(facePoint(x, y + 0.043 * bell, 0.026))
      lower.push(facePoint(x, y - 0.027 * bell, 0.019))
      crease.push(facePoint(x, y + 0.035 * bell, 0.029))
      brow.push(facePoint(0.026 * s + 0.257 * s * t, 0.099 + 0.047 * t + 0.019 * bell, 0.007))
      const line = -0.291 - 0.011 * bell + 0.009 * t
      mouth.push(facePoint(s * t * 0.129, line, 0.033))
      bottom.push(facePoint(s * t * 0.129, line - 0.021 * (1 - t * t), 0.021))
      smile.push(facePoint(s * t * 0.129, line + 0.027 * (1 - t * t) - 0.011 * fall(t / 0.142), 0.028))
    }
    line(brow, (t) => 0.008 + 0.019 * sin(t * PI), honey)
    coat(
      patch(
        16,
        6,
        (t, v) => {
          const x = s * (0.057 + 0.206 * t),
            y = 0.008 + 0.047 * t + sin(t * PI) * (-0.027 + 0.069 * v)
          const p = facePoint(x, y, 0.021 + 0.015 * sin(v * PI) * sin(t * PI))
          return [...p, color(0xe5ccab)]
        },
        s < 0,
      ),
    )
    line(crease, 0.008, 0x96643e)
    line(upper, (t) => 0.004 + 0.011 * sin(PI * t), 0xe8c294)
    line(lower, (t) => 0.003 + 0.007 * sin(PI * t))
    line(mouth, (t) => 0.008 - 0.006 * t, sand)
    line(smile, (t) => 0.019 - 0.015 * t, 0xeccdaf)
    line(bottom, (t) => 0.022 - 0.016 * t, 0xffe6c6)
    ball([s * 0.146, 0.032, 0.377], [0.032, 0.036, 0.026], 0xb18a6c)

    // S-shaped tresses flow into the whiplash at each temple.
    for (let j = 0; j < 4; j++) {
      const lift = j * 0.058
      const sweep = [
        [s * 0.01, 0.374 + lift, 0.407 - lift * 0.43],
        [s * 0.168, 0.357 + lift, 0.392 - lift * 0.17],
        [s * 0.339, 0.227 + lift, 0.326 - lift * 0.49],
        [s * (0.343 + lift), 0.061, 0.234],
        [s * (0.372 + lift), -0.147, 0.224 - lift * 0.31],
        [s * (0.311 + lift * 0.7), -0.346, 0.143],
        [s * (0.334 + lift), -0.486, 0.121],
        [s * (0.436 + lift * 1.6), -0.512, 0.104],
        [s * (0.48 + lift * 1.6), -0.411, 0.117],
        [s * (0.429 + lift * 1.6), -0.41, 0.162],
      ]
      line(sweep, (t) => 0.014 + 0.037 * (1 - t * t), j % 2 ? 0xf9dfbe : 0xe9c5a2, 39, 9)
    }
    line(
      [
        [0, 0.515, 0.169],
        [s * 0.159, 0.641, 0.185],
        [s * 0.439, 0.591, 0.194],
        [s * 0.674, 0.421, 0.16],
        [s * 0.876, 0.532, 0.114],
        [s * 0.919, 0.749, 0.062],
      ],
      (t) => 0.071 * (1 - t) + 0.011,
      honey,
    )
    line(
      [
        [s * 0.401, 0.194, 0.218],
        [s * 0.717, 0.242, 0.193],
        [s * 0.94, 0.108, 0.107],
        [s * 0.95, -0.124, 0.137],
        [s * 0.806, -0.203, 0.149],
        [s * 0.714, -0.133, 0.182],
        [s * 0.744, -0.049, 0.229],
      ],
      (t) => 0.065 - 0.036 * t,
      ivory,
    )
    line(
      [
        [s * 0.274, 0.516, 0.354],
        [s * 0.382, 0.678, 0.297],
        [s * 0.617, 0.742, 0.138],
        [s * 0.911, 0.881, 0.031],
      ],
      (t) => 0.081 - 0.067 * t,
      ivory,
    )
    line(
      [
        [s * 0.405, -0.213, 0.179],
        [s * 0.559, -0.157, 0.19],
        [s * 0.646, -0.346, 0.162],
        [s * 0.54, -0.652, 0.131],
        [s * 0.641, -0.856, 0.106],
        [s * 0.728, -0.861, 0.107],
      ],
      (t) => 0.061 - 0.046 * t,
      honey,
    )
    floral([s * 0.476, 0.27, 0.25], 0.243, { coat, ball })
  }
  for (let i = -1; i <= 1; i++) {
    const k = i === 0 ? 1 : 0.73
    line(
      [
        [i * 0.047, 0.372, 0.393],
        [0.119 * i, 0.536, 0.338],
        [0.173 * i, 0.431 + 0.354 * k, 0.216],
        [0.244 * i, 0.41 + 0.509 * k, 0.084],
      ],
      (t) => 0.013 + 0.059 * sin(t * PI),
      0xffedcd,
      16,
      8,
    )
  }
  ball([0, 0.42, 0.394], [0.071, 0.109, 0.065], 0xffdfae)
  return combine()
}
function floral([x, y, z], r, { coat, ball }) {
  for (let j = 0; j < 6; j++) {
    const a = (TAU * j) / 6
    coat(
      patch(
        7,
        8,
        (u, t) => {
          const w = sin(t * PI) ** 0.644 * (u - 0.5),
            b = 0.08 + 0.867 * t
          const curl = (0.112 - 0.25 * w * w) * sin(PI * t)
          const depth = 0.617 + 0.242 * t - 0.447 * sin(t * PI) + curl
          const tint = color(0xffefd2).multiplyScalar(0.82 + 0.21 * t + 0.082 * cos(u * PI))
          return [x + (cos(a) * b - sin(a) * w) * r, y + (sin(a) * b + cos(a) * w) * r, z + depth * r, tint]
        },
        true,
      ),
    )
  }
  ball([x, y, z + r * 0.55], [r * 0.24, r * 0.24, r * 0.253], 0xe8b983)
}
export function muse(b, x, y, z, size = 1, angle = 0) {
  b.put(asset('riga-stucco', sculpt), 0xfffffb, x, y, z, size, size, size, angle, stone())
}
export function rosette(b, x, y, z, r = 0.29) {
  const g = asset('riga-flower', () => {
    const q = relief()
    floral([0, 0, 0], 1, q)
    return q.combine()
  })
  b.put(g, 0xfff0da, x, y, z, r, r, r, 0, stone())
}
