import { asset } from './craft.js'
import { standard } from './shape.js'
import { sculpture } from './sculpture.js'
import { glint } from './props.js'

const { PI, sin } = Math

function carve() {
  const d = sculpture()
  for (const s of [-1, 1]) {
    for (const k of [0.87, 1]) {
      const z = k === 1 ? 0 : 0.012
      d.line(
        [
          [0, 0.024, z],
          [0.097 * k * s, 0.148 * k, z],
          [0.235 * k * s, 0.195 * k, z],
          [0.37 * s, 0.093 * k, z],
          [0.542 * s, 0.067, z],
          [0.606 * s, 0.111, z],
          [0.562 * s, 0.164, z],
          [0.516 * s, 0.128, z],
        ],
        (t) => 0.006 + 0.011 * sin(PI * t),
        k === 1 ? 0xffbe4f : 0x9c480e,
        19,
        6,
      )
    }
    for (let i = 0; i < 5; i++) {
      const t = i / 4
      const x = 0.148 + 0.279 * t
      d.line(
        [
          [x * s, 0.031, 0],
          [(x + 0.023) * s, 0.079, 0.011],
          [(x + 0.047) * s, 0.116 - 0.029 * t, 0.014],
        ],
        (u) => 0.002 + 0.016 * sin(u * PI),
        i % 2 ? glint : 0xd7791c,
        5,
        5,
      )
    }
    d.ball([s * 0.284, 0.094, 0], [0.047, 0.042, 0.034], 0xc26017, 9, 6)
    d.ball([s * 0.553, 0.121, 0.011], [0.021, 0.021, 0.022], glint, 7, 5)
    d.ball([s * 0.074, 0.154, 0.011], [0.037, 0.057, 0.024], 0xd9791a, 9, 6)
  }
  d.ball([0, 0.034, 0.013], [0.176, 0.111, 0.051], 0x83371b)
  d.ball([0, 0.041, 0.046], [0.139, 0.088, 0.041], glint)
  d.ball([0, 0.041, 0.069], [0.119, 0.066, 0.037], 0xc26c22)
  // A paw instead of a coat of arms.
  d.ball([0, 0.03, 0.099], [0.049, 0.029, 0.022], glint, 11, 6)
  for (let j = 0; j < 4; j++)
    d.ball([0.039 * (j - 1.5), 0.081 - 0.018 * Math.abs(j - 1.5), 0.109], [0.016, 0.021, 0.014], glint, 8, 6)
  for (const s of [-1, 0, 1]) {
    d.line(
      [
        [0.012 * s, 0.106, 0.007],
        [0.041 * s, 0.187, 0.014],
        [0.09 * s, 0.23 + 0.08 * (1 - Math.abs(s)), 0],
      ],
      (t) => 0.002 + 0.029 * sin(PI * t),
      s === 0 ? glint : 0xcf791e,
      9,
      6,
    )
  }
  return d.combine()
}
export function cartouche(b, x, y, z, w = 1, angle = 0) {
  b.put(
    asset('baroque', carve),
    0xffffff,
    x,
    y,
    z,
    w,
    w,
    w,
    [0, 0, angle],
    asset('gilded wood', () =>
      standard(0xffffff, { vertexColors: true, metalness: 0.382, roughness: 0.296 }),
    ),
  )
}
