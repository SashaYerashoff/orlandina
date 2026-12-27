import { asset, TAU } from './craft.js'
import { sculpture } from './sculpture.js'
import { patch, color, standard, sweep, lerp } from './shape.js'

const { sin, cos, PI, pow } = Math
const gold = 0xffb640,
  edge = 0xffce65
const feathers = [0x213d86, 0x23629f, 0x164582, 0x227e9c, 0x1e4a95, 0x257a86]

function build() {
  const { coat, line, ball, combine } = sculpture()
  // Two fans share an arched leading edge. Each feather has a rounded
  // shoulder, an enamel well and a raised ridge of gold along the quill.
  for (const s of [-1, 1]) {
    function fan(r, q) {
      const mid = 0.5 - 0.5 * cos(q * PI)
      const start = 0.169 + 0.302 * q
      const end = 0.249 + 1.546 * pow(q, 0.819)
      const x = lerp(start, end, r) + 0.026 * sin(PI * r)
      const a = -0.319 + 0.678 * q
      const y =
        lerp(a, -0.516 + 1.052 * q ** 2, r) +
        (0.134 * mid - 0.154) * sin(PI * r) +
        0.082 * mid * sin(2 * PI * r)
      return [s * x, y, 0.032 + 0.031 * mid + 0.023 * sin(r * PI)]
    }
    const primary = 11
    for (let i = 0; i < primary; i++) {
      const tint = feathers[i % 6]
      const feather = (u, v) => {
        const q = (i + v) / primary
        const r = 0.021 + u * (0.939 + 0.045 * sin(v * PI))
        const [x, y, z] = fan(r, q)
        return [x, y, z + 0.016 * sin(v * PI)]
      }
      coat(
        patch(
          7,
          4,
          (u, v) => {
            const c = color(tint).lerp(color(0x64bef3), 0.084 + 0.139 * sin(u * PI) * sin(v * PI))
            return [...feather(u, v), c]
          },
          s < 0,
        ),
      )
      const outline = Array.from({ length: 9 }, (_, j) => feather(j / 8, 0))
      for (let j = 1; j <= 6; j++) outline.push(feather(1, j / 6))
      line(outline, 0.0115, edge, 16, 5)
    }
    const top = Array.from({ length: 19 }, (_, j) => fan(j / 18, 1))
    line(top, (t) => 0.013 + 0.019 * sin(PI * t), gold, 18, 6)
    const n = 8
    for (let i = 0; i < n; i++) {
      const shaft = (a, v) => {
        const r = 0.08 + (a * 0.439 + 0.064 * sin(v * PI) * a ** 4)
        const [x, y, z] = fan(r, (i + v) / n)
        return [x, y, z + 0.057 + 0.014 * sin(v * PI)]
      }
      coat(
        patch(
          6,
          5,
          (u, v) => {
            const tint = color(i >= 6 ? 0xffbe38 : 0x173b79).lerp(
              color(i >= 6 ? 0xffedb5 : 0x0fa1bb),
              0.68 * v,
            )
            return [...shaft(u, v), tint]
          },
          s < 0,
        ),
      )
      const rib = Array.from({ length: 7 }, (_, j) => shaft(j / 6, 0))
      for (let j = 1; j <= 7; j++) rib.push(shaft(1, j / 7))
      line(rib, 0.012, gold, 15, 5)
    }
  }
  for (const [r, w, z, c] of [
    [0.407, 0.032, 0.107, edge],
    [0.341, 0.021, 0.135, 0xffd669],
    [0.317, 0.013, 0.149, 0x8c3216],
  ]) {
    const pts = Array.from({ length: 38 }, (_, k) => [cos((TAU * k) / 38) * r, sin((TAU * k) / 38) * r, z])
    coat(sweep(pts, w, 38, 7, true), c)
  }
  ball([0, 0, 0.043], [0.418, 0.418, 0.087], 0xb42512)
  // Convex carnelian center with a small carved scarab.
  coat(
    patch(
      32,
      9,
      (u, v) => {
        const a = TAU * u,
          t = (1 - v) * PI * 0.5
        return [
          0.32 * sin(a) * sin(t),
          0.32 * cos(a) * sin(t),
          0.132 + 0.113 * cos(t),
          color(0xc4220e).lerp(color(0xff9827), 0.174 + 0.692 * v),
        ]
      },
      true,
      true,
    ),
  )
  ball([0, 0.122, 0.221], [0.068, 0.064, 0.043], 0xffda73)
  ball([0, -0.021, 0.239], [0.122, 0.141, 0.032], gold)
  line(
    [
      [-0.129, 0.051, 0.23],
      [0, 0.068, 0.271],
      [0.129, 0.051, 0.23],
    ],
    0.011,
    0x833019,
    9,
    6,
  )
  line(
    [
      [0, 0.067, 0.267],
      [0, -0.036, 0.27],
      [0, -0.163, 0.23],
    ],
    0.011,
    0x823215,
    8,
    6,
  )
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const k = 0.029 + (1 - j) * 0.081
      line(
        [
          [s * 0.074, k - 0.041, 0.242],
          [s * 0.158, k - 0.036, 0.232],
          [s * 0.195, k - 0.037 + 0.081 * (1 - j), 0.216],
        ],
        0.016,
        gold,
        10,
        6,
      )
    }
  }
  return combine()
}
export function winged(builder, x, y, z, size = 1) {
  const geo = asset('winged sun', build)
  const mat = asset('faience cloak', () =>
    standard(0xffffff, { vertexColors: true, metalness: 0.264, roughness: 0.29 }),
  )
  builder.put(geo, 0xffffff, x, y, z, size, size, size, 0, mat)
}
