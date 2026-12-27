import * as T from 'three'
import { distant } from './detail.js'
import { asset, TAU } from './craft.js'
import { foliage, leaves } from './canopy.js'
import { baltic } from './baltic.js'
import { color, patch, standard, sweep, vec } from './shape.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, PI, abs } = Math
export const scarlet = [0xd9121b, 0xcb2024, 0x97102a, 0xe83919, 0xf84410, 0xff6821, 0xed3920, 0xffb323]

// Seven unequally long lobes extend from a raised petiole. The serrated
// outline dips between veins, leaving a gentle fold across each lobe.
export function mapleLeaf(full = true) {
  return asset('momiji/leaf' + full, () => {
    const p = [0, 0.074, -0.068],
      idx = [],
      rgb = [1.193, 1.083, 0.372]
    const profile = full
      ? [
          [-0.5, 0.276],
          [-0.385, 0.482],
          [-0.432, 0.529],
          [-0.292, 0.548],
          [-0.377, 0.712],
          [-0.203, 0.673],
          [-0.184, 0.801],
          [0, 1.02],
          [0.161, 0.762],
          [0.286, 0.834],
          [0.219, 0.671],
          [0.371, 0.712],
          [0.306, 0.526],
          [0.431, 0.538],
          [0.366, 0.47],
        ]
      : [
          [-0.5, 0.263],
          [-0.287, 0.622],
          [0, 1.018],
          [0.284, 0.687],
        ]
    for (let i = -3; i <= 3; i++) {
      const angle = 0.677 * i
      const span = 0.614 - 0.044 * abs(i) - 0.023 * i * i
      for (const [a, dist] of profile) {
        const step = Math.abs(a) * 2
        const t = angle + a * 0.677
        const r = span * dist
        const x = r * sin(t),
          z = r * cos(t)
        const ambient = 0.713 + dist * 0.173 + 0.316 * (1 - step)
        const drop = 0.035 * step + 0.016 * sin(i * 3.1)
        const y = 0.047 + 0.124 * x * x + 0.056 * cos(t * 3.1) * dist ** 3 - drop
        const last = p.length / 3
        p.push(x, y, z - 0.068)
        rgb.push(ambient, 0.747 * ambient, 0.893 * ambient)
        if (last > 1) idx.push(0, last - 1, last)
      }
    }
    const last = p.length / 3
    p.push(0.028, 0.033, -0.131, -0.027, 0.023, -0.113)
    rgb.push(0.57, 0.633, 0.424, 0.616, 0.538, 0.411)
    idx.push(0, last - 1, last, 0, last, last + 1, 0, last + 1, 1)
    // Convex side of the folded stem remains visible near the gravel.
    p.push(0.051, 0.023, -0.542, 0.033, 0.018, -0.542)
    rgb.push(0.63, 0.761, 0.421, 0.619, 0.718, 0.496)
    idx.push(last, last + 2, last + 1, last + 1, last + 2, last + 3)
    const g = new T.BufferGeometry()
    g.setIndex(idx)
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    g.computeVertexNormals()
    return g
  })
}
const mapleMat = () =>
  asset('acer-blush', () =>
    standard(0xffffff, {
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.718,
      emissive: 0x591705,
      emissiveIntensity: 0.46,
    }),
  )
export function fallen(b, x, y, z, size, angle, i = 2) {
  b.put(
    mapleLeaf(size > 0.271),
    scarlet[abs(i) % scarlet.length],
    x,
    y,
    z,
    size,
    size,
    size,
    angle,
    mapleMat(),
    false,
  )
}

function leafMass(tier = 0) {
  return asset('velvet maple core ' + tier, () => {
    const g = patch(
      [14, 11, 8][tier],
      [9, 7, 5][tier],
      (u, v) => {
        const a = TAU * u,
          t = (v - 0.5) * PI
        const x = cos(a) * cos(t),
          z = sin(a) * cos(t),
          h = sin(t)
        const f = 0.492 * (1 + 0.127 * sin(a * 7 + t) + 0.083 * cos(a * 3 + t * 9))
        const shade = color(0xffe6d3).multiplyScalar(0.726 + 0.361 * h + 0.09 * sin(a * 7 + t))
        return [x * f, 0.176 * h - 0.027 * cos(5.1 * x + z * 2.7), z * f, shade]
      },
      true,
      true,
    )
    const { uv } = g.attributes
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, 0.017 + 0.466 * uv.getX(i), 0.017 + 0.466 * uv.getY(i))
    }
    if (!tier) distant(g, leafMass(1), leafMass(2), true)
    return g
  })
}
const bark = 0x61302b
const autumn = [
  [0xffc48a, 0xffba87, 0xff7c58, 0xffbda1, 0xffe6c1],
  [0xffbbaa, 0xeb868a, 0xff9f9e, 0xffafa8, 0xffe5c4],
  [0xffeed9, 0xffeeb8, 0xffd1ab, 0xffceac, 0xffefb8],
]
const limb = (top, lite = false) =>
  asset('momiji/trunk/' + top + lite, () => {
    const path = top
      ? [
          [0, 0, 0],
          [0.104, 0.191, 0.144],
          [-0.063, 0.523, 0.447],
          [-0.013, 0.598, 0.783],
          [0, 1, 1],
        ]
      : [
          [0, -0.339, 0],
          [0.027, 0.249, -0.021],
          [-0.231, 0.866, 0.119],
          [-0.289, 1.375, 0.224],
          [-0.087, 1.941, 0.226],
          [0.339, 2.426, 0.129],
          [0.146, 3.257, 0.16],
          [0.347, 3.936, -0.046],
        ]
    const g = sweep(
      path,
      (t) => (top ? 0.143 * (1 - t ** 0.735) + 0.027 : 0.393 * (1 - t ** 0.481) + 0.063),
      top ? (lite ? 5 : 11) : lite ? 11 : 21,
      top ? (lite ? 4 : 6) : lite ? 6 : 11,
    )
    return lite ? g : distant(g, limb(top, true))
  })
const hold = () =>
  asset('momiji/root', () =>
    sweep(
      [
        [0, 0.551, 0],
        [0.076, 0.248, 0.251],
        [0.019, 0.087, 0.477],
        [0.084, -0.014, 0.711],
        [0.157, -0.179, 0.966],
      ],
      (t) => 0.17 * (1 - t) + 0.014,
      7,
      6,
    ),
  )
const twig = () =>
  asset('momiji/bough', () =>
    sweep(
      [
        [0, 0, 0],
        [0.039, 0.176, 0.179],
        [-0.009, 0.133, 0.557],
        [0.12, 0.712, 0.713],
        [0.006, 1, 0.983],
      ],
      (t) => 0.071 * (1 - t) + 0.012,
      8,
      5,
    ),
  )

export function maple(builder, x, y, z, size = 1, seed = 1, detail = true) {
  const rng = randomSeed(seed * 391)
  const b = builder
    .at(x, y, z, seed * 1.46, [
      size * (0.924 + 0.181 * cos(seed * 1.87)),
      size * (1 + 0.162 * sin(seed * 7.43)),
      size,
    ])
    .tilt(0.058 * sin(seed), 0.111 * cos(seed * 5.13))
  const jacket = baltic('bark')
  b.put(limb(false), bark, 0, 0, 0, 1, 1, 1, 0, jacket)
  for (let j = 0; j < (detail ? 6 : 4); j++) {
    b.put(
      hold(),
      bark,
      -0.079,
      0.054,
      0,
      0.808 + rng() * 0.457,
      0.874 + rng() * 0.334,
      0.544 + rng() * 0.693,
      j * 2.39996,
      jacket,
      detail,
    )
  }
  const palette = autumn[abs(seed) % 3]
  const mass = leafMass(),
    coat = leaves(true)
  function crown(x, y, z, r, angle, col, high) {
    b.put(mass, col, x, y - 0.007, z, r * 0.822, r * 1.192, r * 0.762, angle, coat, high)
    foliage(
      b,
      2,
      x,
      y,
      z,
      r * 1.231,
      r * 1.237,
      r * 0.988,
      [0.257 * sin(angle), rng() + angle, 0.201 * cos(angle)],
      high,
      col,
    )
  }
  for (let j = 0; j < (detail ? 10 : 7); j++) {
    const a = 2.39996 * j + 0.224 * rng()
    const base =
      j === 0
        ? [0.146, 3.257, 0.16]
        : j % 3 === 0
          ? [-0.289, 1.375, 0.224]
          : j % 3 === 1
            ? [-0.087, 1.941, 0.226]
            : [0.339, 2.426, 0.129]
    const reach = j === 0 ? 0.37 : 1.021 + rng() * 1.126 + (j % 3 === 0 ? 0.542 : 0)
    const height = j === 0 ? 4.21 : 2.462 + 0.463 * (j % 3) + rng() * 0.7
    const px = base[0] + sin(a) * reach,
      pz = base[2] + cos(a) * reach
    b.put(limb(true), bark, ...base, 0.843, height - base[1], reach, a, jacket, detail)
    const scale = 1.583 + 0.639 * rng()
    crown(px, height, pz, scale, a, palette[j % 5], detail)
    if (detail && j % 2) {
      const fork = b.at(...base, a)
      const h = height - base[1]
      const turn = j % 4 === 1 ? -1.251 : 1.512
      fork.put(twig(), bark, -0.052, h * 0.516, reach * 0.448, 0.821, 0.292 * h, 0.841, turn, jacket, false)
      foliage(
        fork,
        2,
        0.831 * sin(turn),
        0.831 * h,
        reach * 0.448 + 0.843 * cos(turn),
        1.447,
        0.921,
        1.028,
        0.45 + turn,
        false,
        palette[(j + 3) % 5],
      )
    }
  }
}
