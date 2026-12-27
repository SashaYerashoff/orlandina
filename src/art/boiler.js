import * as T from 'three'
import { asset, turned, TAU } from './craft.js'
import { sweep, standard, patch, color } from './shape.js'
import { gold, berry, cream, needle, lacquer, windowBox, garland, blanket, stringStar } from './north.js'
import { foliage } from './pinewood.js'
import { plaque } from './placard.js'
import { drive, gauge, driverY } from '../play/rail.js'

const { PI, sin, cos } = Math
const black = 0x1f1b30,
  slate = 0x39314a,
  bronze = 0xad6236,
  rail = 0x898092
const center = -1.882
const cross = [PI / 2, 0, 0]
export const stack = -9.467
export const beam = -10.853

function footplate(b) {
  b.box(black, 0, -2.962, -7.622, 3.951, 0.276, 5.977, 0, 'bronze')
  b.box(0x302339, 0, -3.285, -7.615, 2.683, 0.632, 5.826, 0, 'bronze')
  b.bar(berry, 0, -3.004, -10.622, 4.234, 0.373, 0.187, 0, 'glaze')
  b.bar(gold, 0, -2.852, -10.741, 4.252, 0.054, 0.072, 0, 'foil')
  for (const z of drive) {
    b.put('pole', black, 0, driverY, z, 0.227, gauge * 2, 0.227, [0, 0, PI / 2], 'bronze')
  }
  for (const s of [-1, 1]) {
    const x = s * 1.976
    b.bar(0x74212a, x, -2.948, -7.637, 0.13, 0.224, 5.887, 0, 'glaze')
    b.bar(gold, x, -2.901, -7.687, 0.161, 0.052, 5.761, 0, 'foil')
    for (let i = 0; i < 20; i++)
      b.put('berry', bronze, x * 1.039, -3.004, -4.964 - i * 0.286, 0.041, 0.063, 0.065, 0, 'foil')
    // Steam chests flank the pilot. Crossheads slide along these guides.
    const u = s * (gauge + 0.407)
    b.put('coin', black, u, driverY, -10.114, 0.664, 1.151, 0.663, cross, 'bronze')
    for (let j = -1; j < 2; j++)
      b.put(
        'coin',
        j === 0 ? berry : gold,
        u,
        driverY,
        -10.107 + j * 0.492,
        0.694,
        j === 0 ? 0.801 : 0.067,
        0.696,
        cross,
        j === 0 ? 'glaze' : 'foil',
      )
    b.put('coin', bronze, u, driverY, -10.694, 0.533, 0.113, 0.533, cross, 'bronze')
    b.put('coin', gold, u, driverY, -10.759, 0.263, 0.061, 0.266, cross, 'foil')
    b.put('pole', slate, u, -3.29, -10.127, 0.311, 0.444, 0.31, 0, 'bronze')
    for (const dir of [-1, 1]) b.bar(rail, u, driverY + dir * 0.197, -9.097, 0.137, 0.049, 0.991, 0, 'bronze')
    b.put('coin', bronze, s * 1.493, -3.012, -10.841, 0.363, 0.239, 0.36, cross, 'foil')
    b.put('coin', black, s * 1.493, -3.01, -10.992, 0.453, 0.193, 0.45, cross, 'bronze')
    b.post(0x891720, [0.021 * s, -4.118, -11.914], [s * 1.602, -4.118, -10.82], 0.144, 'glaze', true)
    for (let j = 0; j < 7; j++) {
      const t = j / 6
      b.post(
        j % 2 ? berry : 0x9a1022,
        [s * (0.047 + 1.406 * t), -3.117, -10.629],
        [s * (0.041 + 1.52 * t), -4.109, -11.89 + 1.06 * t],
        0.119,
        'glaze',
        true,
      )
    }
  }
}

function firebox(b) {
  // Rounded sides and a separate copper smokebox door with a rolled edge.
  const barrel = asset('tapered boiler', () =>
    turned(
      [
        [0, -1.991],
        [0.811, -1.991],
        [0.914, -1.936],
        [0.947, -1.881],
        [0.986, 1.844],
        [0.908, 1.897],
        [0.815, 1.916],
        [0, 1.916],
      ],
      36,
    ),
  )
  b.put(barrel, 0xac0e21, 0, center, -8.364, 1, 1, 1, cross, 'glaze')
  for (let j = 0; j < 6; j++) {
    const z = -9.677 + j * 0.597,
      r = 1.936 + 0.014 * j
    b.put('coin', bronze, 0, center, z, r + 0.046, 0.114, r + 0.046, cross, 'bronze')
    b.put('coin', gold, 0, center, z, r + 0.062, 0.073, r + 0.062, cross, 'foil')
  }
  const door = asset('smokebox', () =>
    turned(
      [
        [0, -0.17],
        [0.178, -0.161],
        [0.691, -0.131],
        [0.861, -0.124],
        [0.921, -0.087],
        [0.971, -0.036],
        [0.983, 0.025],
        [0.978, 0.597],
        [0.971, 0.631],
        [0.847, 0.653],
      ],
      36,
    ),
  )
  b.put(door, black, 0, center, -10.289, 1, 1, 1, cross, 'bronze')
  b.put('hoop', gold, 0, center, -10.338, 1.943, 1.943, 0.847, 0, 'foil')
  b.put('ring', bronze, 0, center, -10.462, 1.417, 1.417, 1.134, 0, 'foil')
  for (let i = 0; i < 14; i++) {
    const a = (TAU * i) / 14
    b.put('berry', gold, 0.821 * cos(a), center + 0.821 * sin(a), -10.423, 0.072, 0.077, 0.081, 0, 'foil')
  }
  const c = b.at(0, center, -10.449, PI)
  c.put('coin', bronze, 0, 0, 0.117, 0.947, 0.241, 0.947, cross, 'foil')
  c.put('coin', black, 0, 0, 0.238, 0.868, 0.126, 0.869, cross, 'bronze')
  c.put('hoop', gold, 0, 0, 0.307, 0.929, 0.926, 0.912, 0, 'foil')
  c.ball(0xffedb5, 0, 0, 0.312, 0.779, 0.78, 0.197, 0, 'text')
  for (const s of [-1, 1]) {
    const pipe = asset('reverser pipe ' + s, () =>
      sweep(
        [
          [s * 1.931, -3.341, -10.097],
          [s * 1.914, -2.811, -10.044],
          [s * 1.816, -2.487, -9.916],
          [s * 1.226, -2.27, -9.848],
          [s * 0.791, -2.279, -9.847],
        ],
        0.143,
        16,
        8,
      ),
    )
    b.put(pipe, bronze, 0, 0, 0, 1, 1, 1, 0, 'bronze')
    b.put('pole', gold, s * 1.173, -1.721, -8.28, 0.071, 3.454, 0.073, cross, 'foil')
    for (let j = 0; j <= 4; j++) {
      b.put(
        'pole',
        bronze,
        s * 1.052,
        -1.722,
        -9.937 + j * 0.803,
        0.078,
        0.297,
        0.082,
        [0, 0, PI / 2],
        'foil',
      )
      b.put('berry', gold, s * 1.166, -1.722, -9.937 + j * 0.803, 0.12, 0.114, 0.117, 0, 'foil')
    }
    // Rail, steps and two small brass marker lights.
    b.bar(0xa63620, s * 1.85, -2.698, -8.483, 0.072, 0.092, 2.721, 0, 'glaze')
    for (let j = 0; j < 5; j++)
      b.bar(bronze, s * 1.85, -2.766, -7.141 - 0.671 * j, 0.073, 0.161, 0.064, 0, 'foil')
    b.put('coin', black, s * 1.477, -2.592, -10.044, 0.459, 0.601, 0.462, cross, 'bronze')
    b.put('coin', gold, s * 1.477, -2.592, -10.364, 0.426, 0.116, 0.426, cross, 'foil')
    b.put('berry', 0xffc64a, s * 1.477, -2.592, -10.426, 0.362, 0.364, 0.152, 0, 'text', false)
  }
}

function funnel(b) {
  const flare = asset('flared stack', () =>
    turned(
      [
        [0.357, -0.163],
        [0.341, -0.115],
        [0.256, -0.076],
        [0.242, 0.077],
        [0.307, 0.272],
        [0.372, 0.324],
        [0.402, 0.351],
        [0.411, 0.397],
        [0.367, 0.424],
        [0.287, 0.426],
        [0.281, 0.299],
        [0.21, 0.121],
        [0.207, -0.121],
      ],
      32,
    ),
  )
  b.put(flare, black, 0, -0.864, stack, 1, 1, 1, 0, 'bronze')
  b.put('ring', gold, 0, -0.509, stack, 0.855, 0.863, 1, [PI / 2, 0, 0], 'foil')
  b.put('pole', gold, 0, -0.877, stack, 0.531, 0.063, 0.534, 0, 'foil')
  b.put('coin', 0x090812, 0, -0.671, stack, 0.512, 0.073, 0.513, 0, 'glaze')
  const dome = asset('steam dome', () =>
    turned(
      [
        [0.476, -0.06],
        [0.451, 0.013],
        [0.363, 0.067],
        [0.371, 0.251],
        [0.341, 0.349],
        [0.243, 0.407],
        [0.111, 0.427],
        [0, 0.431],
      ],
      24,
    ),
  )
  b.put(dome, gold, 0, -0.97, -7.457, 1, 1, 1, 0, 'foil')
  b.put('pole', bronze, 0, -0.931, -7.457, 0.811, 0.064, 0.812, 0, 'bronze')
  b.put('pole', gold, 0.553, -0.91, -8.271, 0.161, 0.419, 0.162, 0, 'foil')
  b.put('pot', gold, 0.553, -0.691, -8.271, 0.268, 0.181, 0.261, 0, 'foil')
}

function cab(b) {
  const z = -5.781
  b.box(berry, 0, -1.749, z, 3.826, 2.35, 2.049, 0, 'glaze')
  const roof = asset('rounded cab', () =>
    patch(
      27,
      5,
      (u, v) => {
        const a = (u - 0.5) * PI
        const x = 2.203 * sin(a),
          y = 0.317 * cos(a)
        return [x, y, v - 0.5, color(0x145964).multiplyScalar(0.583 + 0.455 * cos(a))]
      },
      true,
    ),
  )
  const mat = asset('beetle enamel', () =>
    standard(0xffffff, { vertexColors: true, metalness: 0.116, roughness: 0.248 }),
  )
  b.put(roof, 0xffffff, 0, -0.731, z, 1, 1, 2.339, 0, mat)
  b.box(needle, 0, -0.663, z, 4.374, 0.239, 2.296, 0, 'glaze')
  for (const s of [-1, 1]) {
    const side = b.at(s * 1.917, 0, z, PI * 0.5 * s)
    windowBox(side, 0, -1.483, 0, 0.873)
    side.bar(gold, 0, -0.812, 0.015, 2.094, 0.067, 0.145, 0, 'foil')
    side.bar(gold, 0, -2.188, 0.013, 1.982, 0.092, 0.146, 0, 'foil')
    side.bar(gold, 0, -2.481, 0.019, 1.382, 0.473, 0.119, 0, 'foil')
    plaque(side, '24 · 12', 0, -2.481, 0.083, 1.316, 0.432, 0, 'green')
    for (const dir of [-1, 1]) {
      side.bar(bronze, dir * 0.94, -1.804, 0.035, 0.111, 2.046, 0.137, 0, 'foil')
      side.bar(gold, dir * 0.936, -1.811, 0.098, 0.047, 2.031, 0.066, 0, 'foil')
    }
    const a = b.at(0, 0, z + 1.019 * s, s > 0 ? 0 : PI)
    a.bar(needle, 0, -0.641, 0.13, 4.242, 0.212, 0.072, 0, 'glaze')
    a.bar(gold, 0, -0.761, 0.108, 4.343, 0.084, 0.093, 0, 'foil')
    for (const t of [-1, 1]) windowBox(a, t * 1.146, -1.53, 0.031, 0.818)
    garland(a, [-1.88, -0.741, 0.199], [0, -0.754, 0.194], 0.194, 8)
    garland(a, [0, -0.754, 0.194], [1.88, -0.741, 0.199], 0.191, 8)
    if (s > 0) foliage(a, 0, -1.531, 0.154, 0.83)
  }
}
export function locomotive(b) {
  footplate(b)
  cab(b)
  firebox(b)
  funnel(b)
}
