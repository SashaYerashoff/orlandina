import * as T from 'three'
import { asset, Craft, TAU } from './craft.js'
import { baltic } from './baltic.js'
import { powder, pattern } from './frost.js'
import { sprig } from './taiga.js'
import { beam, crystalWindow, foliage } from './pinewood.js'
import { blanket, garland, gold, needle, snow } from './north.js'
import { outcrop } from './fell.js'
import { lantern } from './embers.js'
import { standard, patch, color, vec } from './shape.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, PI } = Math
const pitch = 0.436,
  ridge = 6.126
const dark = 0x5c291e
const plank = 0xc88045
const warm = 0xd37237

// Fresh, uneven cornices on both gables. A cluster of long, heavy
// icicles usually forms beside a knot in the timber.
function frostEdge(b, y, z, w, seed) {
  const rng = randomSeed(seed)
  const icicle = asset('tapered glass', () =>
    patch(
      8,
      7,
      (u, v) => {
        const a = TAU * u,
          t = v ** 0.62
        const radius = 0.5 * (0.84 * t + 0.16 * t * t) * (0.932 + 0.073 * cos(a * 7) + 0.073 * sin(v * 32.51))
        return [radius * sin(a), v - 1, radius * cos(a), color(0x909bdc).lerp(color(0xffffff), t)]
      },
      false,
      true,
    ),
  )
  const material = asset('thaw', () =>
    standard(0xdaeeff, {
      vertexColors: true,
      metalness: 0.167,
      roughness: 0.188,
      emissive: 0x4168b3,
      emissiveIntensity: 0.326,
    }),
  )
  const n = Math.ceil(w * 1.67)
  for (let j = 0; j < n; j++) {
    const u = w * ((j + 0.5) / n - 0.5)
    const h = 0.173 + rng() * 0.344
    b.put('berry', 0xf3f7ff, u, y + 0.049, z, (w / n) * 1.576, h, 0.392, 0, powder())
    const m = Math.floor(rng() * 4)
    for (let i = 0; i < m; i++) {
      const size = 0.148 + 0.616 * rng() ** 2
      const width = 0.063 + size * 0.088
      b.put(
        icicle,
        0xffffff,
        u + 0.131 * (i - m * 0.5),
        y + 0.061,
        z + 0.084 + rng() * 0.042,
        width,
        size,
        width,
        [0, 0.1, pitch],
        material,
        false,
      )
    }
  }
}

function upperStructure(frame, f) {
  const { w, d, index } = f
  const b = new Craft(frame.node)
  b.node.userData.eaves = 'hall'
  const pine = baltic('pine')
  beam(b, 0, ridge - 0.312, 0, d + 1.516, 0.514, 0x964826, PI / 2)
  const reach = w / 2 + 1.114
  const run = reach / cos(pitch)
  for (const s of [-1, 1]) {
    const a = b
      .at(0, ridge, 0, s === 1 ? 0 : PI)
      .tilt(0, -pitch)
      .at(run * 0.5, 0, 0)
    a.bar(dark, 0, 0, 0, run, 0.278, d + 1.386, 0, pine)
    for (let j = -5; j <= 5; j++) {
      const z = ((d + 1.334) * j) / 11
      a.bar(j % 3 ? 0x94532e : 0xa46038, 0, -0.139, z, run + 0.041, 0.076, (d + 1.329) / 11 - 0.011, 0, pine)
    }
    for (let j = -2; j <= 2; j++) {
      const z = (d + 0.482) * j * 0.25
      a.bar(dark, 0, -0.243, z, run, 0.298, 0.196, 0, pine)
    }
    a.bar(0xa15a37, run * 0.5 - 0.031, -0.084, 0, d + 1.496, 0.332, 0.192, PI / 2, pine)
    blanket(a, -0.087, 0.327, 0, run * 1.1, 0.633, d + 1.814, 0, 0xf5faff, 0.159)
    for (const dir of [-1, 1]) {
      const z = dir * (d / 2 + 0.707)
      a.bar(warm, 0, -0.056, z, run + 0.051, 0.406, 0.224, 0, pine)
      a.bar(0x692514, 0, -0.177, z + dir * 0.09, run + 0.031, 0.091, 0.119, 0, pine)
      if (dir === s) frostEdge(a, 0.201, z + 0.11 * s, run, index * 3174 + s * 161)
    }
    // Deep triangular gables leave plenty of headroom under the ridge.
    const wall = b.at(0, 0, (s * d) / 2)
    for (let i = 0; i < 5; i++) {
      const y = 4.147 + 0.349 * i
      const span = ((ridge - y - 0.163) * 2) / Math.tan(pitch)
      beam(wall, 0, y, 0, span, 0.401, i % 2 ? plank : warm)
    }
    wall.bar(dark, 0, 4.027, 0, w + 0.922, 0.361, 0.532, 0, pine)
    wall.bar(0xc78244, 0, 4.063, 0.284, w + 0.966, 0.162, 0.13, 0, pine)
    wall.bar(plank, 0, 4.885, 0.209, 1.614, 0.257, 0.174, [0, 0, PI / 2], pine)
    for (const dir of [-1, 1]) {
      wall.post(0xb36234, [dir * 0.16, 4.184, 0.242], [dir * 1.367, 5.029, 0.242], 0.153, pine, true)
    }
    if (s > 0) foliage(wall, 0, 4.758, 0.384, 1.282)
    if (s > 0) continue
    for (let j = -1; j < 2; j++) {
      const x = (w * j) / 3
      garland(wall, [x - w / 6, 3.966, 0.264], [x + w / 6, 3.966, 0.264], 0.339, 8)
    }
  }
  const chimney = b.at(-w * 0.372, 0, -d * 0.231)
  for (let j = 0; j < 7; j++) {
    chimney.box(j % 2 ? 0x9b624e : 0x946454, 0, 4.855 + 0.278 * j, 0, 0.961, 0.319, 0.917, 0, 'stone')
  }
  chimney.box(0x5b4253, 0, 6.657, 0, 1.121, 0.224, 1.087, 0, 'stone')
  chimney.box(0x211727, 0, 6.778, 0, 0.764, 0.043, 0.724, 0, 'stone')
  for (const s of [-1, 1]) {
    blanket(chimney, 0, 6.802, s * 0.461, 1.199, 0.204, 0.331, 0, snow, 0.36)
    blanket(chimney, 0.477 * s, 6.813, 0, 0.286, 0.159, 0.913, 0, snow, 0.36)
  }
  b.bake()
}

function doorway(frame, f, s) {
  const { w, d } = f
  const b = new Craft(frame.node, 0, 0, (s * d) / 2)
  b.node.userData.eaves = 'gate'
  const pine = baltic('pine')
  const inner = w * 0.349
  const reach = w / 2 - inner + 0.449
  for (const sign of [-1, 1]) {
    const u = sign * (inner + reach * 0.5)
    for (let j = 0; j < 11; j++) {
      const y = 0.171 + j * 0.353
      beam(b, u, y, 0, reach + 0.031 * (j % 3), 0.403, j % 2 ? 0x9a4422 : 0xb45b2e)
    }
    b.bar(0xb46132, inner * sign, 1.914, 0, 4.053, 0.258, 0.586, [0, 0, PI / 2], pine)
    b.bar(dark, (inner - 0.087) * sign, 1.909, 0.287, 4.021, 0.096, 0.112, [0, 0, PI / 2], pine)
    for (let k = 0; k < 2; k++) {
      const y = k ? 3.538 : 0.412
      b.bar(0x442123, inner * sign, y, 0, 0.316, 0.231, 0.661, 0, 'bronze')
      b.bar(gold, inner * sign, y + 0.072, 0, 0.334, 0.036, 0.676, 0, 'foil')
      for (const j of [-1, 1])
        b.put('berry', gold, inner * sign + j * 0.086, y - 0.028, 0.336, 0.062, 0.063, 0.029, 0, 'foil')
    }
    if (s > 0) {
      const point = b.at(u, 2.273, 0.334)
      foliage(point, 0, 0, 0, 1.158)
      for (let i = 0; i < 3; i++)
        for (let j = i; j < 4; j++) {
          const x = (i * 0.5 + j - i - 1.5) * 0.367
          beam(
            b,
            u + x,
            0.151 + 0.299 * i,
            0.449,
            0.923 + 0.019 * j,
            0.362,
            j % 2 ? 0x904119 : 0xb9693a,
            PI / 2,
          )
        }
      b.bar(0x74361d, u, -0.084, 0.384, 1.587, 0.187, 1.14, 0, pine)
      for (const q of [-1, 1]) {
        b.post(0x5c2f26, [u + 0.481 * q, -0.76, -0.069], [u + 0.481 * q, -0.143, 0.824], 0.164, pine, true)
        b.bar(0x27172a, u + 0.698 * q, 0.156, 0.53, 0.096, 0.466, 0.083, 0, 'bronze')
      }
      blanket(b, u, 0.891, 0.516, 1.447, 0.263, 0.942, 0, snow, 0.62)
    }
  }
  b.bake()
}

function saunaBench(a) {
  const pine = baltic('pine')
  for (let j = 0; j < 2; j++) {
    const z = 0.874 - j * 0.486
    const h = 0.434 + j * 0.377
    a.bar(0x6a2819, 0, h - 0.136, z, 3.494, 0.178, 0.537, 0, pine)
    for (let k = -1; k <= 1; k++) a.bar(0xd89655, 0, h, z + 0.19 * k, 3.522, 0.116, 0.176, 0, pine)
    for (const s of [-1, 1]) a.bar(0x985830, s * 1.569, h * 0.478, z, 0.169, h, 0.331, 0, pine)
  }
  // Bucket and a long-handled wooden dipper.
  const b = a.at(0.684, 0.876, 0.673)
  b.put('pot', 0x94562c, 0, 0.251, 0, 0.612, 0.499, 0.616, 0, pine)
  for (let j = 0; j < 13; j++) {
    const q = b.at(0, 0, 0, (TAU * j) / 13)
    q.bar(j % 3 ? 0xbf7836 : 0xe19143, 0, 0.269, 0.274, 0.556, 0.142, 0.043, [0, 0, PI / 2], pine)
  }
  for (const i of [0, 1])
    b.put('hoop', 0x543832, 0, 0.129 + 0.296 * i, 0, 0.661, 0.663, 0.594, [PI / 2, 0, 0], 'bronze')
  b.put('pole', 0x3e444e, 0, 0.508, 0, 0.517, 0.029, 0.517, 0, 'glaze')
  b.put('berry', 0xd38647, 0.096, 0.541, 0, 0.316, 0.151, 0.239, 0, pine)
  b.post(0xe4ae5e, [-0.677, 0.991, 0.011], [0.104, 0.539, 0.006], 0.065, pine)
  for (const v of [-1, 1]) {
    const c = a.at(0.27 * v + 0.962, 3.153, 0.372).tilt(0, v * 0.11)
    c.post(0xbd713c, [0, 0, 0], [0, -0.82, 0.094], 0.067, pine)
    for (let j = -2; j < 3; j++) {
      sprig(c, 0, 0, -0.38, 0.118, 0.377, 0.241, 0.657, [1.34, 0.1, 0.132 * j, 'ZXY'], 0xb9ed60)
    }
    c.put('pole', 0xe8a651, 0, -0.358, 0.029, 0.117, 0.132, 0.118, 0, 'foil')
  }
}

function wall(b, f, s) {
  const { w, d, kind } = f
  const sauna = kind === 'sauna'
  const pine = baltic('pine')
  const wing = new Craft(b.node)
  wing.node.userData.farWall = s
  wing.node.userData.uncut = true
  const x = (w / 2 + 0.128) * s
  const a = wing.at(x, 0, 0, (-s * PI) / 2)
  const logs = sauna ? [0xcb7533, 0xb06634, 0xbc6c3e] : [0xad4f29, 0xb66533, 0x9b4326]
  for (let j = 0; j < 12; j++) {
    beam(a, 0, j * 0.353 + 0.114, 0, d + 0.779 + 0.096 * sin(2.789 * j), 0.422, logs[j % 3])
  }
  for (const v of [-1, 1]) {
    const u = v * d * 0.425
    a.bar(dark, u, 2.039, 0.213, 4.159, 0.251, 0.277, [0, 0, PI / 2], pine)
    a.bar(0x442123, u, 0.318, 0.213, 0.326, 0.162, 0.33, 0, 'bronze')
    if (s > 0 || v === -1) crystalWindow(a, v * d * 0.247, 1.974, 0.214, 1.112)
  }
  if (s < 0 && f.index !== 8) a.bar(0x57272a, d * 0.233, 2.039, 0.213, 2.398, 4.104, 0.156, 0, 'stone')
  if (sauna && s > 0) saunaBench(a.at(-0.947, 0, 0))
  else foliage(a, 0, 2.471, 0.271, 1.371)
  for (let j = -1; j < 2; j++) {
    const u = (d * j) / 3
    garland(a, [u - d / 6, 3.811, 0.316], [u + d / 6, 3.811, 0.316], 0.37, 7)
  }
  for (let j = 0; j < 9; j++) {
    const u = d * ((j + 0.5) / 9 - 0.5)
    sprig(a, 0, u, 3.743, 0.346, 0.619, 0.319, 0.936, [-1.4, 0, -1.47 + 0.314 * sin(2.781 * j), 'ZXY'])
    if (j % 2) sprig(a, 3, u, 3.79, 0.366, 0.601, 0.326, 0.671, [1.257, 0, 0.14 * j, 'ZXY'])
  }
  wing.bake()
}

function rug(b, f) {
  const sauna = f.kind === 'sauna'
  const w = f.w * 0.365,
    d = f.d * 0.649
  const pine = baltic('pine')
  const edge = sauna ? 0xb57044 : 0x80172d
  b.box(edge, 0, -0.006, 0.257, w, 0.027, d, 0, 'velvet')
  if (sauna) {
    const n = 28
    for (let i = 0; i < n; i++) {
      const z = ((i + 0.5 - n / 2) * d) / n + 0.257
      b.bar(i % 3 === 0 ? 0xc17a38 : 0xdc9853, 0, 0.006, z, w - 0.027, 0.012, d / n - 0.012, 0, pine)
    }
  } else {
    b.put(
      'paper',
      0xfff6ea,
      0,
      0.008,
      0.257,
      w - 0.024,
      d - 0.021,
      1,
      [-PI / 2, 0, 0],
      pattern(3, true),
      false,
    )
    for (const s of [-1, 1])
      for (let i = 0; i < 39; i++) {
        const x = w * ((i + 0.5) / 39 - 0.5)
        b.bar(
          0xe5ca9e,
          x,
          0.008,
          0.257 + s * (d / 2 + 0.048),
          0.039,
          0.016,
          0.147 + 0.018 * cos(1.34 * i),
          sin(i * 3.13) * 0.119,
          'velvet',
        )
      }
  }
}

export function cabin(b, f, frame) {
  const { w, d, kind, index } = f
  const sauna = kind === 'sauna'
  const rng = randomSeed(97461 + index)
  rug(b, f)
  upperStructure(frame, f)
  for (const s of [-1, 1]) {
    doorway(frame, f, s)
    wall(frame, f, s)
    for (let j = 0; j < 4; j++) {
      const z = d * ((j + 0.5) / 4 - 0.5)
      outcrop(
        b,
        s * (w / 2 + 1.196),
        -0.98,
        z,
        2.105 + rng() * 0.297,
        1.633 + rng() * 0.347,
        d / 3.167,
        0.183 * j,
        0x5c465a,
      )
    }
  }
  outcrop(b, 0, -2.576, 0, w * 1.236, 3.291, d * 1.067, 0, 0x64484a)
  // A warm indirect bounce from the candles at right and a much
  // softer overhead wash make a real shelter in the blue night.
  lantern(frame.node, vec(w * 0.368, 2.15, d * 0.204), {
    power: sauna ? 8.689 : 6.875,
    range: 6.414,
    decay: 1.689,
    rise: 0,
    flicker: 0.413,
    tint: 0xffab49,
  })
  lantern(frame.node, vec(0.16, 3.255, 0.14), {
    power: sauna ? 13.837 : 11.692,
    range: 6.863,
    decay: 1.47,
    rise: 0,
    flicker: 0.121,
    tint: 0xffac55,
  })
  lantern(frame.node, vec(-w * 0.24, 2.49, d * 0.489), {
    power: 6.644,
    range: 5.726,
    decay: 1.749,
    rise: 0,
    flicker: 0.321,
    tint: 0xffb661,
  })
}
