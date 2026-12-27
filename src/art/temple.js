import * as T from 'three'
import { winged } from './winged.js'
import { bastet } from './idol.js'
import { baltic } from './baltic.js'
import { oilFire } from './embers.js'
import { drum } from './faience.js'
import { asset, Craft, TAU, turned, halo } from './craft.js'
import { color, group, mesh, patch, standard, sweep, table, vec } from './shape.js'
import { form, line, ink } from '../creatures/common.js'
import { brass, glint } from './props.js'

const { sin, cos, PI } = Math
export const gold = 0xffb937,
  lapis = 0x203879,
  enamel = 0x117d87,
  red = 0xb43e2d,
  sand = 0xdf9952,
  light = 0xf5c277,
  umber = 0x804124,
  deep = 0x472336
export function lotus(b, x, y, z, s = 1, dir = 1) {
  const n = b.at(x, y, z, 0, s)
  for (let i = -2; i <= 2; i++)
    n.ball(i % 2 ? lapis : enamel, i * 0.131, dir * (0.142 - 0.044 * Math.abs(i)), 0, 0.124, 0.451, 0.052, [
      0,
      0,
      -dir * i * 0.584,
    ])
  n.box(gold, 0, -0.061, 0, 0.603, 0.051, 0.058)
  n.put('coin', red, 0, 0, 0.029, 0.153, 0.042, 0.153, [PI / 2, 0, 0])
}
export function cartouche(b, index, x, y, z, size = 1, material = 'foil') {
  const c = b.at(x, y, z, 0, size)
  const tint = material === 'bulb' ? 0xffdf7c : gold
  if (index === 0) {
    c.put('hoop', tint, 0, 0.182, 0, 0.383, 0.489, 0.643, 0, material)
    c.box(tint, 0, -0.212, 0, 0.076, 0.495, 0.069, 0, material)
    c.box(tint, 0, -0.031, 0, 0.574, 0.073, 0.069, 0, material)
  } else if (index === 1) {
    c.put('coin', red, 0, 0, 0.028, 0.48, 0.06, 0.484, [PI / 2, 0, 0], material)
    c.put('hoop', tint, 0, 0, 0.046, 0.567, 0.567, 0.726, 0, material)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU
      c.box(tint, 0.379 * sin(a), 0.379 * cos(a), 0, 0.061, 0.14, 0.08, [0, 0, -a], material)
    }
  } else if (index === 2) {
    const outline = asset('ra', () =>
      sweep(
        [
          [-0.402, 0, 0],
          [-0.186, 0.145, 0],
          [0.019, 0.18, 0],
          [0.256, 0.111, 0],
          [0.45, -0.043, 0],
          [0.221, -0.066, 0],
          [-0.014, -0.161, 0],
          [-0.194, -0.127, 0],
          [-0.402, 0, 0],
        ],
        0.031,
        27,
        8,
      ),
    )
    c.put(outline, tint, 0, 0.091, 0, 1, 1, 1, 0, material)
    c.put('coin', tint, 0, 0.099, 0, 0.284, 0.074, 0.284, [PI / 2, 0, 0], material)
    c.put('coin', deep, 0, 0.099, 0.037, 0.119, 0.041, 0.119, [PI / 2, 0, 0], 'paint')
    line(
      c,
      'horus',
      tint,
      [
        [0.031, -0.04, 0],
        [0.021, -0.231, 0],
        [-0.121, -0.346, 0],
        [-0.239, -0.302, 0],
        [-0.172, -0.212, 0],
      ],
      0.031,
      material,
    )
    c.box(tint, 0.191, -0.156, 0, 0.038, 0.254, 0.042, [0, 0, -0.223], material)
  } else {
    lotus(c, 0, -0.194, 0, 1.194)
    c.box(tint, 0, -0.282, 0, 0.733, 0.072, 0.054, 0, material)
    c.put('coin', tint, 0, 0.357, 0.031, 0.173, 0.066, 0.173, [PI / 2, 0, 0], material)
  }
}
export function sundisk(builder, x, y, z, scale = 1) {
  winged(builder, x, y, z, scale)
}
export function column(builder, x, y, z, size = 1, h = 1, detail = true) {
  const b = builder.at(x, y, z, 0, [size, size * h, size])
  const body = asset('papyrus' + detail, () =>
    turned(
      [
        [0.66, 0],
        [0.672, 0.131],
        [0.641, 0.226],
        [0.587, 0.25],
        [0.513, 0.352],
        [0.501, 0.787],
        [0.433, 3.54],
        [0.461, 3.72],
        [0.516, 3.831],
        [0.61, 4.117],
        [0.726, 4.34],
        [0.721, 4.402],
        [0.54, 4.512],
        [0.532, 4.632],
        [0.012, 4.668],
      ],
      detail ? 24 : 12,
    ),
  )
  const limestone = baltic('ochre')
  const edge = asset('band' + detail, () => new T.CylinderGeometry(0.5, 0.5, 1, detail ? 24 : 12, 1, true))
  b.put(body, light, 0, 0, 0, 1, 1, 1, 0, limestone)
  b.bar(0xdc9853, 0, 4.667, 0, 1.131, 0.217, 1.133, 0, limestone)
  for (const [w, top, dy, col] of [
    [1.223, 0.287, 0.089, gold],
    [1.037, 0.876, 0.041, gold],
    [1.036, 0.441, 0.067, gold],
    [0.995, 1.014, 0.156, red],
    [0.997, 1.162, 0.082, enamel],
    [1.019, 1.259, 0.032, gold],
    [0.956, 2.403, 0.064, gold],
    [0.916, 3.131, 0.252, lapis],
    [0.912, 3.289, 0.056, gold],
    [0.916, 3.464, 0.263, red],
    [0.97, 3.686, 0.122, gold],
    [1.452, 4.361, 0.115, lapis],
    [1.474, 4.421, 0.061, gold],
  ])
    b.put(edge, col, 0, top, 0, w, dy, w, 0, col === gold ? 'foil' : limestone, false)
  if (detail) {
    drum(b, 3, 0.468, 0.868, 0.526, 0.518, 2)
    drum(b, 4, 1.282, 2.372, 0.507, 0.483, 3)
    drum(b, 2, 2.426, 2.997, 0.476, 0.464, 2)
    drum(b, 0, 3.723, 4.356, 0.518, 0.749, 2)
    for (let i = 0; i < 8; i++) {
      const a = b.at(0, 0, 0, (i * TAU) / 8)
      a.bar(0xd69846, 0, 0.142, 0.64, 0.027, 0.161, 0.034, 0, 'foil')
      a.bar(0xce8b47, 0, 4.568, 0.536, 0.034, 0.177, 0.018, 0, 'foil')
      a.put('berry', i % 2 ? 0x0b356c : 0x257982, 0, 3.597, 0.465, 0.091, 0.068, 0.054, 0, 'glaze')
    }
  } else {
    b.put(
      asset('lotus capital', () => new T.CylinderGeometry(0.5, 0.388, 1, 24)),
      enamel,
      0,
      4.067,
      0,
      1.524,
      0.582,
      1.524,
    )
    b.put('pole', lapis, 0, 0.661, 0, 1.038, 0.344, 1.038)
  }
}
export function anubisHead(b, x, y, z, size = 1, tint = sand, angry = false) {
  const a = b.at(x, y, z, 0, size)
  const cheeks = form('bastet', [
    [-0.416, 0.008, 0.031, 0.173],
    [-0.371, 0.14, 0.23, 0.173],
    [-0.277, 0.241, 0.287, 0.107],
    [-0.081, 0.401, 0.349, 0.042],
    [0.047, 0.438, 0.392, -0.008],
    [0.187, 0.387, 0.356, -0.008],
    [0.332, 0.291, 0.282, -0.016],
    [0.386, 0.166, 0.188, -0.029],
    [0.417, 0.007, 0.014, -0.01],
  ])
  a.put(cheeks, tint, 0, 0, 0, 1, 1, 1, 0, 'stone')
  for (const s of [-1, 1]) {
    const ear = form('bastet ear', [
      [-0.197, 0.029, 0.025],
      [0, 0.216, 0.113],
      [0.199, 0.204, 0.085],
      [0.426, 0.136, 0.075],
      [0.66, 0.018, 0.012],
      [0.671, 0.003, 0.001],
    ])
    a.put(ear, tint, s * 0.299, 0.092, 0.043, 1, 1, 1, [-0.139, 0, -s * 0.56], 'stone')
    a.put(ear, gold, s * 0.336, 0.147, 0.117, 0.764, 0.811, 0.686, [-0.089, 0, -s * 0.56], 'foil')
    a.ball(0x161b31, s * 0.211, 0.03, 0.337, 0.304, 0.13, 0.042, [0, s * 0.457, s * 0.363], 'glaze')
    a.ball(
      angry ? 0xff6342 : 0x5ab6cf,
      s * 0.191,
      0.024,
      0.369,
      0.223,
      0.071,
      0.036,
      [0, s * 0.457, s * 0.36],
      angry ? 'bulb' : 'glaze',
    )
    a.ball(ink, s * 0.181, 0.034, 0.389, 0.036, 0.083, 0.012)
    a.ball(lapis, s * 0.227, 0.101, 0.329, 0.284, 0.029, 0.044, [0, s * 0.45, s * 0.442])
    a.ball(tint, s * 0.1, -0.221, 0.362, 0.217, 0.191, 0.144, 0, 'stone')
  }
  a.put('sprig', 0x94392d, 0, -0.177, 0.431, 0.118, 0.089, 0.059, [PI, 0, 0])
  a.put('coin', lapis, 0, 0.282, 0.322, 0.127, 0.064, 0.125, [1.038, 0, 0])
  a.put('coin', gold, 0, 0.488, -0.041, 0.549, 0.116, 0.549, [PI / 2, 0, 0], 'foil')
  a.put('coin', red, 0, 0.493, 0.019, 0.441, 0.034, 0.441, [PI / 2, 0, 0])
}
export function statue(builder, x, y, z, size = 1, angle = 0, tint = sand) {
  bastet(builder, x, y, z, size, angle, tint)
}
export function brazier(b, x, y, z, s = 1) {
  const a = b.at(x, y, z, 0, s)
  const shape = asset('flamebowl', () =>
    turned(
      [
        [0.162, 0],
        [0.213, 0.031],
        [0.176, 0.122],
        [0.051, 0.193],
        [0.069, 0.821],
        [0.132, 0.862],
        [0.207, 0.868],
        [0.337, 0.961],
        [0.41, 1.136],
        [0.369, 1.15],
        [0.321, 1.006],
        [0.101, 0.984],
      ],
      16,
    ),
  )
  a.put(shape, 0x985127, 0, 0, 0, 1, 1, 1, 0, 'bronze')
  a.put('hoop', brass, 0, 1.149, 0, 0.831, 0.831, 0.68, [PI / 2, 0, 0], 'foil')
  a.put('coin', 0xffb218, 0, 1.128, 0, 0.672, 0.048, 0.671, 0, 'bulb')
  a.put('pot', 0x154067, 0, 0.603, 0, 0.172, 0.51, 0.169)
  for (const h of [0.314, 0.407, 0.726, 0.856]) {
    a.put('pole', brass, 0, h, 0, 0.213, 0.053, 0.213, 0, 'foil')
  }
  for (let i = 0; i < 6; i++) {
    const leaf = a.at(0, 0, 0, (i * TAU) / 6)
    leaf.ball(i % 2 ? 0x2d61b1 : 0x138585, 0, 0.992, 0.279, 0.128, 0.294, 0.042, [0.685, 0, 0], 'glaze')
    leaf.put('berry', gold, 0, 0.996, 0.301, 0.076, 0.181, 0.036, [0.685, 0, 0], 'foil')
    leaf.post(brass, [0, 0.236, 0.03], [0, 0.041, 0.271], 0.075, 'bronze')
  }
  oilFire(a, 0, 1.136, 0, 0.915)
}
export function monument(b, x, y, z, size) {
  const ob = b.at(x, y, z, 0, size)
  ob.bar(umber, 0, 0.23, 0, 1.823, 0.463, 1.829, 0, 'stone')
  ob.bar(light, 0, 0.639, 0, 1.576, 0.404, 1.571, 0, 'stone')
  const shape = asset('needle', () =>
    turned(
      [
        [0.836, 0],
        [0.596, 5.6],
      ],
      4,
    ).rotateY(PI / 4),
  )
  ob.put(shape, sand, 0, 0.788, 0, 1, 1, 1, 0, 'stone')
  ob.put(
    asset('pyramidcap', () => new T.ConeGeometry(0.616, 0.948, 4).rotateY(PI / 4)),
    gold,
    0,
    6.835,
    0,
    1,
    1,
    1,
    0,
    'foil',
  )
  for (let i = 0; i < 8; i++) {
    ob.box(lapis, 0, 1.46 + i * 0.611, 0.581 - 0.017 * i, 0.42, 0.417, 0.093, [0, 0, PI / 4])
    ob.box(gold, 0, 1.46 + i * 0.611, 0.603 - 0.017 * i, 0.284, 0.284, 0.093, [0, 0, PI / 4], 'foil')
  }
}
