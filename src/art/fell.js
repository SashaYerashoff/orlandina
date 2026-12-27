import * as T from 'three'
import { asset, TAU } from './craft.js'
import { distant } from './detail.js'
import { powder } from './frost.js'
import { color, standard, patch } from './shape.js'
import { sculpture } from './sculpture.js'
import { randomSeed } from '../core/catalog.js'

const { cos, sin, PI, pow, abs } = Math

function rock(tier = 0) {
  return asset('schist/' + tier, () => {
    const g = patch(
      [21, 13, 9][tier],
      [15, 9, 5][tier],
      (u, v) => {
        const a = TAU * u,
          t = (v - 0.5) * PI
        const x = cos(a) * cos(t),
          z = sin(a) * cos(t),
          y = sin(t)
        const noise =
          0.081 * sin(7 * x + y * 5.61 + z * 0.842) +
          0.043 * cos(8 * z + 3 * y + 6 * x) +
          0.029 * cos(19.2 * x + 11.92 * y)
        const r = 0.513 * (1 + noise)
        const vein = 0.5 + 0.5 * cos(z * 23 + 4 * cos(11.743 * x) + y * 16.3)
        const c = color(0x756878).lerp(color(0xe5e5ee), 0.213 + 0.277 * y + 0.26 * vein + noise * 1.493)
        return [r * x - 0.048 * y, 0.529 * y + 0.058 * x, r * z + 0.014 * y, c]
      },
      true,
      true,
    )
    return tier ? g : distant(g, rock(1), rock(2))
  })
}
function cap(tier = 0) {
  return asset('fur hood/' + tier, () => {
    const g = patch(
      [24, 16, 9][tier],
      [13, 9, 6][tier],
      (u, v) => {
        const a = u * TAU
        const t = PI * (v - 0.5)
        const x = cos(a),
          z = sin(a)
        const round = pow(Math.max(0, cos(t)), 0.653)
        const scallop = 0.43 * sin(a * 7) + 0.227 * cos(a * 11) + 0.281 * cos(a * 5)
        const r = 0.537 * round * (1 + 0.042 * cos(5 * a) + 0.026 * sin(3 * a) + 0.019 * scallop)
        const drip = pow(0.5 + 0.5 * scallop, 3) * pow(round, 2)
        const y = 0.184 + 0.441 * sin(t) + round * (0.057 * cos(2 * a) + 0.022 * sin(5 * a) - 0.232 * drip)
        const c = color(0x7493d7).lerp(color(0xffffff), 0.549 + 0.473 * sin(t) - 0.143 * drip)
        return [r * x + 0.044 * sin(t), y, r * z, c]
      },
      true,
      true,
    )
    return tier ? g : distant(g, cap(1), cap(2))
  })
}
export function outcrop(b, x, y, z, w, h, d, yaw = 0, c = 0x594e59, near = false) {
  const stone = asset('slate cliff', () => standard(0xffffff, { vertexColors: true, roughness: 0.736 }))
  b.put(rock(), c, x, y, z, w, h, d, yaw, stone, near)
  b.put(cap(), 0xf7f7ff, x, y + 0.085 * h, z, w * 1.027, h, d * 1.041, yaw, powder(true), near)
}
function twig(lite = false) {
  return asset('winter buds ' + lite, () => {
    const s = sculpture(),
      rng = randomSeed(43623)
    for (let i = 0; i < 6; i++) {
      const a = i * 2.399963
      const h = 0.357 + 0.629 * rng()
      const r = 0.177 + 0.528 * rng()
      const u = r * sin(a),
        v = r * cos(a)
      const stem = [
        [0, -0.196, 0],
        [0.51 * u, 0.14, 0.53 * v],
        [0.876 * u, h * 0.632, v],
        [u, h, v],
      ]
      s.line(stem, (t) => 0.027 - 0.016 * t, 0x652329, lite ? 4 : 8, lite ? 3 : 6)
      const n = lite ? 2 : 4
      for (let j = 0; j < n; j++) {
        const side = j % 2 ? 1 : -1
        const x = u + side * 0.082 * cos(a)
        const z = v - side * 0.074 * sin(a)
        const y = h - 0.105 * j + 0.071
        const crimson = side > 0 ? 0xd82120 : 0x9e0717
        if (!lite)
          s.line(
            [
              [0.956 * u, y - 0.119, v],
              [x, y, z],
            ],
            0.012,
            0x492431,
            2,
            4,
          )
        s.ball([x, y, z], [0.092, 0.106, 0.091], crimson, lite ? 4 : 8, lite ? 3 : 5)
        if (j < 2) s.ball([x, y + 0.071, z], [0.093, 0.072, 0.089], 0xfffaff, lite ? 4 : 8, lite ? 3 : 4)
      }
    }
    const g = s.combine()
    return lite ? g : distant(g, twig(true), twig(true), true)
  })
}
export function berries(b, x, y, z, s = 1, yaw = 0) {
  const mat = asset(
    'winterberries',
    () => new T.MeshStandardMaterial({ roughness: 0.49, vertexColors: true }),
  )
  b.put(twig(), 0xffffff, x, y, z, s, s, s, yaw, mat, false)
}

// A seeded ribbon below the line of trees. Each ten metres of the bank
// has different ledges near the ice. Keep a wide bay around side paths.
export function rocks(b, x, y, side, seed, high) {
  const rng = randomSeed(387 * seed + 121)
  const n = high ? 5 : 3
  for (let j = 0; j < n; j++) {
    const z = ((j + 0.628) * 10) / n - 5
    const u = x - side * (1.124 + 1.013 * rng())
    const w = 2.964 + 2.145 * rng()
    const h = 1.489 + 2.264 * rng()
    const base = y - 0.413 + rng() * 0.381
    outcrop(b, u, base, z, w, h, 4.031 + rng() * 0.763, rng() * 0.728, 0x58434c)
    const v = u - side * (0.437 * w + 0.129)
    const dz = z - 0.517 + rng()
    const size = 0.479 + rng() * 1.081
    outcrop(b, v, y - 0.124, dz, 2.13 * size, size, 1.968 * size, z, 0x6a5654)
    if (high && j % 2 === 0) berries(b, v, y + 0.436 * size, dz, 0.633 + rng() * 0.536, z)
    if (high && rng() < 0.739)
      outcrop(
        b,
        v - size * 0.84 * side,
        y - 0.146,
        dz + 0.474,
        1.437 * size,
        0.667 * size,
        1.294 * size,
        -z,
        0x785963,
      )
  }
}

function silverBirch(tier = 0) {
  return asset('silver birch ' + tier, () => {
    const s = sculpture()
    const near = tier === 0
    const rng = randomSeed(20446)
    const n = near ? 22 : 14
    const trunk = (y) => [
      0.092 * y - 0.094 * sin(1.727 * y),
      y,
      0.187 * sin(0.995 * y) + 0.058 * sin(3.017 * y),
    ]
    const radius = (y) => 0.131 * (1 - (y / 5.6) ** 1.421)
    const stem = patch(
      near ? 13 : 9,
      near ? 79 : 39,
      (u, v) => {
        const a = TAU * u,
          h = v * 5.716 - 0.44
        const y = h + 0.016 * sin(5 * a + v * 15.3)
        const [x, , z] = trunk(y)
        const r = radius(Math.max(0, y)) * (1 + 0.14 * sin(y * 5.33) + 0.059 * cos(3 * a + v * 9.39))
        const eye = sin(27.5 * y + sin(2 * a + y) * 1.71 + sin(a) * 0.41) + 0.569 * sin(y * 13.85 - 3 * a)
        const spot = eye > 1.3 || (h < 0.159 && eye > 0.673)
        const c = color(spot ? 0x433e49 : 0xede8e4).multiplyScalar(0.861 + 0.097 * cos(11 * a + y * 9))
        return [x + r * sin(a), y, z + r * cos(a), c]
      },
      false,
      true,
    )
    s.coat(stem)
    const twig = (points, width, c) =>
      s.line(points, (t) => width * (1 - 0.886 * t), c, near ? 7 : 4, near ? 5 : 3)
    const dust = (points, width) => {
      const above = points.map(([x, y, z], i) => [x, y + width * (0.577 - 0.103 * i), z])
      s.line(
        above,
        (t) => width * (0.481 + 0.316 * sin(PI * t) - 0.476 * t),
        0xe8edff,
        near ? 6 : 3,
        near ? 5 : 3,
      )
    }
    for (let i = 0; i < n; i++) {
      const k = i / n,
        angle = i * 2.39996 + 0.26 * rng()
      const base = 1.095 + 3.983 * k
      const start = trunk(base)
      const dx = sin(angle),
        dz = cos(angle)
      const run = (0.582 + rng() * 0.49) * (1.79 - 1.11 * k)
      const lift = 0.326 + rng() * 0.714
      const knot = (reach, side, y) => [
        start[0] + dx * reach * run + dz * side,
        base + y * lift,
        start[2] + dz * reach * run - dx * side,
      ]
      const a = knot(0.27, 0.094, 0.343),
        c = knot(0.69, -0.028, 0.413)
      const d = knot(1, 0.119, 1)
      const stem = [start, a, c, d]
      const width = 0.072 - 0.039 * k
      twig(stem, width, 0x514254)
      dust(stem, width * 1.17)
      const forks = [
        [a, knot(0.467, -0.217, 0.841), knot(0.53, -0.278, 1.336)],
        [c, knot(0.969, 0.217, 0.57), knot(1.153, 0.376, 0.791)],
      ]
      for (const stem of forks) {
        twig(stem, width * 0.519, 0x463744)
        if (near) dust(stem, width * 0.733)
      }
      if (near) {
        twig([c, knot(0.861, -0.271, 0.639), knot(1.084, -0.169, 0.723)], 0.021, 0x403339)
        s.ball([a[0], a[1] + 0.067, a[2]], [0.109, 0.106, 0.133], 0xf6faff, 6, 4)
      }
    }
    const g = s.combine()
    return near ? distant(g, silverBirch(1)) : g
  })
}
export function birch(builder, x, y, z, s, seed) {
  const m = asset('ivory winter bark', () => standard(0xffffff, { vertexColors: true, roughness: 0.802 }))
  builder.put(silverBirch(), 0xffffff, x, y, z, s, s, s, seed, m)
}
