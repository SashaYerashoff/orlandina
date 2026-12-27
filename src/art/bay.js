import * as T from 'three'
import { asset, Craft, TAU, cord, decal, halo, softSpot, turned } from './craft.js'
import { color, standard, patch, sweep } from './shape.js'
import { honey, walnut, brass, glint, bouquet, herb, trailing } from './props.js'
import { folio } from './bindery.js'
import { cartouche } from './gilding.js'
import { glowingWindow } from './light.js'
import { randomSeed } from '../core/catalog.js'
import { baltic } from './baltic.js'
const { cos, sin, PI, abs, max, min } = Math

function cloth(s) {
  return asset('brocade curtain ' + s, () =>
    patch(
      69,
      47,
      (u, v) => {
        const gather = Math.exp(-((v - 0.589) ** 2) * 54.629)
        const f = 0.17 * abs(u - 0.5) + 0.086 * abs(cos(PI * 6 * u))
        const a = TAU * (u * 5.5 + 0.042 * (1 - gather) * sin(u * 7.218 + v * 6.811))
        const w = 0.842 + 0.765 * Math.pow(1 - v, 1.176) + 0.519 * v ** 4 - 0.47 * gather
        const x = s * (2.831 + 0.565 * gather - 0.37 * (1 - v) ** 3 - w * (u - 0.5))
        const y = 5.644 + 0.047 * sin(13 * u) - (5.567 - f) * v
        const z =
          0.507 + 0.33 * v ** 2 - 0.153 * gather + 0.121 * sin(PI * v) + (0.133 - 0.083 * gather) * cos(a)
        const gold = Math.abs(0.5 - u) > 0.465 || Math.abs(v - 0.949) < 0.005
        const c = color(gold ? 0xffbe53 : 0x992238)
        c.multiplyScalar(0.582 + 0.142 * sin(a) + 0.328 * cos(a) + 0.172 * v + 0.044 * sin(18 * v + 26 * u))
        return [x, y, z, c]
      },
      s > 0,
    ),
  )
}
function drapes(b) {
  const gold = asset('tassel fringe', () =>
    turned(
      [
        [0.018, 0],
        [0.082, -0.037],
        [0.113, -0.117],
        [0.061, -0.171],
        [0.042, -0.213],
        [0.098, -0.344],
        [0.139, -0.493],
        [0.016, -0.471],
      ],
      21,
    ),
  )
  b.post(walnut, [-3.856, 5.691, 0.478], [3.856, 5.691, 0.478], 0.103, 'oak')
  for (const s of [-1, 1]) {
    b.put(
      cloth(s),
      0xffffff,
      0,
      0,
      0,
      1,
      1,
      1,
      0,
      asset('crimson velvet', () =>
        standard(0xffffff, { vertexColors: true, side: T.DoubleSide, roughness: 0.896 }),
      ),
    )
    b.ball(brass, s * 3.905, 5.691, 0.478, 0.34, 0.241, 0.234, 0, 'foil')
    for (let i = 0; i < 7; i++)
      b.put('hoop', brass, s * (1.799 + i * 0.235), 5.678, 0.483, 0.244, 0.24, 0.341, PI * 0.5, 'foil')
    for (let i = -1; i <= 1; i++) {
      const y = 2.49 + 0.043 * i
      cord(
        b.node,
        glint,
        [
          [s * 3.604, y, 0.387],
          [s * 3.467, y - 0.081, 0.633],
          [s * 3.168, y - 0.184, 0.649],
          [s * 3.049, y - 0.121, 0.517],
          [s * 3.161, y - 0.076, 0.361],
        ],
        0.027,
        17,
      )
    }
    b.put(gold, brass, s * 3.174, 2.351, 0.643, 1, 1, 1, 0, 'foil')
    b.ball(glint, s * 3.181, 2.11, 0.641, 0.19, 0.076, 0.193, 0, 'foil')
  }
}
function sunburst(b) {
  const c = 0x9a5333
  const make = (r, w, tint, z) => {
    const points = Array.from({ length: 33 }, (_, i) => [
      r * cos((i * PI) / 32),
      4.791 + r * 0.696 * sin((i * PI) / 32),
      z,
    ])
    cord(b.node, tint, points, w, 46)
  }
  make(2.611, 0.127, walnut, 0.197)
  make(2.613, 0.037, brass, 0.318)
  make(2.493, 0.03, c, 0.196)
  make(0.584, 0.044, c, 0.196)
  for (let j = 1; j < 10; j++) {
    const a = (PI * j) / 10
    b.post(
      c,
      [0.59 * cos(a), 4.79 + 0.41 * sin(a), 0.218],
      [2.617 * cos(a), 4.79 + 1.82 * sin(a), 0.218],
      0.052,
      'oak',
    )
  }
  cartouche(b, 0, 4.918, 0.237, 1.166)
  for (let s = -1; s <= 1; s++) {
    b.bar(walnut, 1.318 * s, 3.126, 0.165, 0.142, 3.301, 0.21)
    b.bar(honey, 1.318 * s, 3.126, 0.274, 0.083, 3.301, 0.051)
  }
  for (let j = 0; j <= 3; j++) {
    b.bar(honey, 0, 1.414 + j * 1.126, 0.252, 5.549, j === 3 ? 0.194 : 0.104, 0.183)
  }
  for (let j = 0; j < 57; j++) {
    const t = (j - 28) / 28
    const y = 4.78 + 1.775 * Math.sqrt(max(0, 1 - t * t))
    b.bar(0x875039, 2.672 * t, (y + 7.019) * 0.5, -0.116, 0.097, 7.019 - y, 0.222)
  }
  for (const s of [-1, 1]) b.bar(walnut, s * 2.636, 3.225, 0.151, 0.22, 4.014, 0.29)
  b.bar(walnut, 0, 1.33, 0.293, 5.921, 0.231, 0.688)
  b.bar(honey, 0, 1.439, 0.286, 6.11, 0.111, 0.861)
}
function consoleTable(b, rnd) {
  for (let side of [-1, 1]) {
    const x = side * 6.367
    const u = b.at(x, 0, 0)
    u.bar(walnut, 0, 1.33, 0.627, 4.517, 2.576, 1.219)
    u.bar(0x953e26, 0, 2.68, 0.632, 4.677, 0.174, 1.352)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const v = u.at(s * 1.087, 0.531 + 0.799 * j, 1.248)
        v.bar(honey, 0, 0, 0, 2.084, 0.716, 0.129)
        v.bar(0x713322, 0, 0, 0.071, 1.871, 0.561, 0.082)
        v.bar(0x8c4c28, 0, 0, 0.132, 1.734, 0.448, 0.097)
        v.ball(brass, 0, 0.032, 0.217, 0.22, 0.142, 0.08, 0, 'foil')
        v.put('ring', brass, 0, -0.071, 0.248, 0.232, 0.228, 0.416, 0, 'foil')
      }
      u.bar(0x5a2a19, 2.215 * s, 1.356, 1.317, 0.123, 2.511, 0.264)
    }
    let y = 2.767
    for (let j = 0; j < 5; j++) {
      const h = 0.126 + rnd() * 0.119
      folio(
        u,
        -0.962 * side,
        y + h * 0.5,
        0.71,
        1.271 - rnd() * 0.19,
        h,
        0.68,
        j % 2 ? 0x165765 : 0x802d22,
        0.134 * side + rnd() * 0.316,
      )
      y += h
    }
    const dye = side > 0 ? 0x3c7581 : 0xac6a46
    const vase = asset('earthen amphora', () =>
      turned(
        [
          [0, 0],
          [0.253, 0.011],
          [0.291, 0.07],
          [0.274, 0.116],
          [0.433, 0.418],
          [0.475, 0.714],
          [0.398, 0.894],
          [0.239, 1.028],
          [0.221, 1.141],
          [0.248, 1.179],
          [0.246, 1.238],
          [0.195, 1.225],
          [0.206, 1.129],
        ],
        27,
      ),
    )
    const pot = u.at(side * 1.111, 2.78, 0.738)
    pot.put(vase, dye, 0, 0, 0, 1, 1, 1, 0, 'glaze')
    pot.put('hoop', glint, 0, 0.709, 0, 0.969, 0.969, 0.418, [PI / 2, 0, 0], 'foil')
    bouquet(pot, 0, 1.139, 0, 1.819, undefined, 317 + side)
    trailing(pot, -0.14, 1.111, 0.189, 0.943, 1.381)
    softSpot(b.node, 6.331, 2.839, x, 0.013, 0.59, 0.757)
  }
}
function cushion(b, x, tilt, shade) {
  const pad = b.at(x, 1.633, 0.931, tilt).tilt(0.234, -0.163 + x * 0.127)
  pad.put('cushion', shade, 0, 0, 0, 0.981, 0.857, 0.416, 0, 'velvet')
  for (const j of [-1, 1]) {
    pad.bar(glint, 0.397 * j, 0, 0.132, 0.029, 0.691, 0.024)
    pad.bar(glint, 0, 0.344 * j, 0.132, 0.801, 0.028, 0.021)
  }
  for (let i = 0; i < 6; i++)
    pad.ball(
      0xebaf56,
      0.102 * cos((i * PI) / 3),
      0.102 * sin((i * PI) / 3),
      0.211,
      0.141,
      0.061,
      0.031,
      [0, 0, (i * PI) / 3],
      'velvet',
    )
  pad.ball(brass, 0, 0, 0.229, 0.115, 0.115, 0.056, 0, 'foil')
}

// The open side of the loft is normally behind the player camera.
// Build its window alcove on demand when the photographer turns around.
export function bay(scene) {
  const b = new Craft(scene, 0, 0, 9.79)
  b.node.rotation.y = PI
  const rnd = randomSeed(1832346)
  const finish = baltic('brick')
  const fill = (l, r, bottom, top) => {
    b.put('slab', 0xbf876d, (l + r) / 2, (bottom + top) / 2, -0.146, r - l, top - bottom, 0.242, 0, 'stone')
    let j = 0
    for (let y = bottom + 0.18; y <= top + 0.174; y += 0.36, j++) {
      let x = l
      while (x < r - 0.041) {
        const w = min(x === l && j % 2 ? 0.433 : 0.859, r - x)
        b.put(
          'block',
          [0x944131, 0x793429, 0xb8573c, 0x9a4532, 0xb67351][Math.floor(rnd() * 5)],
          x + w / 2,
          y,
          0.041,
          w - 0.016,
          0.341,
          0.118,
          0,
          finish,
        )
        x += w
      }
    }
  }
  fill(-11.48, -2.636, 0, 11.86)
  fill(2.636, 11.48, 0, 11.86)
  fill(-2.636, 2.636, 0, 1.296)
  fill(-2.636, 2.636, 6.871, 11.86)
  b.bar(walnut, 0, 0.191, 0.2, 22.94, 0.496, 0.29)
  for (const s of [-1, 1]) {
    b.bar(honey, s * 9.381, 2.864, 0.214, 0.417, 5.767, 0.474)
    b.bar(walnut, s * 3.747, 4.224, 0.208, 0.441, 8.461, 0.396)
    b.post(honey, [s * 9.568, 4.741, 0.135], [0, 9.883, 0.135], 0.343, 'oak', true)
  }
  sunburst(b)
  drapes(b)
  const sky = decal(b.node, 'riga', 19.676, 10.367, 0.483, 3.609, -3.715, { unlit: true })
  sky.material.fog = false
  sky.material.color.setScalar(0.983)
  glowingWindow(b.node, 7.721, 7.13, 0, 3.649, 0.311)
  const bench = b.at(0, 0, 1.129)
  bench.bar(0x65271e, 0, 0.766, 0, 5.113, 0.49, 1.691)
  for (const x of [-2.197, 2.197])
    for (const z of [-0.657, 0.657]) bench.put('pot', walnut, x, 0.299, z, 0.27, 0.711, 0.256, 0, 'oak')
  bench.put('cushion', 0x1e7174, 0, 1.017, 0, 5.351, 0.418, 1.813, 0, 'velvet')
  bench.bar(brass, 0, 0.924, 0.919, 5.176, 0.041, 0.041, 0, 'foil')
  cushion(b, -1.815, -0.213, 0xcb641e)
  cushion(b, 1.691, 0.194, 0x912239)
  cushion(b, 1.144, -0.128, 0xe68838)
  softSpot(b.node, 7.04, 3.681, 0, 0.011, 1.1, 0.717)
  consoleTable(b, rnd)
  for (const s of [-1, 1]) {
    const plant = b.at(3.623 * s, 0, 1.263)
    plant.put('pot', 0x275659, 0, 0.495, 0, 1.125, 0.944, 1.096, 0, 'glaze')
    plant.put('pole', brass, 0, 0.947, 0, 1.217, 0.143, 1.22, 0, 'foil')
    herb(plant, 0, 0.929, 0, 2.064, 26, 6376 + s)
  }
  b.bake()
  b.node.traverse((obj) => {
    obj.castShadow = false
  })
  b.node.visible = false
  return b.node
}
