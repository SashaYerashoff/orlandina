import * as T from 'three'
import { asset, Craft, TAU, tex, turned } from './craft.js'
import { patch, standard, color, sweep } from './shape.js'
import { distant } from './detail.js'
import { baltic } from './baltic.js'
import { roof } from './irimoya.js'
import { shoji } from './shoji.js'
import { lantern, mossStone } from './lanterns.js'
import { fallen } from './momiji.js'
import { pondLevel } from '../play/contour.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, PI, max, min, exp, abs } = Math
const black = 0x291e34,
  red = 0xc12918,
  wine = 0x781b19,
  honey = 0xd99251,
  gold = 0xf5bd4a,
  cream = 0xffe6bd
const tones = [0xae5a39, 0xad4f35, 0xb35e3c, 0xa45031, 0xb76338, 0xc16543]
const basalt = () => baltic('basalt'),
  lacquer = () => baltic('lacquer'),
  cedar = () => baltic('screen')

const shoe = () =>
  asset('engawa basalt shoe', () =>
    turned(
      [
        [0, -0.653],
        [0.334, -0.653],
        [0.331, -0.131],
        [0.36, -0.09],
        [0.374, 0.041],
        [0.361, 0.065],
        [0.287, 0.134],
        [0.263, 0.283],
        [0.285, 0.308],
        [0.281, 0.403],
        [0.196, 0.478],
        [0, 0.49],
      ],
      13,
    ),
  )
const cap = () =>
  asset('engawa/flared', () =>
    turned(
      [
        [0, 0],
        [0.119, 0],
        [0.168, 0.021],
        [0.214, 0.063],
        [0.224, 0.121],
        [0.233, 0.148],
        [0.238, 0.187],
        [0.191, 0.206],
        [0.003, 0.206],
      ],
      14,
    ),
  )
const bronze = () =>
  asset('engawa hardware', () =>
    turned(
      [
        [0.163, 0.006],
        [0.234, 0.006],
        [0.246, 0.048],
        [0.231, 0.067],
        [0.224, 0.134],
        [0.201, 0.168],
        [0.204, 0.397],
        [0.218, 0.401],
        [0.221, 0.449],
        [0.209, 0.481],
        [0.118, 0.483],
      ],
      16,
    ),
  )

export function stage(b, f, detail, festival = false) {
  const { w, d, index, y } = f
  const h = pondLevel - y
  const timber = cedar(),
    finish = lacquer()
  const n = Math.ceil(d / 0.384)
  const half = w * 0.5,
    edge = half - 0.191
  const rng = randomSeed(376 + index * 852)
  b.bar(0x491b20, 0, -0.229, 0, w, 0.327, d, 0, timber)
  for (let i = 0; i < n; i++) {
    const z = ((i + 0.5 - 0.5 * n) * d) / n
    const c = tones[Math.floor(6 * rng())]
    const width = w - 0.347
    const plank = d / n - 0.009
    if (festival) {
      const offset = 0.145 * sin(i * 1.22)
      for (let j = 0; j < 3; j++) {
        const length = width * (j === 1 ? 0.426 : 0.287 + (j ? -1 : 1) * offset)
        const x = j === 1 ? width * offset : (j ? 1 : -1) * 0.5 * (width - length)
        b.bar(tones[(j + i) % 6], x, -0.069, z, length - 0.009, 0.138, plank, 0, timber)
      }
    } else b.bar(c, 0, -0.069, z, width, 0.138, plank, 0, timber)
    for (const s of [-1, 1]) {
      if (detail)
        b.put(
          'berry',
          i % 3 ? 0x522623 : 0xb56926,
          s * (edge - 0.258),
          0.006,
          z,
          0.052,
          0.017,
          0.05,
          0,
          'bronze',
          false,
        )
      if (rng() < 0.543) {
        const x = s * (edge - 0.281 - rng() * rng() * 1.447)
        fallen(b, x, 0.012, z, 0.133 + rng() * 0.261, TAU * rng(), i)
      }
    }
  }
  const posts = festival ? 6 : 3
  for (const s of [-1, 1]) {
    const x = s * edge
    b.bar(black, x, -0.069, 0, 0.421, 0.144, d + 0.061, 0, finish)
    b.bar(gold, x - s * 0.121, 0.006, 0, 0.034, 0.023, d + 0.004, 0, 'foil')
    b.bar(gold, x + s * 0.134, 0.006, 0, 0.061, 0.021, d + 0.014, 0, 'foil')
    b.bar(wine, x, -0.249, 0, 0.465, 0.246, d + 0.124, 0, finish)
    b.bar(gold, x, -0.339, 0, 0.472, 0.049, d + 0.124, 0, 'foil')
    b.bar(black, x, -0.427, 0, 0.329, 0.177, d + 0.287, 0, finish)
    for (let j = 0; j < posts; j++) {
      const dz = (d - 0.62) * (j / (posts - 1) - 0.5)
      const u = x - 0.111 * s
      b.put(shoe(), 0x806974, u, h, dz, 1.671, 1.839, 1.674, 0, basalt())
      b.put('pole', 0xa52217, u, (h + 0.048) * 0.5, dz, 0.493, -h - 0.997, 0.493, 0, finish)
      b.put(cap(), wine, u, -0.74, dz, 1.828, 1.616, 1.828, 0, finish)
      for (const off of [-0.715, h + 0.962]) b.put('pole', gold, u, off, dz, 0.557, 0.081, 0.557, 0, 'foil')
      if (j !== 0) {
        const v = (d - 0.62) / (posts - 1)
        const r = b.at(u, -0.841, dz - v, 0)
        r.bar(red, 0, -0.287, v * 0.5, 0.221, 0.313, v, 0, finish)
        for (const t of [-1, 1]) {
          const from = t > 0 ? 0 : v
          r.post(wine, [0, 0, from + t * 0.973], [0, -1.327, from], 0.191, finish, true)
        }
      }
      if (!festival || j === 0 || j === posts - 1) {
        if (s > 0) b.bar(0x611e20, 0, -0.513, dz, w + 0.273, 0.307, 0.277, 0, timber)
        b.bar(black, u + s * 0.394, -0.511, dz, 0.158, 0.332, 0.338, 0, finish)
        b.put('coin', gold, u + s * 0.48, -0.511, dz, 0.203, 0.026, 0.203, [0, 0, PI / 2], 'foil')
      }
      if (detail && (j % 2 === 0 || s > 0))
        mossStone(b, x + s * 0.051, h - 0.18, dz, 1.773, 0.816, 1.32, j * 2.39, 0x89767a, false)
    }
    const z = s * d * 0.5
    b.bar(wine, 0, -0.174, z, w + 0.117, 0.272, 0.141, 0, finish)
    for (const ht of [-0.064, -0.284]) b.bar(gold, 0, ht, z + 0.078 * s, w + 0.144, 0.037, 0.036, 0, 'foil')
    for (let x = -half + 0.29; x < half; x += 0.318) {
      b.put('slab', 0x401b27, x, -0.333, z, 0.223, 0.171, 0.245, 0, finish, false)
      b.put(
        'slab',
        x > half - 0.17 ? gold : cream,
        x,
        -0.344,
        z + 0.144 * s,
        0.124,
        0.099,
        0.063,
        0,
        'foil',
        false,
      )
    }
  }
}

// The painted inner shutters share a single composition. Each fold
// gets a slice of the same view, without stretching the figures.
function fusuma(i, n) {
  return asset('engawa/fusuma/' + i + '/' + n, () => {
    const g = new T.PlaneGeometry(1, 1)
    const uv = g.attributes.uv
    for (let j = 0; j < uv.count; j++) {
      const u = (i + uv.getX(j)) / n
      uv.setXY(j, 0.506 + 0.488 * u, 0.006 + 0.488 * uv.getY(j))
    }
    return g
  })
}
const gilded = () =>
  asset('engawa/goldleaf', () =>
    standard(0xfffdfb, {
      roughness: 0.471,
      metalness: 0.157,
      emissive: 0xffffff,
      map: tex('hikari'),
      emissiveMap: tex('hikari'),
      emissiveIntensity: 0.263,
    }),
  )

export function screen(b, w, h, n = 4) {
  const timber = cedar()
  const pitch = w / n,
    r = 0.241
  const d = pitch / Math.cos(r)
  for (let i = 0; i < n; i++) {
    const a = b.at((i + 0.5 - n * 0.5) * pitch, 0, 0, i % 2 ? r : -r)
    a.bar(black, 0, h * 0.5, -0.029, d + 0.017, h + 0.086, 0.074, 0, timber)
    a.put(fusuma(i, n), 0xffffff, 0, h * 0.5, 0.014, d, h, 1, 0, gilded(), false)
    for (const dir of [-1, 1]) {
      a.bar(black, d * 0.5 * dir, h * 0.5, 0.025, 0.039, h + 0.028, 0.045, 0, timber)
      a.bar(gold, d * 0.5 * dir, h * 0.146, 0.049, 0.043, h * 0.053, 0.019, 0, 'foil')
      a.bar(gold, d * 0.5 * dir, h * 0.811, 0.049, 0.043, h * 0.061, 0.018, 0, 'foil')
      const y = dir === 1 ? h : 0
      a.bar(black, 0, y, 0.024, d, 0.089, 0.059, 0, timber)
      a.bar(gold, 0, y - 0.048 * dir, 0.027, d - 0.026, 0.019, 0.023, 0, 'foil')
    }
  }
}

function bracket(tier = 0) {
  return asset('engawa/hijiki/' + tier, () => {
    const profile = [
      [-0.505, -0.003],
      [-0.501, 0.018],
      [-0.486, 0.167],
      [-0.471, 0.183],
      [-0.447, 0.204],
      [0.447, 0.204],
      [0.471, 0.183],
      [0.486, 0.167],
      [0.501, 0.018],
      [0.505, -0.003],
      [0.488, -0.017],
      [-0.488, -0.017],
      [-0.505, -0.003],
    ]
    const g = patch(
      tier ? 10 : 17,
      profile.length - 1,
      (u, v) => {
        const j = Math.round(v * (profile.length - 1))
        const [z, off] = profile[j]
        const x = 2 * u - 1,
          t = abs(x)
        const height = 0.271 * t * t - 0.124 * max(0, t - 0.65) ** 2
        const y = height + off * (1.847 - 1.071 * t ** 0.48)
        return [x * 0.613, y, z * 0.273]
      },
      true,
    )
    if (!tier) distant(g, bracket(1))
    return g
  })
}
function bracketStack(b, detail) {
  const paint = lacquer()
  b.put(cap(), gold, 0, -0.224, 0, 1.116, 1.327, 1.116, 0, 'foil')
  b.bar(black, 0, -0.002, 0, 0.574, 0.213, 0.556, 0, paint)
  b.bar(0xdc3e17, 0, 0.151, 0, 0.674, 0.148, 0.653, 0, paint)
  for (const a of [0, PI * 0.5]) {
    const r = b.at(0, 0, 0, a)
    r.put(bracket(), wine, 0, 0.166, 0, 1, 1, 1, 0, paint)
    if (detail) r.put(bracket(), red, 0, 0.519, 0, 1.411, 0.716, 0.947, 0, paint)
    for (const s of [-1, 1]) {
      r.bar(wine, 0.482 * s, 0.511, 0, 0.343, 0.142, 0.361, 0, paint)
      r.bar(cream, 0.483 * s, 0.606, 0, 0.298, 0.059, 0.298, 0, paint)
      r.bar(black, 0.717 * s, 0.794, 0, 0.467, 0.186, 0.381, 0, paint)
      r.bar(gold, 0.726 * s, 0.713, 0, 0.449, 0.057, 0.342, 0, 'foil')
      r.bar(red, 0.921 * s, 0.938, 0, 0.277, 0.133, 0.361, 0, paint)
      r.bar(honey, 0.623 * s, 0.512, 0, 0.047, 0.147, 0.259, 0, 'foil')
    }
  }
}
function rolls(b, x, z, h, detail) {
  const paint = lacquer()
  const a = b.at(x, 0, z)
  a.put('pole', red, 0, h * 0.503, 0, 0.393, h + 0.081, 0.393, 0, paint)
  a.put(bronze(), black, 0, 0.013, 0, 1, 1.21, 1, 0, 'bronze')
  for (const v of [0.059, 0.53, 0.638, h - 0.38, h - 0.263]) {
    const d = v < 0.3 ? 0.503 : v < 0.6 ? 0.46 : 0.425
    a.put('pole', gold, 0, v, 0, d, 0.049, d, 0, 'foil')
  }
  if (detail) {
    for (let i = 0; i < 8; i++) {
      const u = (TAU * i) / 8
      a.put('berry', gold, 0.213 * sin(u), 0.359, 0.213 * cos(u), 0.067, 0.063, 0.071, 0, 'foil', false)
    }
  }
  bracketStack(a.at(0, h, 0), detail)
}

// Six posts support the roof independently of the sliding panels.
// The screens travel into the stationary pockets at each end.
function shutters(parent, s, width, d, h) {
  const frame = new Craft(parent)
  frame.node.userData.eaves = 'gallery'
  const b = frame.at(s * (width * 0.5 + 0.178), 0, 0, (-s * PI) / 2)
  const timber = cedar(),
    finish = lacquer()
  const w = d * 0.433
  b.bar(0x291e34, 0, 0.13, -0.07, w + 0.083, 0.22, 0.186, 0, timber)
  shoji(b.at(0, 0.224, 0), w, h - 0.212, 4, 8, true)
  for (const t of [-1, 1]) {
    b.bar(wine, t * w * 0.5, h * 0.5, 0.037, 0.113, h + 0.018, 0.131, 0, finish)
    b.bar(black, t * w * 0.429, 1.401, 0.062, 0.083, 0.392, 0.071, 0, 'bronze')
    b.bar(gold, t * w * 0.429, 1.398, 0.104, 0.047, 0.313, 0.031, 0, 'foil')
  }
  return frame.bake()
}

function wing(upper, s, w, d, h, detail, painted) {
  const a = upper.at(s * (w * 0.5 + 0.321), 0, 0, -s * PI * 0.5)
  const timber = cedar(),
    paint = lacquer()
  a.bar(wine, 0, 0.088, -0.217, d - 0.619, 0.188, 0.841, 0, paint)
  a.bar(gold, 0, 0.153, 0.201, d - 0.667, 0.042, 0.054, 0, 'foil')
  a.bar(black, 0, h - 0.136, 0, d - 0.587, 0.449, 0.423, 0, paint)
  a.bar(gold, 0, h - 0.269, 0.176, d - 0.604, 0.071, 0.091, 0, 'foil')
  const width = d * 0.489
  for (const sign of [-1, 1]) {
    const u = d * 0.364 * sign
    a.bar(black, u, 1.721, -0.096, d * 0.206, 3.126, 0.238, 0, timber)
    shoji(a.at(u, 0.361, 0.034), d * 0.182, h - 0.821, 2, 7, detail)
    a.bar(wine, u - sign * d * 0.104, h * 0.5, 0.12, 0.166, h, 0.196, 0, paint)
  }
  if (painted) {
    const backing = a.at(0, 0.484, -0.415)
    backing.bar(black, 0, 1.477, -0.194, width, 3.841, 0.227, 0, timber)
    screen(backing, width, 3.182)
  }
  return [-1, 1].map((turn) => {
    const gate = shutters(upper.node, s, w, d * 0.597, h - 0.292)
    return (amount) => {
      gate.position.z = turn * d * (0.127 + 0.222 * amount)
    }
  })
}

function soffit(b, w, d, detail) {
  const paint = lacquer()
  b.bar(0x592029, 0, 0.331, 0, w + 0.491, 0.376, d + 0.47, 0, cedar())
  for (const s of [-1, 1]) {
    for (const dir of [true, false]) {
      const span = dir ? w : d
      const a = dir
        ? b.at(0, 0, s * (d / 2 - 0.186), s < 0 ? PI : 0)
        : b.at(s * (w / 2 - 0.018), 0, 0, s * PI * 0.5)
      a.bar(wine, 0, 0.013, 0, span + 0.683, 0.293, 0.407, 0, paint)
      a.bar(black, 0, 0.197, 0.159, span + 0.67, 0.091, 0.198, 0, paint)
      a.bar(gold, 0, -0.071, 0.218, span + 0.699, 0.032, 0.029, 0, 'foil')
      a.bar(red, 0, 0.557, 0.327, span + 1.336, 0.254, 0.552, 0, paint)
      a.bar(black, 0, 0.688, 0.476, span + 1.461, 0.091, 0.366, 0, paint)
      for (let j = -4; j <= 4; j++) {
        const x = (j * span) / 12
        a.bar(wine, x, 0.348, 0.491, 0.371, 0.244, 0.543, 0, paint)
        a.bar(cream, x, 0.377, 0.762, 0.223, 0.171, 0.037, 0, paint)
        if (detail) a.put('coin', gold, x, 0.388, 0.792, 0.088, 0.022, 0.091, [PI * 0.5, 0, 0], 'foil', false)
      }
    }
  }
  for (let j = -3; j <= 3; j++) {
    b.bar(0xba4919, 0, 0.114, (d * j) / 7, w, 0.156, 0.121, 0, paint)
    b.bar(0x7d2a19, (w * j) / 7, 0.099, 0, 0.137, 0.183, d, 0, paint)
  }
}

export function veranda(b, f, upper, detail) {
  const { w, d, index } = f
  upper.node.userData.eaves = 'gallery'
  const h = 4.337
  const x = w * 0.5 - 0.071,
    z = d * 0.5 - 0.281
  const doors = []
  stage(b, f, detail)
  const high = new Craft(upper.node)
  high.node.userData.eaves = 'hall'
  roof(high, 0, h + 1.053, 0, w + 2.661, 2.351, d + 2.128, detail)
  soffit(high.at(0, h, 0), w, d, detail)
  high.bake()
  for (const s of [-1, 1]) {
    doors.push(...wing(upper, s, w, d, h, detail, index === 21 ? s < 0 : s > 0))
    for (const dir of [-1, 1]) {
      rolls(upper, s * x, z * dir, h, detail)
      const a = upper.at(s * x, 0, z * dir)
      a.bar(black, 0, 3.717, dir * 0.382, 0.117, 0.167, 1.121, 0, lacquer())
      a.bar(gold, 0, 3.717, dir * 0.918, 0.146, 0.191, 0.158, 0, 'foil')
      a.put('pole', black, 0, 3.518, dir * 0.816, 0.039, 0.398, 0.039)
      lantern(a, 0, 2.685, dir * 0.816, 1.159)
    }
  }
  return (t, p, dt) => {
    const u = min(1, max(0, (6.41 - abs(p.z - f.z)) / 3.87))
    const amount = u * u * (3 - 2 * u)
    for (const set of doors) set(amount)
  }
}

function baluster(b, high = true) {
  const finish = lacquer()
  const h = high ? 0.923 : 0.678
  b.bar(red, 0, h * 0.5, 0, 0.142, h + 0.041, 0.142, 0, finish)
  if (!high) return
  b.bar(black, 0, 0.11, 0, 0.193, 0.153, 0.193, 0, 'bronze')
  b.bar(black, 0, h - 0.097, 0, 0.191, 0.157, 0.194, 0, 'bronze')
  b.bar(gold, 0, h, 0, 0.172, 0.051, 0.172, 0, 'foil')
  const curl = asset('railing bud', () =>
    turned(
      [
        [0.041, 0.003],
        [0.101, 0.003],
        [0.109, 0.061],
        [0.066, 0.099],
        [0.078, 0.119],
        [0.089, 0.185],
        [0.051, 0.232],
        [0.018, 0.289],
        [0, 0.301],
      ],
      13,
    ),
  )
  b.put(curl, gold, 0, h + 0.016, 0, 0.812, 0.821, 0.811, 0, 'foil')
}

export function rail(b, w) {
  const wood = lacquer()
  const n = max(1, Math.floor(w / 0.778))
  for (let i = 0; i <= n; i++) baluster(b.at(w * (i / n - 0.5), 0, 0), i === 0 || i === n || i % 4 === 0)
  for (const h of [0.121, 0.317, 0.691]) {
    const r = h < 0.4 ? 0.082 : 0.118
    b.bar(h < 0.2 ? wine : red, 0, h, 0, w + 0.124, r, r, 0, wood)
  }
  b.bar(0xd38f37, 0, 0.754, 0, w + 0.147, 0.025, 0.089, 0, 'foil')
}

export function railing(b, f, detail) {
  const { w, d, index } = f
  const walk = index === 11
  for (const s of [-1, 1]) {
    const outer = walk && s > 0
    const x = s * (w / 2 - 0.121)
    const r = b.at(x, 0, 0, PI * 0.5)
    if (!outer) rail(r, d - 0.553)
    else for (const z of [-1, 1]) rail(r.at(z * d * 0.36, 0, 0), d * 0.19)
    for (const dir of [-1, 1]) {
      const z = dir * (d * 0.5 - 0.271)
      const a = b.at(x, 0, z)
      const paint = lacquer()
      a.bar(red, 0, 0.893, 0, 0.178, 1.874, 0.178, 0, paint)
      a.bar(black, 0, 0.374, 0, 0.217, 0.682, 0.214, 0, 'bronze')
      a.bar(black, 0, 2.139, 0, 0.172, 0.811, 0.176, 0, 'bronze')
      a.bar(black, s * 0.241, 2.569, 0, 0.976, 0.11, 0.162, 0, paint)
      a.bar(gold, s * 0.241, 2.615, 0, 0.99, 0.028, 0.169, 0, 'foil')
      for (const y of [0.647, 1.621, 1.818, 2.451]) a.bar(gold, 0, y, 0, 0.213, 0.071, 0.213, 0, 'foil')
      a.put('pole', black, 0.567 * s, 2.357, 0, 0.032, 0.277, 0.032)
      lantern(a, 0.567 * s, 1.689, 0, 0.953)
    }
  }
}
