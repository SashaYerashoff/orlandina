import { asset, TAU, Craft, turned } from './craft.js'
import { color, group, mesh, patch, standard, sweep, vec } from './shape.js'
import { baltic } from './baltic.js'
import { brass, glint, honey, walnut } from './props.js'
import { brickGeometry } from './blocks.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, PI } = Math
const teal = 0x377473,
  copper = 0xc47830,
  bronze = 0xdb9f52,
  midnight = 0x0d3341,
  scarlet = 0xe21737
function rooster(b) {
  const gold = 0xffc15d
  const gild = 'foil'
  const a = b.at(0, 0.154, 0, -0.076)
  a.ball(bronze, 0, 0.489, 0, 1.079, 0.631, 0.324, [0, 0, 0.302], gild)
  a.ball(gold, 0.357, 0.712, 0, 0.487, 0.784, 0.246, [0, 0, -0.321], gild)
  a.ball(gold, 0.469, 1.016, 0, 0.399, 0.346, 0.239, 0, gild)
  a.put('sprig', brass, 0.731, 0.984, 0, 0.136, 0.289, 0.188, [0, 0, -1.601], gild)
  for (let j = 0; j < 3; j++) {
    a.put(
      'sprig',
      copper,
      0.284 + 0.116 * j,
      1.186 + 0.039 * sin(1.31 * j),
      0,
      0.136,
      0.25 - 0.035 * j,
      0.115,
      [0, 0, 0.542 - 0.153 * j],
      gild,
    )
  }
  a.ball(copper, 0.576, 0.831, 0, 0.113, 0.231, 0.137, 0.216, gild)
  for (const s of [-1, 1]) {
    a.ball(midnight, 0.531, 1.042, s * 0.116, 0.073, 0.073, 0.022)
    a.ball(brass, -0.026, 0.523, s * 0.126, 0.712, 0.346, 0.144, [0, 0, 0.164], gild)
    for (let i = 0; i < 5; i++) {
      a.ball(
        gold,
        -0.179 + 0.069 * i,
        0.424 + 0.042 * i,
        s * 0.199,
        0.501 - 0.037 * i,
        0.052,
        0.045,
        [0, 0, 0.056 + i * 0.036],
        gild,
      )
    }
    a.post(copper, [s * 0.157, 0, 0], [s * 0.121, 0.312, 0], 0.063, gild)
    a.bar(glint, s * 0.157 + 0.021, 0.009, 0, 0.198, 0.067, 0.109, 0, gild)
  }
  const quill = asset('vane feather', () =>
    sweep(
      [
        [0, 0, 0],
        [-0.126, 0.238, 0],
        [-0.424, 0.367, 0],
        [-0.633, 0.271, 0],
        [-0.714, 0.043, 0],
        [-0.651, -0.089, 0],
      ],
      (t) => 0.081 - 0.078 * t ** 3,
      16,
      6,
    ),
  )
  for (let i = 0; i < 4; i++)
    a.put(
      quill,
      i % 2 ? copper : gold,
      -0.277,
      0.372 + i * 0.07,
      0.038,
      1,
      0.953,
      1,
      [0, 0, -i * 0.189],
      gild,
    )
}
function vane(b, x, y, z) {
  const base = b.at(x, y, z)
  base.put('pole', midnight, 0, 0.557, 0, 0.084, 1.316, 0.084, 0, 'bronze')
  for (let j = 0; j < 3; j++) {
    base.put(
      'pot',
      j === 1 ? teal : brass,
      0,
      0.073 + j * 0.114,
      0,
      0.517 - j * 0.124,
      0.133,
      0.517 - j * 0.124,
      0,
      'bronze',
    )
  }
  base.ball(glint, 0, 0.451, 0, 0.212, 0.212, 0.212, 0, 'foil')
  for (let j = 0; j < 2; j++) {
    const pin = base.at(0, 0.678, 0, 0.448 + (j * PI) / 2)
    pin.bar(midnight, 0, 0, 0, 1.114, 0.044, 0.042, 0, 'bronze')
    for (let s of [-1, 1])
      pin.put('sprig', brass, 0.574 * s, 0, 0, 0.103, 0.188, 0.139, [0, 0, (-s * PI) / 2], 'foil')
  }
  const a = new Craft(b.node, x, y + 0.842, z)
  a.put('pole', midnight, 0, 0.142, 0, 0.091, 0.268, 0.094, 0, 'bronze')
  a.ball(glint, 0, 0.076, 0, 0.219, 0.219, 0.224, 0, 'foil')
  a.bar(midnight, 0, 0.113, 0, 2.52, 0.083, 0.061, 0, 'bronze')
  a.put('sprig', brass, 1.345, 0.113, 0, 0.36, 0.594, 0.273, [0, 0, -PI / 2], 'foil')
  for (let i = 0; i < 3; i++)
    for (const s of [-1, 1])
      a.bar(teal, -1.292 + 0.117 * i, 0.113 + s * 0.074, 0, 0.086, 0.288, 0.068, [0, 0, 0.879 * s], 'bronze')
  rooster(a)
  return a.bake()
}
function hoard(root, seed) {
  const rng = randomSeed(seed)
  root.ball(0x56352a, 0, 0, 0, 1.788, 0.483, 1.57, 0, 'oak')
  for (let i = 0; i < 95; i++) {
    const angle = i * 2.311
    const r = 0.694 + 0.244 * rng()
    const stick = root.at(
      r * sin(angle),
      0.029 + 0.232 * rng(),
      0.896 * r * cos(angle),
      angle + rng() * 0.526 - 0.267,
    )
    const w = 0.732 + 0.461 * rng(),
      h = 0.043 + 0.024 * rng()
    stick.bar([0x80502b, 0x714029, 0xa6683a, 0xb3764b, 0xcd965b][i % 5], 0, 0, 0, w, h, h, [
      0,
      0,
      rng() * 0.312 - 0.156,
    ])
    if (i % 4 === 0) {
      stick.post(walnut, [0.151, 0, 0], [w * 0.43, 0.093, 0.099], 0.023, 'oak')
      stick.put('leaf', 0x70834a, w * 0.399, 0.132, 0.096, 0.156, 0.246, 0.063, [0, 0.926, -0.711])
    }
  }
  for (const s of [-1, 1]) {
    const a = root.at(0.351 * s, 0.366, 0.116 * s, 1.437 * s, 0.136)
    a.put(
      brickGeometry(),
      s === 1 ? 0x2d99d3 : scarlet,
      0.039,
      0.266,
      0,
      1,
      1,
      1,
      [0.419, 0.28, -0.38],
      'glaze',
    )
  }
  const key = root.at(0.294, 0.376, 0.442, 0.259).tilt(0.396, -0.65)
  key.put('hoop', brass, 0, 0.149, 0, 0.272, 0.272, 0.446, 0, 'foil')
  key.bar(glint, 0, -0.157, 0, 0.061, 0.41, 0.069, 0, 'foil')
  for (let i = 0; i < 2; i++) key.bar(glint, 0.037, -0.331 + i * 0.093, 0, 0.128, 0.052, 0.065, 0, 'foil')
  root.put('hoop', glint, -0.183, 0.403, 0.148, 0.448, 0.448, 0.62, [0.329, -0.751, -0.516], 'foil')
  root.put('sprig', 0x4abec1, -0.169, 0.665, 0.134, 0.21, 0.23, 0.198, [0, -0.467, 0.121], 'glaze')
  root.ball(0xffddb5, -0.043, 0.362, -0.183, 0.336, 0.452, 0.358, [0.677, 0, -0.245], 'glaze')
}
function signal(b, x, z, side) {
  const a = b.at(x, 0, z, 0)
  const post = asset('copper bollard', () =>
    turned(
      [
        [0.24, 0],
        [0.23, 0.124],
        [0.136, 0.178],
        [0.127, 1.176],
        [0.21, 1.253],
        [0.21, 1.313],
        [0.087, 1.374],
        [0.022, 1.669],
      ],
      12,
    ),
  )
  a.put(post, teal, 0, -0.012, 0, 1, 1, 1, 0, 'bronze')
  a.ball(glint, 0, 1.562, 0, 0.206, 0.206, 0.206, 0, 'foil')
  for (const y of [0.146, 0.953, 1.343]) a.put('pole', brass, 0, y, 0, 0.327, 0.072, 0.325, 0, 'foil')
  const cloth = asset('Riga pennant ' + side, () =>
    patch(
      22,
      12,
      (u, v) => {
        const shade = color(v > 0.392 && v < 0.608 ? 0xffeed9 : 0xad2135).multiplyScalar(
          0.934 + 0.081 * cos(u * 17),
        )
        return [
          (u * 1.637 + 0.089) * side,
          1.412 - v * 0.926 * (1 - u * 0.723) - u * 0.399,
          0.153 * sin(10 * u) + v * 0.114 * u,
          shade,
        ]
      },
      side > 0,
    ),
  )
  const mat = asset('flag material', () =>
    standard(0xffffff, { vertexColors: true, side: 2, roughness: 0.921 }),
  )
  const flag = mesh(b.node, cloth, mat, x, 0, z)
  return flag
}
export function watchtower(b, f) {
  const h = f.d * 0.5 - 0.431,
    x = f.w * 0.5 - 0.31
  const rooster = vane(b, x, 2.691, -h)
  const ledge = b.at(-x, 2.691, -h, 0.167)
  ledge.put('pole', teal, 0, 0.048, 0, 1.41, 0.148, 1.41, 0, 'bronze')
  hoard(ledge.at(0, 0.156, 0, 0.088, 1.227), 3993)
  const flags = []
  for (const s of [-1, 1]) {
    flags.push(signal(b, s * (x + 0.433), 0.816, s))
    b.box(teal, s * (x + 0.376), -0.106, 0.817, 0.662, 0.312, 1.107, 0, baltic('patina'))
    b.put('pole', brass, s * (x + 0.376), -0.221, 0.81, 0.717, 0.096, 0.714, 0, 'bronze')
  }
  return (t, p) => {
    const blow = p.gust ?? 0
    rooster.rotation.y = sin(t * 0.712) * 0.631 + 0.174 * sin(t * 2.621) - 0.213 + blow * 0.475
    flags.forEach((v, i) => {
      const sign = i === 0 ? -1 : 1
      v.rotation.y = sign * (sin(t * 3.431 + i) * 0.239 - 0.463 - 0.911 * blow)
      v.rotation.z = sign * (0.141 + 0.127 * sin(5.631 * t) + 0.196 * blow)
    })
  }
}
