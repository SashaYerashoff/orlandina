import * as T from 'three'
import { color, group, mesh, patch, standard, sweep, vec } from '../art/shape.js'
import { asset, Craft, cord, decal, halo, TAU, turned, softSpot } from '../art/craft.js'
import { book, bouquet, brass, glint, honey, herb, trailing, walnut } from '../art/props.js'
import { deciduous, gardenEdge, lawn } from '../art/garden.js'
import { clearView } from '../art/cutaway.js'
import { watchtower } from '../art/roost.js'
import { muse, rosette } from '../art/nouveau.js'
import { dormer } from './dormer.js'
import { washingPoles } from './linen.js'
import { raisedStreet, verge } from './park.js'
import { rigaTram, crossTrack } from './tram.js'
import { glass } from '../art/glass.js'
import { baltic } from '../art/baltic.js'
import { hash, randomSeed } from '../core/catalog.js'
const { cos, sin, PI } = Math
const plaster = [0xf2bc74, 0x68b4ae, 0xe58775, 0x89b2c2, 0xf6d8ad, 0xd99074, 0xb7c888]
const roof = [0xd75a42, 0xc55a40, 0xde765b, 0xe27256, 0xbe4b3b, 0xe48164, 0xd3654f]
const brickHues = [0xbe553a, 0xb14b35, 0xd16f4d, 0x9b4435, 0xb45a3d, 0xa3503c, 0xc45e47]
const lichen = [0x658383, 0x587070, 0x60a299, 0x3e766e, 0x6bad96, 0x7abab1]
const limestone = 0xffdec0,
  white = 0xffeed9,
  damp = 0xc9a98b,
  iron = 0x294351,
  bronze = 0x915c35,
  oxidized = 0x458682
const windowBlues = [0x28516c, 0x395d7e, 0x6c919f, 0x285163, 0x243450]
const pick = (arr, rng) => arr[Math.floor(arr.length * rng())]
function cornice(b, y, w, d, s = 1) {
  b.bar(damp, 0, y - 0.311 * s, 0, w + 0.074 * s, 0.116 * s, d + 0.068 * s, 0, 'stone')
  b.bar(limestone, 0, y - 0.213 * s, 0, w + 0.214 * s, 0.163 * s, d + 0.159 * s, 0, 'stone')
  b.bar(white, 0, y - 0.079 * s, 0, w + 0.345 * s, 0.096 * s, d + 0.298 * s, 0, 'stone')
  b.bar(0xa78874, 0, y - 0.14 * s, 0, w + 0.253 * s, 0.044 * s, d + 0.213 * s, 0, 'stone')
}
function wing(b, x, y, z, size = 1, dir = 1, hue = limestone) {
  const shell = asset('wave', () =>
    sweep(
      [
        [0, 0.18, 0],
        [0.143, 0.174, 0.008],
        [0.537, 0.06, 0.021],
        [0.554, -0.177, 0.053],
        [0.415, -0.25, 0.094],
        [0.29, -0.193, 0.116],
        [0.319, -0.076, 0.134],
      ],
      (t) => 0.115 * (1 - t * 0.58),
      21,
      7,
    ),
  )
  b.put(shell, hue, x, y, z, dir * size, size, size, 0, 'stone')
}
export function mask(b, x, y, z, s = 1) {
  const face = b.at(x, y, z, 0, s)
  face.ball(limestone, 0, 0, 0.043, 0.626, 0.847, 0.426, 0, 'stone')
  face.ball(0xe4c6a9, 0, -0.013, 0.231, 0.111, 0.29, 0.131, 0, 'stone')
  face.ball(0xe2b99b, 0, -0.226, 0.229, 0.191, 0.059, 0.072, 0, 'stone')
  face.put('sprig', limestone, 0, 0.49, 0.068, 0.216, 0.56, 0.25, 0, 'stone')
  for (const d of [-1, 1]) {
    face.ball(0xa38069, d * 0.133, 0.021, 0.236, 0.153, 0.049, 0.043, [0, 0, d * 0.192], 'stone')
    face.ball(white, d * 0.119, 0.089, 0.242, 0.193, 0.068, 0.068, [0, 0, d * 0.13], 'stone')
    face.put('pot', limestone, d * 0.292, -0.12, 0.021, 0.177, 0.826, 0.324, [0, 0, d * 0.045], 'stone')
    wing(face, 0, 0.243, 0.11, 1, d)
    wing(face, d * 0.151, 0.261, 0.031, 1.19, d)
    for (let i = 0; i < 3; i++)
      face.ball(
        limestone,
        d * (0.224 + i * 0.167),
        0.416 - i * 0.072,
        0.073,
        0.164,
        0.391,
        0.17,
        [0, 0, -d * 0.417],
        'stone',
      )
  }
}
function windowFrame(builder, x, y, z, w, h, style, rng, detail) {
  const b = builder.at(x, y, z)
  const light = pick(windowBlues, rng)
  b.bar(0x916a5c, 0, 0, 0.054, w + 0.168, h + 0.144, 0.17, 0, 'stone')
  glass(b, 0, 0, 0.166, w, h, light)
  for (let s of [-1, 1]) {
    b.bar(white, s * (w * 0.5 + 0.022), 0, 0.193, 0.129, h + 0.082, 0.224, 0, 'stone')
    b.bar(white, 0, s * h * 0.5, 0.204, w + 0.241, 0.121, 0.282, 0, 'stone')
  }
  b.bar(white, 0, h * 0.145, 0.216, w, 0.057, 0.086)
  b.bar(white, 0, 0, 0.236, 0.057, h, 0.061)
  if (!detail) return
  b.bar(0xf4ca9f, 0, -h * 0.5 - 0.087, 0.206, w + 0.417, 0.122, 0.436, 0, 'stone')
  if (style === 0 || style === 2) {
    b.bar(limestone, 0, h * 0.5 + 0.124, 0.203, w + 0.467, 0.17, 0.31, 0, 'stone')
    const triangle = asset('balcony arch', () =>
      sweep(
        [
          [-0.823, 0, 0],
          [-0.437, 0.371, 0],
          [0, 0.471, 0],
          [0.437, 0.371, 0],
          [0.823, 0, 0],
        ],
        0.081,
        18,
        8,
      ),
    )
    b.put(triangle, white, 0, h * 0.5 + 0.176, 0.248, w * 0.81, style === 0 ? 1 : 0.5, 1, 0, 'stone')
    b.put('coin', damp, 0, h * 0.5 + 0.296, 0.227, 0.28, 0.159, 0.28, [PI / 2, 0, 0], 'stone')
    b.put('coin', limestone, 0, h * 0.5 + 0.296, 0.288, 0.191, 0.129, 0.19, [PI / 2, 0, 0], 'stone')
  } else {
    b.bar(white, 0, h * 0.5 + 0.097, 0.204, w + 0.445, 0.085, 0.351, 0, 'stone')
    b.bar(0xe9ccaa, 0, h * 0.5 + 0.187, 0.205, w + 0.401, 0.084, 0.257, 0, 'stone')
  }
}
function facade(b, w, h, d, c, seed, detail = true) {
  const rng = randomSeed(seed)
  b.bar(c, 0, -h * 0.5, 0, w, h, d, 0, baltic('lime'))
  cornice(b, 0, w, d)
  const floors = Math.max(1, Math.floor(h / 2.746))
  const count = Math.max(1, Math.round((w - 0.11) / 2.221))
  const unit = (w - 0.62) / count
  const step = h / floors
  for (let j = 0; j < floors; j++) {
    const y = -(j + 0.56) * step
    if (step < 2.091) break
    b.bar(0xe1b68e, 0, -step * (j + 1) + 0.221, 0, w + 0.153, 0.12, d + 0.181, 0, 'stone')
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) * 0.5) * unit
      windowFrame(
        b,
        x,
        y,
        d * 0.5,
        Math.min(unit * 0.562, 1.306),
        Math.min(1.671, step * 0.526),
        seed % 3,
        rng,
        detail && j < 2,
      )
      if (!j && detail && count > 1 && i === 0) mask(b, x, y - 1.397, d * 0.5 + 0.062, 0.803)
    }
  }
  for (const s of [-1, 1]) {
    b.bar(limestone, s * (w * 0.5 - 0.119), -h * 0.5, d * 0.5, 0.22, h, 0.259, 0, 'stone')
    if (detail) {
      for (let i = 0; i < Math.min(17, h / 0.47); i++)
        b.box(
          i % 2 ? damp : limestone,
          s * (w / 2 - 0.121),
          -0.37 - 0.455 * i,
          d / 2 + 0.065,
          i % 2 ? 0.54 : 0.337,
          0.417,
          0.212,
          0,
          'stone',
        )
      b.post(
        oxidized,
        [s * (w * 0.5 - 0.46), -0.176, d * 0.5 + 0.293],
        [s * (w * 0.5 - 0.46), -h, d * 0.5 + 0.293],
        0.092,
        'bronze',
      )
    }
  }
}

function clay() {
  return asset('overlap', () =>
    patch(
      11,
      7,
      (u, v) => {
        const a = PI * u
        const x = u - 0.5
        const lip = Math.min(1, Math.max(0, (v - 5 / 7) * 3.5))
        const t = Math.min(1, (v * 7) / 5)
        const z = t * 1.004 - 0.52 + lip * 0.029 - 0.033 * lip * lip + 0.027 * sin(a) * t * t
        const ridge = sin(a) ** 0.764
        const y =
          0.224 * ridge +
          0.064 * t +
          0.018 * cos(a * 3.0) * sin(a) -
          0.202 * lip ** 2 -
          0.013 * cos(t * 5 + u * 2)
        const occlusion = 0.37 + 0.63 * ridge
        const light = occlusion * (0.587 + 0.413 * Math.min(1, t * 3.47)) * (1 - 0.729 * lip)
        const hue = color(0xffffff).multiplyScalar(light)
        return [x, y, z, hue]
      },
      true,
    ),
  )
}
function tileRoof(b, width, depth, seed, flat = true) {
  const rng = randomSeed(731 + seed)
  const nx = Math.max(4, Math.round(width / 0.441)),
    nz = Math.max(4, Math.round(depth / 0.678))
  const w = width / nx,
    d = depth / nz,
    curve = clay()
  b.bar(0x602630, 0, -0.153, 0, width, 0.16, depth, 0, 'stone')
  const surface = baltic('terracotta')
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const x = (i - (nx - 1) * 0.5) * w,
        z = (j - (nz - 1) * 0.5) * d
      b.put(
        curve,
        pick(roof, rng),
        x,
        -0.066,
        z,
        w * 1.012,
        0.342,
        d * 1.067,
        rng() * 0.032 - 0.016,
        surface,
        false,
      )
    }
  for (const s of [-1, 1]) {
    b.box(0x983925, 0, -0.072, s * depth * 0.5, width + 0.113, 0.164, 0.184, 0, 'stone')
    b.box(0xe78444, 0, -0.012, s * (depth * 0.5 - 0.058), width + 0.12, 0.063, 0.078, 0, 'stone')
    b.box(0x33726d, s * width * 0.497, -0.069, 0, 0.132, 0.212, depth + 0.111, 0, 'bronze')
    if (flat)
      for (let i = 0; i < nx; i++) {
        b.put(
          'pole',
          roof[(i + 2) % 7],
          (i - (nx - 1) * 0.5) * w,
          -0.076,
          s * (depth * 0.5 - 0.062),
          w * 0.634,
          0.244,
          w * 0.634,
          [PI / 2, 0, 0],
          'stone',
        )
      }
  }
}
function brickwork(b, w, h, d, seed) {
  const rng = randomSeed(seed + 211)
  b.bar(0xdeb498, 0, -h * 0.5, 0, w, h, d, 0, 'stone')
  for (let i = 0; i < Math.ceil(h / 0.332); i++) {
    const y = -0.171 - i * 0.332
    for (let s = 0; s < 3; s++) {
      const side = s !== 0
      let u = -(side ? d : w) * 0.5
      const limit = -u
      for (let j = 0; u < limit - 0.055; j++) {
        const size = Math.min(limit - u, i % 2 && j === 0 ? 0.411 : 0.721)
        const centre = u + size * 0.5
        const x = side ? (s === 1 ? -1 : 1) * w * 0.5 : centre
        const z = side ? centre : d * 0.5
        b.box(
          pick(brickHues, rng),
          x,
          y,
          z,
          side ? 0.136 : size - 0.021,
          0.314,
          side ? size - 0.021 : 0.146,
          0,
          baltic('brick'),
        )
        u += size
      }
    }
  }
}
function flue(b, x, y, z, h = 1.53) {
  b.bar(0xbc5e48, x, y + h * 0.468, z, 0.729, h, 0.661, 0, baltic('brick'))
  for (let j = 0; j < 4; j++)
    b.box(j === 3 ? 0xffba83 : 0xda6e4b, x, y + h * (0.12 + j * 0.268), z, 0.763, 0.092, 0.697, 0, 'stone')
  b.box(0x5e3b34, x, y + h, z, 0.847, 0.143, 0.833, 0, 'bronze')
  for (let j of [-1, 1]) {
    b.put('pole', 0xa86847, x + j * 0.172, y + h + 0.276, z, 0.271, 0.451, 0.271, 0, 'stone')
    b.put('pole', 0x563832, x + j * 0.172, y + h + 0.496, z, 0.208, 0.039, 0.208, 0, 'stone')
    b.put('pole', 0x945033, x + j * 0.172, y + h + 0.463, z, 0.31, 0.053, 0.31, 0, 'stone')
  }
}
function spire(b, x, y, z, size) {
  const column = b.at(x, y, z, 0, size)
  const deep = Math.max(2.46, (y + 8.8) / size)
  column.bar(0xedb081, 0, 0.974 - deep * 0.5, 0, 1.764, 1.948 + deep, 1.763, 0, 'stone')
  for (const height of [-1.6, 0.083, 1.741]) {
    column.bar(white, 0, height, 0, 1.867, 0.128, 1.867, 0, 'stone')
    column.bar(0xd38964, 0, height - 0.106, 0, 1.842, 0.089, 1.842, 0, 'stone')
  }
  for (let side = 0; side < 4; side++) {
    const face = column.at(0, 0.881, 0, (side * PI) / 2).at(0, 0, 0.883)
    for (const s of [-1, 1]) {
      face.bar(limestone, s * 0.725, -0.018, 0.043, 0.121, 1.536, 0.113, 0, 'stone')
      face.bar(0x1e4d58, s * 0.218, -1.621, 0.011, 0.278, 1.118, 0.041, 0, 'stone')
    }
    face.put('coin', iron, 0, 0, 0.023, 1.249, 0.063, 1.249, [PI / 2, 0, 0])
    face.put('hoop', brass, 0, 0, 0.067, 1.206, 1.206, 1.164, 0, 'foil')
    for (let i = 0; i < 12; i++) {
      const a = (TAU * i) / 12
      face.bar(
        glint,
        0.481 * sin(a),
        0.481 * cos(a),
        0.078,
        0.041,
        i % 3 ? 0.099 : 0.161,
        0.035,
        [0, 0, -a],
        'foil',
      )
    }
    face.post(white, [0, 0, 0.092], [0.354, 0.206, 0.091], 0.049)
    face.post(white, [0, 0, 0.092], [-0.263, 0.132, 0.092], 0.081)
    face.ball(glint, 0, 0, 0.136, 0.112)
  }
  const dome = asset('cityspire', () =>
    turned(
      [
        [1.27, 0],
        [1.016, 0.134],
        [0.912, 0.284],
        [0.773, 0.739],
        [0.583, 1.073],
        [0.449, 1.329],
        [0.39, 1.639],
        [0.631, 1.818],
        [0.69, 1.857],
        [0.66, 1.924],
        [0.584, 2.001],
        [0.581, 2.721],
        [0.607, 2.821],
        [0.774, 2.874],
        [0.563, 3.043],
        [0.36, 3.531],
        [0.204, 4.14],
        [0.091, 4.916],
        [0.021, 5.63],
      ],
      12,
    ),
  )
  column.put(dome, 0x378280, 0, 1.833, 0, 1, 1, 1, 0, 'bronze')
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU
    column.bar(0x22334b, 0.576 * sin(a), 4.193, 0.576 * cos(a), 0.258, 0.611, 0.057, a, 'paint')
  }
  column.put('pole', brass, 0, 7.631, 0, 0.076, 1.157, 0.076, 0, 'foil')
  column.ball(0xf7cb49, 0, 7.49, 0, 0.33)
  column.box(brass, 0.152, 8.094, 0, 0.657, 0.154, 0.086, -0.19, 'foil')
}

function skylight(b, x, y, z, size) {
  const a = b.at(x, y, z, 0, size)
  a.bar(0xcc6140, 0, 0.666, 0, 1.968, 1.306, 0.937, 0, 'stone')
  windowFrame(a, 0, 0.744, 0.433, 1.17, 1.023, 1, randomSeed(74), false)
  for (const s of [-1, 1]) {
    a.bar(oxidized, s * 0.506, 1.631, 0, 1.459, 0.204, 1.397, [0, 0, -s * 0.594], 'bronze')
    a.bar(white, s * 0.506, 1.532, 0.636, 1.37, 0.132, 0.173, [0, 0, -s * 0.594])
  }
  a.bar(0xa66642, 0, 0.049, 0.708, 1.912, 0.143, 0.414)
  gardenEdge(a, 0, 0.167, 0.683, 0, 4)
}

function bayTower(b, x, y, z, seed) {
  const t = b.at(x, y, z),
    turquoise = baltic('patina')
  const tower = asset('bay-tower', () =>
    turned(
      [
        [0.139, -5.631],
        [0.237, -5.422],
        [0.423, -5.291],
        [0.503, -5.087],
        [0.62, -4.88],
        [0.897, -4.639],
        [0.884, -4.564],
        [0.716, -4.486],
        [0.716, -3.973],
        [0.751, -3.931],
        [0.791, -3.795],
        [0.75, -3.751],
        [0.75, -0.443],
        [0.881, -0.402],
        [0.922, -0.286],
        [0.837, -0.22],
        [0.837, 0.01],
        [0.965, 0.11],
      ],
      10,
    ),
  )
  t.put(tower, 0xffdbac, 0, 0, 0, 1.31, 1, 1.31, PI / 10, baltic('lime'))
  const cupola = asset('copper cupola', () =>
    turned(
      [
        [1.294, 0.099],
        [1.297, 0.213],
        [1.224, 0.317],
        [1.177, 0.542],
        [1.129, 0.808],
        [0.966, 1.073],
        [0.846, 1.221],
        [0.553, 1.383],
        [0.389, 1.483],
        [0.314, 1.572],
        [0.283, 1.684],
        [0.114, 1.791],
        [0.054, 2.284],
      ],
      20,
    ),
  )
  t.put(cupola, 0x679986, 0, 0, 0, 1, 1, 1, 0, turquoise)
  const flute = asset('copper flute', () =>
    sweep(
      [
        [0, 0.133, 1.286],
        [0, 0.292, 1.262],
        [0, 0.724, 1.176],
        [0, 1.084, 0.973],
        [0, 1.336, 0.669],
        [0, 1.573, 0.316],
        [0, 1.772, 0.156],
      ],
      0.029,
      14,
      6,
    ),
  )
  for (let i = 0; i < 10; i++) {
    const a = (TAU * i) / 10
    t.put(flute, 0x88af93, 0, 0, 0, 1, 1, 1, a + PI / 10, turquoise)
    // Only the forward-facing panes can be seen from the courtyard.
    if (i > 2 && i < 8) continue
    const f = t.at(0.943 * sin(a), -2.091, 0.943 * cos(a), a)
    glass(f, 0, 0, 0.001, 0.461, 2.044, windowBlues[(i + seed) % 5])
    for (const s of [-1, 1]) {
      f.bar(white, s * 0.249, 0, 0, 0.068, 2.973, 0.141, 0, 'stone')
      f.bar(white, 0, s * 1.059, 0, 0.512, 0.138, 0.136, 0, 'stone')
      f.bar(0xdcac70, 0, s * 0.939, 0.013, 0.432, 0.048, 0.083, 0, 'bronze')
    }
    rosette(f, 0, -1.318, 0.032, 0.162)
    f.bar(honey, 0, 0.355, 0.013, 0.431, 0.051, 0.056)
  }
  t.put('pole', brass, 0, 2.064, 0, 0.077, 0.69, 0.077, 0, 'foil')
  t.ball(glint, 0, 2.271, 0, 0.228, 0.226, 0.228, 0, 'foil')
}
function veranda(b, w, d, dir, secret, upper) {
  const slate = [0xe9c9ac, 0xeeccab, 0xebd2b0, 0xd8b69b]
  const nx = Math.round(w / 0.571),
    nz = Math.round(d / 0.571)
  const dark = 0x50898b,
    pale = 0xffdbab,
    edge = secret ? 0x477687 : 0x9b6949
  b.bar(0xa5897c, 0, -0.196, 0, w, 0.309, d, 0, 'stone')
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const x = ((i - (nx - 1) * 0.5) * w) / nx,
        z = ((j - (nz - 1) * 0.5) * d) / nz
      const border = i === 0 || j === 0 || i === nx - 1 || j === nz - 1
      const c = border ? ((i + j) % 2 ? dark : edge) : slate[(i * i + 17 * j) % 4]
      b.put('slab', c, x, -0.03, z, w / nx - 0.015, 0.06, d / nz - 0.015, 0, 'stone')
      if (border) {
        b.put('slab', pale, x, 0.002, z, 0.231, 0.008, 0.231, PI / 4, 'stone')
        b.put('slab', edge, x, 0.008, z, 0.111, 0.008, 0.111, PI / 4, 'stone')
      }
    }
  const support = asset('balcony-brace', () =>
    sweep(
      [
        [0, 0, 0],
        [0.104, 0.451, 0],
        [0.249, 0.724, 0],
        [0.517, 0.925, 0],
        [1, 0.992, 0],
      ],
      (t) => 0.081 - 0.053 * sin(t * PI),
      16,
      9,
    ),
  )
  const caster = asset('banister', () =>
    turned(
      [
        [0.111, -0.02],
        [0.111, 0.053],
        [0.073, 0.081],
        [0.102, 0.1],
        [0.081, 0.144],
        [0.042, 0.287],
        [0.056, 0.341],
        [0.086, 0.362],
        [0.09, 0.412],
      ],
      12,
    ),
  )
  for (const s of [-1, 1]) {
    const x = s * (w * 0.5 + 0.039)
    upper.bar(0xedcaac, x, 0.427, 0, 0.196, 0.146, d + 0.213, 0, baltic('lime'))
    upper.bar(0xffedc9, x, 0.494, 0, 0.249, 0.066, d + 0.276, 0, 'stone')
    const n = Math.floor(d / 0.389)
    for (let j = 0; j <= n; j++) {
      const z = (j / n - 0.5) * d
      if (j === 0 || j === n) {
        upper.bar(limestone, x, 0.258, z, 0.243, 0.567, 0.265, 0, 'stone')
        upper.put('pot', 0xbb8b59, x, 0.574, z, 0.197, 0.139, 0.191, 0, 'bronze')
        upper.ball(oxidized, x, 0.681, z, 0.232, 0.24, 0.232, 0, 'bronze')
      } else upper.put(caster, limestone, x, 0, z, 1, 1, 1, 0, 'stone')
    }
    b.bar(0xae886e, 0, -0.143, s * (d * 0.5), w, 0.236, 0.241, 0, 'stone')
    b.bar(0xffe6c6, 0, -0.092, s * (d * 0.5), w + 0.117, 0.104, 0.298, 0, 'stone')
    b.bar(0xc89369, 0, -0.287, s * (d * 0.5), w + 0.153, 0.094, 0.268, 0, 'stone')
    b.put(
      support,
      0xf8c19c,
      dir * (w * 0.5 + 0.212),
      -2.556,
      s * d * 0.372,
      w * 0.925,
      2.262,
      1.94,
      dir > 0 ? PI : 0,
      'stone',
    )
  }
}
function balcony(b, w, d, index, surface, upper) {
  const secret = surface.branchOf !== undefined
  const dir = secret
    ? Math.sign(surface.x)
    : surface.tags.includes('answerR')
      ? -1
      : Math.sign(surface.x) || 1
  veranda(b, w, d, dir, secret, upper)
  const hue = plaster[index % plaster.length]
  const house = new Craft(upper.node)
  house.node.userData.farWall = dir
  const a = house.at(dir * (w * 0.5 + 0.9), 0, 0, (-dir * PI) / 2)
  const wingWidth = 5.847
  const wingAt = dir * (w * 0.5 + 1.236 + wingWidth * 0.5)
  const crown = house.at(wingAt, 4.772, 0)
  facade(crown, wingWidth, 13.69, d - 0.066, hue, index + 247, true)
  ridge(crown, wingWidth, 0, d - 0.073, randomSeed(index + 707), true)
  bayTower(crown, -dir * 0.17 * wingWidth, 0.17, d * 0.5 - 0.028, index)
  facade(a, d, 9, 1.18, hue, index, false)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 10; j++)
      a.box(
        j % 2 ? 0xf9dfb8 : 0xe1b691,
        side * d * 0.5,
        0.221 + j * 0.453,
        0,
        0.172,
        0.434,
        j % 2 ? 1.119 : 1.291,
        0,
        'stone',
      )
    a.bar(0x825c48, side * d * 0.5, 4.708, 0, 0.211, 0.174, 1.637)
  }
  a.bar(white, 0, 4.772, 0, d + 0.49, 0.214, 1.817, 0, 'stone')
  a.bar(hue, 0, 2.36, 0, d, 4.72, 1.2, 0, baltic('lime'))
  for (const v of [-1, 1]) {
    const x = v * d * 0.288
    windowFrame(a, x, 1.785, 0.58, 1.23, 2.333, 0, randomSeed(516 + index), true)
    a.bar(white, v * 0.336, 1.449, 0.66, 0.171, 3.439, 0.198, 0, 'stone')
    a.bar(0x956044, x, 0.46, 0.997, 1.357, 0.319, 0.456)
    a.bar(0xc48756, x, 0.591, 1.004, 1.43, 0.081, 0.528)
    gardenEdge(a, x, 0.592, 1.041, 0, 4)
    if (v < 0) trailing(a, x, 0.653, 1.096, 0.493, 1.092)
  }
  copperDownpipe(a, d * 0.5 - 0.086, 4.762, 0.841, 9.74)
  muse(a, 0, 3.341, 0.726, 0.931)
  for (let i = 0; i < 3; i++) wing(a, -0.045 * i, 3.921 + i * 0.095, 0.69, 1.21, i % 2 ? 1 : -1)
  trailing(a, -d * 0.5 + 0.167, 4.815, 0.397, 0.818, 2.379)
  house.bake()
}

export function cobbles(b, w, d, seed = 12) {
  const n = Math.max(2, Math.round(w / 0.756)),
    m = Math.max(2, Math.round(d / 0.51))
  const rng = randomSeed(seed)
  const paving = [0x867776, 0x918583, 0xa58e87, 0x917d78, 0xb39c89, 0xb2917f, 0x9f907c]
  b.bar(0x564f56, 0, -0.185, 0, w, 0.291, d, 0, 'stone')
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n + (i % 2); j++) {
      let x = ((j - (n - 1 + (i % 2)) * 0.5) * w) / n
      const half = i % 2 && (j === 0 || j === n)
      if (half) x += ((Math.sign(-x) * w) / n) * 0.25
      b.box(
        pick(paving, rng),
        x,
        -0.112,
        ((i - (m - 1) * 0.5) * d) / m,
        ((half ? 0.489 : 0.987) * w) / n,
        0.213 + rng() * 0.026,
        (d / m) * 0.981,
        (rng() - 0.5) * 0.043,
        baltic('chips'),
      )
    }
  }
}
function streetLamp(b, x, y, z, s = 1) {
  const p = b.at(x, y, z, 0, s)
  const lamp = asset('rigaLantern', () =>
    turned(
      [
        [0.163, 0],
        [0.161, 0.092],
        [0.133, 0.118],
        [0.117, 0.433],
        [0.136, 0.529],
        [0.057, 0.608],
        [0.048, 1.893],
        [0.107, 1.932],
        [0.181, 2.111],
        [0.031, 2.148],
      ],
      10,
    ),
  )
  p.put(lamp, iron, 0, 0, 0, 1, 1, 1, 0, 'bronze')
  p.put('pot', 0xffdf8a, 0, 2.332, 0, 0.491, 0.482, 0.49, 0, 'bulb')
  p.put('sprig', iron, 0, 2.693, 0, 0.677, 0.238, 0.681, 0, 'bronze')
  p.ball(brass, 0, 2.843, 0, 0.123)
  for (let n = 0; n < 4; n++) {
    const a = (TAU * (n + 0.5)) / 4
    p.post(
      iron,
      [sin(a) * 0.177, 2.12, cos(a) * 0.177],
      [sin(a) * 0.246, 2.61, cos(a) * 0.246],
      0.043,
      'bronze',
    )
  }
}

export function roofCourse(b, f, quality, upper) {
  const { w, d, kind, index } = f
  const rng = randomSeed(index + 541)
  if (index === 0) albertStreet(b)
  if (kind === 'wire') {
    washingPoles(b, w, d)
    return
  }
  if (kind === 'tram') {
    rigaTram(b, f)
    return
  }
  if (kind === 'balcony') {
    balcony(b, w, d, index, f, upper)
    return
  }
  if (kind === 'chimney' || kind === 'gutter') {
    brickwork(b, w - 0.193, 4.09, d - 0.136, index)
    b.bar(0x7a3a2a, 0, -5.72, 0, w - 0.226, 3.95, d - 0.18, 0, 'stone')
    b.box(0x698b89, 0, -0.129, 0, w + 0.06, 0.273, d + 0.075, 0, baltic('patina'))
    if (kind === 'gutter') {
      const pipeShape = asset('copperSluice', () =>
        patch(
          29,
          1,
          (u, v) => {
            const a = (u - 0.5) * PI * 0.932
            return [sin(a) * 0.5, 0.51 * (1 - cos(a)), v - 0.5]
          },
          true,
        ),
      )
      b.put(pipeShape, 0x619c99, 0, 0.027, 0, w, 1.4, d, 0, baltic('patina'))
      for (let j = -2; j <= 2; j++)
        b.put(pipeShape, brass, 0, 0.033, j * d * 0.208, w + 0.036, 1.502, 0.11, 0, 'bronze')
    } else {
      const cover = asset('patina', () =>
        patch(
          17,
          17,
          (u, v) => {
            return [u - 0.5, 0.005 * (sin(u * 43) + cos(v * 18)), v - 0.5]
          },
          true,
        ),
      )
      b.put(cover, 0x94a7a4, 0, 0.019, 0, w, 1, d, 0, baltic('patina'))
      for (const s of [-1, 1]) {
        b.box(0x947142, s * (w * 0.5 - 0.392), -0.048, 0, 0.107, 0.166, d + 0.154, 0, 'bronze')
        for (let j = -1; j <= 1; j++)
          b.ball(brass, s * (w * 0.5 - 0.392), 0.041, j * d * 0.35, 0.114, 0.061, 0.116, 0, 'foil')
      }
    }
    return
  }
  if (kind === 'park' || kind === 'cobble') {
    raisedStreet(b, upper, f)
    const park = kind === 'park'
    const mast = new Craft(
      b.node,
      park ? w / 2 - 0.259 : -w * 0.5,
      park ? 0 : 0.013,
      d * (park ? 0.419 : 0.21),
    )
    streetLamp(mast, 0, 0, 0)
    mast.node.userData.eaves = 'fixture'
    clearView(mast.bake())
    if (!park) {
      cobbles(b, w, d, index)
      for (const s of [-1, 1])
        b.bar(white, s * (w / 2 - 0.08), -0.071, 0, 0.177, 0.176, d + 0.071, 0, 'stone')
    }
    return
  }
  facade(b.at(0, -0.166, 0), w - 0.247, f.y + 7.61, d - 0.186, plaster[index % plaster.length], index)
  if (kind === 'attic') {
    dormer(b, f, upper)
    return
  }
  tileRoof(b, w, d, index)
  if (kind === 'arena') {
    for (const s of [-1, 1]) {
      flue(b, s * (w * 0.5 - 0.31), 0.018, -d * 0.5 + 0.431, 2.18)
      skylight(b, s * (w * 0.5 - 0.322), 0, -d * 0.15, 1.107)
    }
    return watchtower(b, f)
  } else {
    flue(upper, (index % 2 ? -1 : 1) * (w / 2 - 0.387), 0.015, -d / 2 + 0.463, 1.127 + rng() * 0.84)
    if (index !== 0) skylight(upper, (index % 2 ? 1 : -1) * (w / 2 - 0.09), -0.021, d / 2 - 0.587, 0.738)
  }
}

function ridge(b, w, y, d, rng, deep = true) {
  const tint = pick(roof, rng)
  const rise = w * (0.209 + rng() * 0.216)
  const a = Math.atan2(rise, w * 0.5)
  const len = Math.hypot(w * 0.5, rise) + 0.382
  for (const s of [-1, 1]) {
    b.bar(tint, w * 0.25 * s, rise * 0.5 + y, 0, len, 0.16, d + 0.261, [0, 0, -s * a], baltic('sunroof'))
    b.bar(
      white,
      w * 0.25 * s,
      rise * 0.5 + y - 0.153,
      d * 0.5 + 0.074,
      len,
      0.198,
      0.178,
      [0, 0, -s * a],
      'stone',
    )
    if (deep) {
      for (let j = 0; j < 12; j++)
        b.put(
          'pole',
          tint,
          w * 0.25 * s,
          rise * 0.5 + y + 0.083,
          d * (j / 11 - 0.5),
          0.111,
          len,
          0.111,
          [0, 0, PI / 2 - s * a],
          'stone',
        )
    }
  }
  const count = 10
  for (let i = 0; i < count; i++) {
    const wt = w * (1 - (i + 0.55) / count)
    b.put(
      'slab',
      0xe8c08f,
      0,
      y + (rise * (i + 0.48)) / count,
      d * 0.5 - 0.164,
      wt,
      rise / count + 0.015,
      0.316,
      0,
      'stone',
    )
  }
  b.post(0xb84830, [0, rise + y, -d * 0.5], [0, rise + y, d * 0.5], 0.29, 'stone')
  if (deep && rng() < 0.669) flue(b, w * 0.306, rise * 0.249 + y, -d * 0.189, 1.518)
  if (deep && rng() < 0.624) skylight(b, 0, y, d * 0.5 - 0.412, 0.991)
}
function laundry(b, len, y, rng) {
  const rope = asset('yard line', () =>
    sweep(
      [
        [-0.5, 0, 0],
        [-0.25, -0.38, 0],
        [0, -0.52, 0],
        [0.25, -0.38, 0],
        [0.5, 0, 0],
      ],
      0.022,
      20,
      5,
    ),
  )
  b.put(rope, 0x6a4e42, 0, y, 0, len, 1, 1, 0, 'oak')
  for (const s of [-1, 1]) {
    const x = s * len * 0.5
    b.post(0x57392f, [x, -7.411, 0], [x, y + 0.226, 0], 0.115, 'oak')
    b.put('pole', brass, x, y + 0.111, 0, 0.146, 0.094, 0.146, 0, 'bronze')
    b.ball(0x965c44, x, y + 0.231, 0, 0.18)
  }
  const linen = asset('sheets', () =>
    patch(13, 9, (u, v) => {
      const x = u - 0.5
      return [
        x - 0.126 * sin(v * 1.83),
        -v + 0.087 * sin(u * 3.149) * v,
        0.074 * sin(21 * u + v) + 0.223 * sin(v * 1.384),
      ]
    }),
  )
  const mat = asset('laundry', () => standard(0xffffff, { roughness: 0.914, side: T.DoubleSide }))
  const n = Math.floor(len / 1.351)
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n - 0.5
    const x = t * len,
      k = y - 0.52 + 2 * t * t
    const shade = pick([0xfffaf0, 0xffeee2, 0xaed8df, 0xffcbce, 0xe68c7c], rng)
    b.put(linen, shade, x, k, 0, 1.039, rng() + 0.619, 1, [0.19, 0, t * 0.32], mat)
    for (let j of [-1, 1]) b.bar(0xa2623b, x + j * 0.429, k + 0.022, 0, 0.076, 0.209, 0.081)
  }
}

export function rigaStreet(b, index, z, quality, level) {
  const rng = randomSeed(635272 + index * 136)
  const park = z < -126 && z > -164
  const quays = z < level.route[level.junction + 6].z + 6 && z > level.route[level.junction + 14].z - 9
  const center = z < -85 && z > -183
  const street = center ? -3.31 : -6.34
  const high = quality !== 'low'
  const width = 10.14
  b.put(
    'slab',
    park ? 0x998e76 : 0x857a7c,
    0,
    street - 2.117,
    0,
    50,
    4.234,
    width + 0.004,
    0,
    baltic('setts'),
  )
  if (center) {
    for (const f of level.route) {
      if (f.kind === 'tram' && Math.abs(f.z - z) < width * 0.5) crossTrack(b.at(0, street, f.z - z), f)
    }
    for (const s of [-1, 1]) {
      b.put('slab', 0xc2a287, s * 8.859, street + 0.045, 0, 7.079, 0.16, width, 0, baltic('grit'))
      verge(b, s * 7.763, street + 0.073, 0, s, park, index)
      b.bar(0xf8ccb1, s * 5.39, street + 0.081, 0, 0.095, 0.147, width, 0, 'stone')
    }
  }
  for (const s of [-1, 1]) {
    const awnings = s < 0 && z > -22 && z < 4
    const gap = 9.75 + rng() * 2.451 + (awnings ? 1.31 : 0)
    const face = gap + 5.681
    const rear = gap + 14.76
    const baseY = -9.56
    const wallTop = quays
      ? 3.461 + 2.438 * rng()
      : park
        ? 2.387
        : center
          ? 3.57 + rng() * 3.92
          : -1.528 + rng() * 4.314
    const tint = pick(plaster, rng)
    const f = b.at(s * face, wallTop, 0, -s * (PI / 2 - 0.224))
    facade(f, 9.863, wallTop - baseY, 9.68, tint, index * 136 + 23 * s + 544, high && !park)
    ridge(f, 9.863, 0, 9.58, rng, high)
    const far = b.at(s * rear, wallTop + 2.42, -0.148, s * 0.267)
    far.bar(pick(plaster, rng), 0, -5, 0, 10, 10, 10, 0, 'stone')
    ridge(far, 10, 0, 10, rng, false)
    if (rng() < 0.264 || (index === 2 && s === -1))
      spire(b, s * (12.67 + rng() * 5.13), wallTop + 1.23, rng() * 8.61 - 4, 1.13 + rng() * 0.51)
    if (rng() < 0.523 && !center && !quays)
      laundry(b.at(s * (gap - 0.239), 0.292, 1.51, -s * 1.091), 7.688, 1.86 + rng() * 2, rng)
    const floral = park || (index % 2 === 1 && s === -1) || (index % 3 === 0 && s === 1)
    const x = s * (7.11 + rng() * 2.733)
    if (
      floral &&
      !quays &&
      !(index === 3 && s === 1) &&
      !(s < 0 && [4, 8, 9, 10, 14, 19].includes(index)) &&
      !(s > 0 && [7, 9, 18].includes(index))
    ) {
      deciduous(
        b,
        x,
        awnings ? street - 2.851 : street,
        -2.116,
        park ? 1.513 : center ? 1.243 : 1.846,
        'blossom',
        index * 71 + 309 + (s === -1 ? 1 : 0),
        high,
      )
      if (park) deciduous(b, x + 1.1 * s, street, 2.77, 1.782, 'green', index * 79 + 822, false)
    }
    if (center) {
      streetLamp(b, s * 6.723, street + 0.161, 3.126, 1.443)
      b.bar(0x393e47, s * 8.669, street + 0.595, 0, 0.08, 0.113, 9.173, 0, 'bronze')
      for (let n = -4; n < 5; n++)
        b.post(0x555058, [s * 8.669, street, n], [s * 8.669, street + 0.781, n], 0.049)
      if (park) gardenEdge(b, s * 8.17, street + 0.124, 0, 1, 10)
    }
  }
}

function copperDownpipe(b, x, y, z, drop = 6, side = 1) {
  const tube = baltic('patina')
  const green = 0x70a19d
  b.post(green, [x, y - drop, z], [x, y - 0.342, z], 0.234, tube)
  for (let j = 0; j < 4; j++) {
    const h = y - 0.459 - (j * drop) / 4
    b.put('pole', j % 3 === 0 ? 0xc47837 : green, x, h, z, 0.29, 0.087, 0.29, 0, 'bronze')
    b.bar(0xa16132, x, h, z - 0.14, 0.427, 0.094, 0.194, 0, 'bronze')
  }
  const cap = asset('pipe bell', () =>
    turned(
      [
        [0.109, 0],
        [0.12, 0.061],
        [0.186, 0.269],
        [0.218, 0.286],
        [0.198, 0.324],
        [0.147, 0.321],
      ],
      17,
    ),
  )
  b.put(cap, green, x, y - 0.337, z, 1, 1, 1, 0, tube)
  b.put('pole', 0xc58859, x, y - 0.057, z, 0.444, 0.032, 0.441, 0, 'bronze')
  b.put('ring', 0xc99661, x, y + 0.002, z, 0.434, 0.434, 0.534, [PI / 2, 0, 0], 'bronze')
  const elbow = asset('bend rain', () =>
    sweep(
      [
        [0, 0, 0],
        [0, -0.262, 0],
        [0.123, -0.393, 0.03],
        [0.393, -0.415, 0.107],
      ],
      0.114,
      14,
      9,
    ),
  )
  b.put(elbow, green, x, y - drop, z, 1, 1, 1, side === 1 ? 0 : PI, tube)
}

function archedLight(b, x, y, z, s = 1) {
  const arc = b.at(x, y, z, 0, s)
  const rim = asset('cathedral-window', () =>
    sweep(
      [
        [-0.851, -0.237, 0],
        [-0.841, 0.482, 0],
        [-0.739, 0.899, 0],
        [-0.417, 1.261, 0],
        [0, 1.385, 0],
        [0.417, 1.261, 0],
        [0.739, 0.899, 0],
        [0.841, 0.482, 0],
        [0.851, -0.237, 0],
      ],
      0.112,
      32,
      8,
    ),
  )
  const blue = 0x224b62
  glass(arc, 0, -0.023, 0.153, 1.64, 2.467, blue, true)
  arc.put(rim, limestone, 0, 0.041, 0.217, 1.172, 1.119, 1.337, 0, baltic('lime'))
  arc.put(rim, white, 0, 0, 0.203, 1, 1, 1, 0, baltic('lime'))
  arc.put(rim, 0xbb8356, 0, -0.085, 0.211, 0.906, 0.966, 0.401, 0, 'bronze')
  arc.bar(0xc89155, 0, 0.357, 0.182, 1.483, 0.075, 0.064, 0, 'bronze')
  arc.bar(0xc89155, 0, -0.791, 0.18, 1.53, 0.042, 0.058, 0, 'bronze')
  for (const d of [-1, 1]) {
    arc.bar(white, d * 0.942, -0.716, 0.199, 0.333, 1.66, 0.362, 0, 'stone')
    arc.bar(0xffcc79, d * 0.277, -0.49, 0.175, 0.057, 1.767, 0.052, 0, 'bronze')
    arc.bar(0xffcc79, d * 0.306, 0.738, 0.181, 0.039, 0.86, 0.051, [0, 0, -d * 0.613], 'bronze')
    arc.put('pot', limestone, d * 0.94, -0.301, 0.21, 0.431, 0.409, 0.408, 0, baltic('lime'))
    arc.bar(0xb68963, d * 0.752, -0.722, 0.174, 0.113, 1.417, 0.124, 0, 'bronze')
  }
  arc.bar(white, 0, -1.401, 0.15, 2.38, 0.246, 0.594, 0, 'stone')
  arc.put('ring', 0xf3b068, 0, 0.684, 0.179, 0.517, 0.518, 0.89, 0, 'bronze')
  rosette(arc, 0, 0.67, 0.159, 0.217)
}
export function albertStreet(b) {
  const ash = 0x77a5b2,
    plaster = baltic('lime')
  const a = b.at(6.039, 0, -4.857, -0.971)
  const w = 6.45
  a.bar(ash, 0, -1.692, -1.649, w, 12.12, 3.257, 0, plaster)
  const column = asset('stucco column', () =>
    turned(
      [
        [0.33, -4.533],
        [0.289, -3.978],
        [0.287, 1.861],
        [0.341, 1.924],
        [0.348, 2.116],
        [0.291, 2.197],
        [0.278, 3.397],
        [0.457, 3.66],
        [0.477, 3.827],
      ],
      12,
    ),
  )
  for (const s of [-1, 1]) {
    a.put(column, white, s * 2.997, 0, 0.101, 1, 1, 1, 0, plaster)
    for (let i = 0; i < 5; i++) {
      a.bar(0xdac6a9, s * 3.026, 0.144 - i * 0.546, 0.31, 0.581, 0.063, 0.281, 0, 'stone')
    }
    archedLight(a, s * 1.824, 0.966, 0.051, 0.918)
    windowFrame(a, s * 1.824, -2.576, 0, 1.484, 2.118, 0, randomSeed(7198), true)
    rosette(a, s * 1.829, 2.704, 0.022, 0.343)
    a.bar(limestone, s * 0.705, 0.323, 0.187, 0.178, 3.66, 0.223, 0, plaster)
    a.bar(limestone, s * 0.537, 0.221, 0.199, 0.051, 3.341, 0.143, 0, plaster)
    a.bar(honey, s * 0.594, 0.634, 0.161, 0.032, 2.723, 0.129, 0, 'bronze')
    a.bar(limestone, s * 0.355, 0.54, 0.211, 0.082, 2.588, 0.236, 0, 'stone')
  }
  a.bar(white, 0, -0.633, 0.131, w + 0.04, 0.211, 0.413, 0, plaster)
  a.bar(0xb89268, 0, -0.743, 0.198, w + 0.13, 0.088, 0.298, 0, plaster)
  a.bar(white, 0, -0.837, 0.242, w + 0.16, 0.109, 0.398, 0, plaster)
  archedLight(a, 0, -2.484, 0.053, 0.971)
  const curl = asset('muse-ivy', () =>
    sweep(
      [
        [0, 0, 0],
        [0.627, 0.328, 0.04],
        [0.987, 0.259, 0.07],
        [1.556, -0.163, 0.101],
        [2.104, -0.172, 0.152],
        [2.647, 0.189, 0.092],
        [2.872, 0.727, 0.047],
      ],
      (t) => 0.053 + 0.066 * t,
      32,
      8,
    ),
  )
  for (const s of [-1, 1]) {
    a.put(curl, limestone, -s * 0.054, 3.199, 0.181, 1, 1, 1, s < 0 ? PI : 0, plaster)
    a.put(curl, white, -s * 0.054, 3.413, 0.152, 1, 1, 1, s < 0 ? PI : 0, plaster)
    rosette(a, s * 0.74, 3.41, 0.138, 0.201)
  }
  a.bar(white, 0, 3.933, 0.203, w + 0.314, 0.164, 0.347, 0, plaster)
  a.bar(0xbb8b57, 0, 4.089, 0.196, w + 0.449, 0.146, 0.443, 0, 'bronze')
  a.bar(0x779184, 0, 4.248, 0.327, w + 0.517, 0.185, 0.617, 0, baltic('patina'))
  const backing = asset('stucco corbel', () =>
    turned(
      [
        [0.084, 0.111],
        [0.175, 0.32],
        [0.41, 0.463],
        [0.595, 0.557],
        [0.624, 0.639],
        [0.612, 0.691],
        [0.529, 0.731],
        [0.493, 1.32],
        [0.727, 1.416],
      ],
      16,
    ),
  )
  a.put(backing, 0xf6d9bb, 0, 0.642, 0.042, 1, 1, 0.758, 0, plaster)
  muse(a, 0, 2.142, 0.36, 1.246, -0.136)
  rosette(a, 0, 0.833, 0.314, 0.337)
  copperDownpipe(a, -2.944, 3.867, 0.696, 9.221)
  for (const x of [-2.814, 2.814]) {
    trailing(a, x, 4.216, 0.502, 0.857, 2.871)
    a.box(0xd46e38, x, -0.345, 0.331, 0.733, 0.283, 0.471, 0, baltic('brick'))
    herb(a, x, -0.22, 0.444, 0.861)
  }
  trailing(a, -2.87, -0.191, 0.567, 0.682, 2.377)
}
