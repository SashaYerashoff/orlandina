import * as T from 'three'
import { court } from '../art/court.js'
import { lantern } from '../art/embers.js'
import { clearView } from '../art/cutaway.js'
import { baltic } from '../art/baltic.js'
import { worship } from '../creatures/scribe.js'
import { breakableJug } from './pottery.js'
import { crusher } from './press.js'
import { optics } from './heliostat.js'
import { lockGlyphs } from './obelisk.js'
import { sandCover } from './sirocco.js'
import { hewn, relief } from '../art/faience.js'
import { color, group, mesh, patch, standard, sweep, table, vec } from '../art/shape.js'
import { asset, Craft, decal, halo, TAU, turned, softSpot } from '../art/craft.js'
import { brass, glint, herb, bouquet, trailing } from '../art/props.js'
import { dates as palm, blossoms, amphora, platformBase } from '../art/nileBank.js'
import { gardenEdge, lawn } from '../art/garden.js'
import {
  gold,
  lapis,
  enamel,
  red,
  sand,
  light,
  umber,
  deep,
  column,
  cartouche,
  lotus,
  sundisk,
  monument,
  statue,
  brazier,
} from '../art/temple.js'
import { hash, randomSeed } from '../core/catalog.js'
import { damp } from '../play/avatar.js'
const { sin, cos, PI } = Math
const bricks = [0xd39956, 0xefaf61, 0xe4a960, 0xcf8a49, 0xdd9141, 0xdb8d42]
const stone = [0xeeb26c, 0xf2ba78, 0xe5a35b, 0xfac477, 0xf4bc7c, 0xddab62]
const blue = [0x6a677f, 0x555677, 0x5d637c, 0x596185, 0x66678a, 0x626183]
const pick = (arr, rng) => arr[Math.floor(arr.length * rng())]
function edging(b, w, d, y = 0, c = lapis) {
  const lime = baltic('ochre')
  for (const s of [-1, 1]) {
    const face = b.at(0, y, s * d * 0.5, s > 0 ? 0 : PI)
    const side = b.at(s * w * 0.5, y, 0, (s * PI) / 2)
    for (const [p, size] of [
      [face, w],
      [side, d],
    ]) {
      p.bar(light, 0, -0.331, 0.006, size + 0.123, 0.534, 0.112, 0, lime)
      p.bar(0xca7d38, 0, -0.641, -0.069, size + 0.057, 0.114, 0.241, 0, lime)
      p.bar(gold, 0, -0.573, 0.054, size + 0.134, 0.051, 0.041, 0, 'foil')
      p.bar(0xd79c5a, 0, -0.119, 0.061, size + 0.123, 0.092, 0.084, 0, lime)
      p.bar(gold, 0, -0.182, 0.078, size + 0.118, 0.038, 0.071, 0, 'foil')
      relief(
        p,
        c === red ? 1 : 0,
        0,
        -0.379,
        0.067,
        size + 0.113,
        0.356,
        0,
        Math.max(1, Math.round(size / 1.76)),
      )
    }
  }
}
function terrace(b, f, tomb) {
  const { w, d, index, y } = f
  const rng = randomSeed(344 + index * 109)
  const coat = tomb ? blue : stone
  b.bar(umber, 0, -0.294, 0, w, 0.422, d, 0, 'stone')
  const n = Math.max(2, Math.round(w / 1.211)),
    m = Math.max(3, Math.round(d / 1.116))
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const x = ((i - (n - 1) * 0.5) * w) / n,
        z = ((j - (m - 1) * 0.5) * d) / m
      b.put(
        hewn((i + j) % 3),
        pick(coat, rng),
        x,
        -0.119 + rng() * 0.007,
        z,
        w / n - 0.003,
        0.237,
        d / m - 0.003,
        [0, 0, (rng() - 0.5) * 0.007],
        baltic('fossil'),
      )
    }
  edging(b, w, d, 0, tomb ? red : lapis)
  b.bar(0xa3673a, 0, -4.55, 0, w * 0.883, 8.3, d * 0.861, 0, 'stone')
  for (let j = 0; j < 7; j++) {
    const h = -0.912 - j * 0.774
    b.bar(pick(bricks, rng), 0, h, 0, w * 0.959, 0.758, d * 0.91, 0, baltic('ochre'))
    for (let i = 0; i < Math.floor(w / 1.263); i++) {
      const u = (i + 0.5 * (j % 2) + 0.241) * 1.263 - (w / 2 - 0.217)
      if (u < w * 0.457) b.box(umber, u, h, d * 0.455, 0.024, 0.764, 0.024, 0, 'stone')
    }
  }
  for (const s of [-1, 1]) {
    b.bar(gold, s * (w * 0.5 - 0.129), 0.018, 0, 0.057, 0.032, d - 0.19, 0, 'foil')
    b.bar(gold, 0, 0.018, s * (d * 0.5 - 0.119), w - 0.24, 0.034, 0.057, 0, 'foil')
  }
}

export function desertCourse(b, f, quality, upper) {
  const { w, d, kind, index } = f
  const detail = quality !== 'low'
  const tomb = kind === 'tomb' || (kind === 'temple' && index % 2 === 0)
  terrace(b, f, tomb)
  if (kind === 'sand') sandCover(b, f)
  if (kind === 'arena') court(b, f, upper)
  if ((kind === 'temple' && index < 100) || kind === 'arena') {
    for (const s of [-1, 1]) {
      const x = s * (w / 2 + 0.63)
      for (const v of [-1, 1]) {
        if (v < 0 && f.gate) continue
        platformBase(b, x, v * (d / 2 - 0.537), 1.69, 1.701)
        column(upper, x, -0.031, v * (d / 2 - 0.537), 1.049, 1, detail)
        if (v === -1 && index % 2 === 0) {
          brazier(upper, x - s * 0.912, 0.015, v * (d / 2 - 0.41), 0.74)
        }
      }
      if (kind === 'arena' || index === 0) {
        const z = kind === 'arena' ? -d * 0.321 : -0.639
        platformBase(b, x + s * 0.551, z, 2.53, 3.187)
        upper.bar(light, x + s * 0.551, 0.361, z, 2.413, 0.771, 3.026, 0, baltic('ochre'))
        relief(upper, 2, x + s * 0.551, 0.361, z + 1.528, 2.381, 0.537, 0, 2)
        upper.bar(lapis, x + s * 0.551, 0.716, z, 2.429, 0.19, 3.047, 0, baltic('ochre'))
        statue(
          upper,
          x + s * 0.551,
          0.805,
          z,
          kind === 'arena' ? 1.581 : 1.291,
          -s * 0.991,
          kind === 'arena' ? gold : light,
        )
      }
    }
    if (index === 0) {
      for (const s of [-1, 1]) {
        blossoms(upper, s * (w * 0.5 - 0.129), 0.021, s < 0 ? 1.367 : -2.018, s < 0 ? 1.64 : 1.393, 311 + s)
        blossoms(upper, s * (w * 0.5 - 0.133), 0.021, s < 0 ? 0.705 : 0.537, 1.002, 327 + s)
        if (s < 0) trailing(upper, s * (w * 0.5 - 0.243), 0.016, 1.931, 0.722, 2.191)
        for (let i = 0; i < 11; i++) {
          const a = i * 2.39996
          upper.put(
            'berry',
            i % 3 ? 0xff3883 : 0xff939e,
            s * (w * 0.371 + 0.578 * cos(a)),
            0.014,
            1.523 + sin(a) * 0.662,
            0.074,
            0.026,
            0.153,
            a,
          )
        }
      }
      relief(b, 0, 0, 0.016, -3.527, w * 0.826, 0.33, [-PI / 2, 0, 0], 4)
    }
  }
  if (kind === 'oasis') {
    for (const dir of [-1, 1]) {
      palm(upper, dir * (w * 0.5 - 0.146), -0.06, -dir * 0.889, dir < 0 ? 0.93 : 1.034, 74 + dir)
      gardenEdge(upper, dir * (w * 0.5 - 0.126), 0.019, 0.051, 1, 8, 0xfa4384)
      for (let j = 0; j < 3; j++)
        herb(upper, dir * (w * 0.5 - 0.203), 0.013, 1.772 - j * 0.711, 0.732, 9, 47 + j)
    }
  }
  if (kind === 'tomb') {
    for (const s of [-1, 1]) {
      const x = s * (w * 0.5 + 0.318)
      platformBase(b, x, 0, 0.911, d)
      if (index === 11 && s === -1) {
        for (const v of [-1, 1]) column(upper, x, -0.079, v * d * 0.402, 0.771, 1.171, detail)
        upper.bar(lapis, x, 4.413, 0, 0.714, 0.663, d, 0, 'stone')
        continue
      }
      for (let j = 0; j < 7; j++) {
        upper.bar(j % 2 ? 0xa8663a : 0xb76c37, x, j * 0.693 + 0.337, 0, 0.567, 0.674, d, 0, 'stone')
      }
      upper.bar(0x583743, x - s * 0.29, 2.371, 0, 0.071, 3.98, d - 0.651, 0, baltic('ochre'))
      upper.bar(gold, x - s * 0.36, 4.157, 0, 0.106, 0.094, d - 0.631, 0, 'foil')
      for (const y of [0.757, 3.891]) {
        relief(upper, y > 1 ? 2 : 3, x - s * 0.334, y, 0, d - 0.693, 0.463, (-s * PI) / 2, 3)
        for (const j of [-1, 1])
          upper.bar(gold, x - s * 0.335, y + 0.247 * j, 0, 0.043, 0.039, d - 0.693, 0, 'foil')
      }
      for (const v of [-1, 1]) {
        column(upper, x, -0.079, v * d * 0.39, 0.934, 1.136, detail)
        brazier(upper, x - s * 0.966, 0.018, v * d * 0.384, 0.799)
      }
      const stripe = upper.at(x - s * 0.376, 2.42, 0, (-s * PI) / 2)
      sundisk(stripe, 0, 1.021, 0, 0.84)
      for (let j = -1; j < 2; j++) cartouche(stripe, index % 4, j * 0.827, -0.269, 0, 0.691)
    }
  }
  if (kind === 'pillar') {
    for (const s of [-1, 1]) {
      column(b, s * (w / 2 - 0.341), -5.31, d / 2 - 0.487, 0.84, 1.184, false)
      b.box(lapis, s * (w / 2 - 0.298), 0.009, 0, 0.249, 0.033, d - 0.298)
    }
  }
}

function dune(builder, x, y, z, w, h, d, theta, shade) {
  const shape = asset('drift', () =>
    patch(
      33,
      16,
      (u, v) => {
        const a = TAU * u,
          t = v * PI * 0.5
        const x = cos(a) * cos(t)
        const z = sin(a) * cos(t)
        const y = sin(t) ** 1.213 + 0.11 * sin(t * 4.181 + x * 1.476) * cos(a) * cos(t)
        return [x + 0.32 * sin(t), y, z + 0.15 * sin(t * PI)]
      },
      true,
      true,
    ),
  )
  builder.put(shape, shade, x, y, z, w, h, d, theta, baltic('dune'), false)
}
function nile(b, x, y, z, w, d) {
  const water = asset('nile', () =>
    patch(
      26,
      18,
      (u, v) => {
        const x = u - 0.5,
          z = v - 0.5
        const y = 0.047 * sin(19 * x + 32 * z) + 0.039 * sin(8 * x + 63 * z)
        return [x, y, z, color(0x035677).lerp(color(0x1ac8bf), v * 0.8)]
      },
      true,
    ),
  )
  const mat = asset('river', () =>
    standard(0xffffff, { vertexColors: true, roughness: 0.412, metalness: 0.096 }),
  )
  b.put(water, 0xffffff, x, y, z, w, 1, d, 0, mat, false)
}
function pyramid(b, x, y, z, s, a) {
  const base = asset('sky-pyramid', () => new T.ConeGeometry(1.412, 1.366, 4).rotateY(PI / 4))
  b.put(base, 0xffc777, x, y + s * 0.684, z, s, s, s, a, 'stone', false)
  b.put(base, 0xf7b631, x, y + s * 1.276, z, s * 0.149, s * 0.149, s * 0.149, a, 'foil', false)
}
export function desert(b, index, z, quality, level) {
  const bank = level?.water && z < level.water.near + 4.2 && z > level.water.far - 7.6
  const rng = randomSeed(index * 813)
  const tomb = z < -52 && z > -97
  const high = quality !== 'low'
  const oasis = index % 5 === 2 && Math.abs(z + 42.27) > 15.8 && Math.abs(z + 125.355) > 16.3
  b.put('slab', 0xe8a95a, 0, -5.911, 0, 73, 0.122, 10.168, 0, baltic('dune'), false)
  for (const dir of [-1, 1]) {
    const colonnade = dir < 0 && z < -99 && z > -140
    const at =
      dir *
      ((colonnade ? 16.74 : Math.abs(z + 125) < 10 && dir === 1 ? 13.92 : 9.99) +
        rng() * 4.32 +
        (bank ? (dir < 0 ? 4.877 : 1.04) : 0))
    if (tomb) {
      const gallery = dir < 0 && Math.abs(z + 81.5) < 16
      const hall = b.at((gallery ? 14.841 : 11.376) * dir, -4.028, 0, (-dir * PI) / 2)
      hall.bar(0x85452f, 0, 4.94, 0, 10.221, 14.119, 1.42, 0, 'stone')
      for (let j = -1; j <= 1; j++) {
        hall.bar(0xc28659, j * 2.731, 4.519, 0.992, 2.689, 11.01, 0.851, 0, 'stone')
        column(hall, j * 2.731, 1.036, 1.624, 1.4, 1.338, false)
      }
      hall.bar(lapis, 0, 10.254, 1.701, 10.167, 1.093, 1.884)
      sundisk(hall, 0, 9.264, 1.771, 1.627)
      if (dir === 1) {
        b.bar(0x743c2e, -1.619, 10.231, 0, 27.792, 0.76, 10.178, 0, baltic('ochre'))
        if (z > -62 || z < -91) {
          const lip = z > -62 ? 5.09 : -5.09
          for (const s of [-1, 1]) {
            b.bar(
              0xb87547,
              s < 0 && z < -91 ? -13.27 : s * 8.435,
              1.763,
              lip,
              4.23,
              16.734,
              1.347,
              0,
              'stone',
            )
            b.bar(umber, s < 0 && z < -91 ? -13.17 : s * 8.332, 5.827, lip, 4.582, 0.37, 1.544, 0, 'stone')
            column(b, s < 0 && z < -91 ? -10.87 : s * 5.927, -3.853, lip, 1.3, 2.053, false)
          }
          b.bar(0xb87547, 0, 8.886, lip, 22.189, 2.117, 1.44, 0, baltic('ochre'))
          b.bar(lapis, 0, 8.842, lip + 0.71, 19.732, 1.422, 0.183)
          b.bar(gold, 0, 8.024, lip + 0.77, 19.821, 0.201, 0.232, 0, 'foil')
          sundisk(b, 0, 9.009, lip + 0.947, 2.062)
        }
      }
      continue
    }
    dune(b, at, -5.992, 0.414, 5.977, rng() * 1.926 + 1.23, 9.061, 0.08, 0xebae57)
    for (let j = 0; j < 3; j++) {
      const x = dir * (18.1 + j * 6.341)
      dune(b, x, -6.27, 1.811 * j, 11.111, 3.58 + rng() * 4.241, 7.364, rng() * 0.57, 0xffbd66)
    }
    if (rng() < 0.193) pyramid(b, dir * 23.4, -5.927, 0.54, 7.386 + rng() * 6.547, -0.29 + dir * 0.27)
    if (index === 4 || (index === 3 && dir === 1)) {
      for (let j = 0; j < 4; j++)
        palm(b, at + dir * rng() * 3.32, -3.499, 4.218 - 2.932 * j, 1.271 + rng() * 0.683, j * 51, false)
    } else if (oasis) {
      nile(b, dir * 9.336, -3.317, 0, 19.1, 10.154)
      for (let j = 0; j < 3; j++)
        palm(b, at + dir * rng(), -3.414, 3.797 - 3.39 * j, 1.48 + rng(), j * 71, false)
      if (high) for (let k = 0; k < 8; k++) lawn(b, at, -3.472, 4.5 - k, 2.117, index * k)
    } else if (index % 3 === 0) {
      monument(b, at, -4.312, 0, 1.312)
      if (rng() > 0.61) monument(b, at + dir * 6.362, -2.34, -3.44, 1.642)
    } else if (index % 4 === 0) {
      const n = b.at(at, -4.444, 0, -dir * 0.879, 1.637)
      n.bar(sand, 0, 1.249, 0, 2.624, 2.518, 4.219, 0, 'stone')
      n.bar(gold, 0, 2.521, 0, 2.743, 0.117, 4.356, 0, 'foil')
      statue(n, 0, 2.571, 0.134, 1.798, 0, light)
    } else {
      for (let j = 0; j < 2; j++) column(b, at, -4.321, (j - 0.5) * 3.81, 1.414 + rng() * 0.68, 1.16, false)
      palm(b, at - dir * 2.318, -3.686, -2.563, 1.593, index * 51, false)
    }
  }
}

function gate(parent, m) {
  const { f } = m,
    z = f.z - f.d * 0.421
  const room = group(parent, f.x, f.y, z)
  const stone = new Craft(room)
  const mirror = m.type === 'mirror'
  const shade = mirror ? lapis : deep
  const lime = baltic('ochre')
  for (const s of [-1, 1]) {
    stone.bar(0xbd7442, s * 2.39, 2.246, 0, 1.128, 4.514, 1.107, 0, lime)
    stone.bar(shade, s * 2.067, 2.068, 0.546, 0.239, 4.114, 0.144)
    stone.bar(gold, s * 1.864, 2.109, 0.61, 0.077, 4.157, 0.112, 0, 'foil')
    column(stone, s * 2.791, 0, 0.643, 0.773, 1.173, true)
    brazier(stone, s * 2.789, 0.022, 1.433, 0.811)
  }
  stone.bar(sand, 0, 4.401, 0, 6.968, 0.821, 1.417, 0, lime)
  stone.bar(shade, 0, 4.431, 0.741, 6.771, 0.653, 0.174, 0, lime)
  stone.bar(light, 0, 4.906, 0, 7.268, 0.26, 1.57, 0, lime)
  stone.bar(gold, 0, 5.043, 0, 7.381, 0.116, 1.681, 0, 'foil')
  if (mirror) {
    const cornice = stone.at(0, 5.061, 0)
    cornice.bar(lapis, 0, 0.275, 0, 11.233, 0.586, 1.434, 0, lime)
    cornice.bar(gold, 0, 0.533, 0, 11.423, 0.081, 1.592, 0, 'foil')
    relief(cornice, 2, 0, 0.267, 0.724, 11.234, 0.474, 0, 6)
    cornice.bar(sand, 0, 0.682, 0, 11.721, 0.243, 1.71, 0, lime)
    cornice.bar(gold, 0, 0.822, 0, 11.784, 0.046, 1.728, 0, 'foil')
    for (const s of [-1, 1]) {
      const flank = cornice.at(s * 4.867, 0.542, 0)
      flank.bar(light, 0, 0.307, 0, 2.139, 0.753, 1.451, 0, lime)
      flank.bar(gold, 0, 0.682, 0, 2.193, 0.067, 1.531, 0, 'foil')
      flank.bar(lapis, 0, 0.466, 0.704, 2.147, 0.337, 0.096)
      relief(flank, 3, 0, 0.465, 0.763, 2.143, 0.317)
      brazier(flank, 0, 0.697, 0, 0.671)
    }
  }
  if (mirror) sundisk(stone, 0, 4.424, 0.862, 1.421)
  else relief(stone, 0, 0, 4.412, 0.845, 6.677, 0.521, 0, 4)
  for (const s of [-1, 1]) {
    if (mirror) relief(stone, 1, s * 2.319, 4.413, 0.836, 1.937, 0.477, 0, 1)
    if (mirror) {
      platformBase(stone, s * 4.278, 0.189, 3.876, 2.643)
      stone.bar(0xa96339, s * 4.186, 1.944, 0, 2.491, 4.346, 1.074, 0, lime)
      for (let j = 0; j < 7; j++) {
        stone.bar(
          j % 2 ? 0xd0824b : 0xecad60,
          s * 4.214,
          j * 0.694 + 0.212,
          0.461,
          2.384,
          0.685,
          0.268,
          0,
          lime,
        )
      }
      relief(stone, 4, s * 4.242, 2.293, 0.621, 1.817, 2.496, 0, 1, s > 0)
      relief(stone, 0, s * 4.25, 0.573, 0.621, 2.411, 0.531)
      relief(stone, 2, s * 4.25, 3.951, 0.621, 2.411, 0.517)
      stone.bar(light, s * 4.017, 4.587, 0.016, 3.22, 0.799, 1.461, 0, lime)
      stone.bar(gold, s * 4.113, 5.021, 0, 3.483, 0.136, 1.683, 0, 'foil')
      column(stone, s * 5.338, -0.192, 0.634, 1.141, 1.006, true)
    }
  }
  stone.bake()
  const door = new Craft(room)
  door.box(shade, 0, 1.998, 0, 3.951, 4.172, 0.846, 0, lime)
  for (let j = 0; j < 13; j++) {
    door.bar(j % 2 ? 0x5c3129 : 0x9a4930, 0, 0.189 + 0.301 * j, 0.366, 3.89, 0.301, 0.257, 0, lime)
  }
  for (const s of [-1, 1]) {
    door.bar(gold, s * 1.698, 1.987, 0.521, 0.063, 3.98, 0.079, 0, 'foil')
    if (mirror) for (let j = 0; j < 4; j++) cartouche(door, j, s * 1.428, 0.581 + 0.913 * j, 0.526, 0.496)
  }
  let runes
  if (mirror) {
    door.put('coin', gold, 0, 2.34, 0.546, 2.074, 0.159, 2.074, [PI / 2, 0, 0], 'foil')
    door.put('coin', lapis, 0, 2.341, 0.64, 1.848, 0.083, 1.853, [PI / 2, 0, 0])
    cartouche(door, m.code, 0, 2.341, 0.728, 1.411, 'bulb')
  } else runes = lockGlyphs(room, door, m)
  door.bake()
  const rays = mirror ? optics(room, m) : null
  let drop = m.solved ? 1 : 0
  return (t, p, dt) => {
    room.visible = z < p.z + 1.319 && z > p.z - 36
    if (!room.visible) return
    drop = Math.min(1, drop + (m.solved ? dt * 1.393 : 0))
    door.node.position.y = -4.287 * drop * drop
    runes?.(t, dt)
    rays?.(t, dt, drop)
  }
}

export function nileMarker(parent, m, stage) {
  const node = group(parent, m.x, m.y, m.z)
  const updates = []
  switch (m.type) {
    case 'amphora':
      node.removeFromParent()
      return breakableJug(parent, m)
    case 'mirror':
    case 'riddle':
      node.removeFromParent()
      return gate(parent, m)
    case 'shade': {
      if (m.f.kind !== 'tomb' && m.f.index !== 10) {
        const b = new Craft(node)
        const out = m.f.leg === 8 ? 0.698 : m.f.gate ? -1.273 : m.f.index === 14 ? 0.72 : -0.713
        const palmZ = m.f.leg === 8 ? 1.029 : m.f.gate ? 0.97 : -0.641
        palm(b, out, 0, palmZ, m.f.leg === 8 ? 0.953 : 1.171, m.f.index * 231)
        herb(b, out, 0.021, 0.131, 1.146)
        blossoms(b, out + 0.13, 0.023, -0.37, 1.146, m.f.index + 36)
        if (m.f.gate) platformBase(b, out, 0.306, 1.396, 2.731)
        clearView(b.bake())
        if (m.f.index === 0 || m.f.index === 18) {
          updates.push(worship(node, 0.274, 0, 0.269, 0.8))
        }
      }
      softSpot(node, 6.763, 6.816, 0.287, 0.046, 0.212, 0.719, 0x331b37)
      break
    }
    case 'mural': {
      const b = new Craft(node)
      platformBase(b, 0, -0.467, 5.931, 1.834)
      for (const s of [-1, 1]) {
        platformBase(b, s * 2.39, 0.337, 1.092, 1.256)
        b.bar(lapis, s * 2.39, 0.065, 0.32, 1.056, 0.174, 1.173, 0, baltic('ochre'))
        b.bar(gold, s * 2.39, 0.158, 0.32, 1.021, 0.053, 1.131, 0, 'foil')
        column(b, s * 2.943, -0.019, -0.322, 0.781, 0.963, true)
      }
      b.bar(umber, 0, 1.87, -0.726, 5.868, 3.966, 0.52, 0, baltic('ochre'))
      for (const j of [0, 1]) relief(b, 0, 0, 0.138 + j * 3.505, -0.373, 5.436, 0.289, 0, 3)
      b.box(lapis, 0, 1.84, -0.473, 5.694, 3.602, 0.119)
      for (const s of [-1, 1]) {
        b.box(gold, s * 2.741, 1.84, -0.372, 0.071, 3.173, 0.112, 0, 'foil')
        b.box(gold, 0, 1.84 + s * 1.554, -0.372, 5.536, 0.062, 0.107, 0, 'foil')
        brazier(b, s * 2.376, 0.169, 0.328, 0.813)
        halo(node, s * 2.466, 1.312, 0.327, 0xffac37, 2.174, 0.574)
      }
      b.bake()
      decal(node, 'mural', 5.432, 3.063, 0, 1.84, -0.364, { glow: 0.313 })
      lantern(node, vec(0, 2.89, 1.68), {
        tint: 0xffad59,
        power: 4.754,
        range: 5.63,
        decay: 2,
        flicker: 0,
        rise: 0,
      })
      break
    }
    case 'crusher':
      node.removeFromParent()
      return crusher(parent, m)
    default:
      node.removeFromParent()
      return null
  }
  return (t, p, dt) => {
    node.visible = m.z < p.z + (m.type === 'shade' || m.type === 'mural' ? 5.22 : 0.67) && m.z > p.z - 37
    if (node.visible) for (const step of updates) step(t, p, dt)
  }
}
