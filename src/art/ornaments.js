import { tinyGifts } from './tinyGifts.js'
import { tinyShrine } from './tinyShrine.js'
import { tinyNile } from './tinyNile.js'
import { hash } from '../core/catalog.js'

const { PI, sin, cos, min } = Math
const TAU = 2 * PI
const gold = 0xffbb33,
  brass = 0xc37a20,
  cream = 0xffe6aa,
  iron = 0x102630,
  red = 0xe83e2a,
  ivory = 0xfff6cf,
  blue = 0x17426d
const face = [PI / 2, 0, 0],
  left = [0, 0, PI / 2]
const both = [1, -1]
function rail(m, t, p) {
  const { w, h, d, x, z, c } = p
  switch (t) {
    case 'wheel': {
      m.core(0.613, 0.613, 0.812)
      m.drum(iron, 0, 0, 0, w, h * 0.457, h, face)
      for (const s of both) {
        m.ring(0x5d452d, 0, 0, s * 0.207, 0.867, 0.867, 0.492)
        m.drum(brass, 0, 0, s * 0.203, 0.434, 0.062, 0.434, face)
      }
      break
    }
    case 'hub': {
      m.core(0.41, 0.44, 0.49)
      m.drum(gold, 0, 0, 0, 0.557, 0.081, 0.557, face)
      m.drum(iron, 0, 0, 0.041, 0.378, 0.038, 0.378, face)
      m.drum(p.module === 'train' ? red : cream, 0, 0, 0.068, 0.207, 0.039, 0.207, face)
      m.ball(cream, 0.136, 0, 0.062, 0.066)
      break
    }
    case 'chassis': {
      for (const s of both) {
        m.box(gold, 0, h * 0.36, s * d * 0.507, w * 0.995, 0.064, 0.067)
        m.box(iron, 0, -h * 0.337, s * d * 0.502, w, 0.111, 0.048)
        m.box(iron, s * w * 0.476, -0.38, 0, 0.307, 0.277, 2.127)
        m.box(cream, s * w * 0.477, 0.011, d * 0.533, 0.254, 0.123, 0.064)
      }
      break
    }
    case 'tramglass': {
      for (const s of both) {
        m.box(blue, 0, 0.02, s * d * 0.488, 6.268, 1.31, 0.128)
        for (let j = 0; j < 5; j++) {
          const x = -2.482 + j * 1.24,
            z = s * d * 0.522
          m.box(0x236085, x, 0.061, z, 0.911, 1.063, 0.078)
          m.box(0x489cbd, x, 0.302, z, 0.849, 0.472, 0.086)
          m.box(0xd0ffff, x - 0.246, 0.268, z + 0.039, 0.066, 0.496, 0.047, [0, 0, -0.196])
        }
        m.box(cream, 0, -0.693, s * d * 0.527, 6.391, 0.192, 0.154)
        m.box(iron, s * w * 0.5, 0.014, 0, 0.127, 1.367, 1.833)
        m.box(0x254967, s * w * 0.515, 0.014, 0, 0.095, 1.214, 1.718)
        m.box(cream, s * w * 0.522, 0.014, 0, 0.123, 1.322, 0.091)
      }
      break
    }
    case 'headlight': {
      m.core(0.493, 0.611, 0.611)
      const r = p.module === 'tram' ? 0.614 : 0.878
      m.drum(brass, 0, 0, 0, r, 0.373, r, left)
      m.drum(gold, -0.167, 0, 0, r * 0.794, 0.123, r * 0.794, left)
      m.ball(0xffed97, -0.204, 0, 0, 0.201, r * 0.607, r * 0.607)
      break
    }
    case 'trolley': {
      m.core(0.151, 0.181, 0.286)
      m.line(
        iron,
        [
          [0, -0.47, 0],
          [-0.443, -0.413, 0],
          [0.542, 0.137, 0],
          [0.447, 0.421, 0],
          [0, 0.403, 0],
        ],
        0.139,
        9,
      )
      for (const x of [-0.395, 0.421]) m.ball(gold, x, -0.407, 0, 0.165)
      break
    }
    case 'boiler': {
      m.core(0.927, 0.672, 0.588)
      m.drum(red, 0, 0, 0, 1.262, w, 1.499, left)
      for (const s of both)
        for (const r of [0.847, 1.392])
          m.drum(r === 0.847 ? gold : brass, r * s, 0, 0, 1.334, 0.111, 1.535, left)
      m.drum(iron, -w * 0.486, 0, 0, 1.277, 0.267, 1.472, left)
      break
    }
    case 'firebox': {
      m.box(0x793624, 0, 0, 0.074, 1.469, 1.23, 0.113)
      m.box(0xffc33e, 0, 0.013, 0.139, 1.238, 1.014, 0.061)
      m.box(0xffed9e, 0, 0.185, 0.179, 1.196, 0.478, 0.061)
      m.box(iron, 0, 0.052, 0.203, 0.09, 1.091, 0.061)
      break
    }
    case 'chimney': {
      m.core(0.558, 0.938, 0.558)
      m.pot(iron, 0, 0.026, 0, w, h, d)
      for (const s of both) m.drum(gold, 0, h * 0.391 * s, 0, w * 0.908, 0.106, d * 0.907)
      break
    }
  }
}

function flowers(m, x, y, z, scale, c) {
  for (let j = 0; j < 5; j++) {
    const a = (TAU * j) / 5
    m.flakes(
      c,
      x + sin(a) * 0.304 * scale,
      y + cos(a) * 0.304 * scale,
      z,
      0.492 * scale,
      0.475 * scale,
      0.467 * scale,
    )
  }
  m.ball(gold, x, y, z + scale * 0.17, 0.312 * scale, 0.284 * scale, 0.199 * scale)
}
function frame(m, id, p) {
  const { w, h, d, x, y, z, c } = p
  const warm = id === 3 || id === 2
  const sill = id === 2 ? 0x8c3216 : id === 3 ? 0xe6a24e : cream
  const bar = warm ? 0x792313 : 0x54332b
  const light = warm ? 0xffbe40 : c === cream || c === 0xffcb49 ? 0xffcc56 : 0x34758a
  const hi = id === 0 ? 0.37 : 0
  for (const side of both) m.box(sill, side * w * 0.5, 0, 0.131, 0.069, h + 0.137, 0.18)
  m.box(light, 0, 0.089, 0.171, w * 0.917, h * 0.749, 0.037)
  m.box(bar, 0, 0, 0.247, 0.067, h * 0.936, 0.05)
  for (const s of both)
    m.box(bar, 0, warm ? h * 0.165 * s : h * 0.184 + 0.025 * s, 0.251, w * 0.954, 0.064, 0.061)
  if (id === 2) for (const j of both) m.box(0x8d3c21, j * w * 0.27, 0, 0.241, 0.054, h * 0.906, 0.072)
  if (id !== 0) return
  const curve = [
    [-w * 0.533, h * 0.423, 0.257],
    [-w * 0.432, h * 0.509, 0.257],
    [0, h * 0.545 + hi * 0.253, 0.257],
    [w * 0.432, h * 0.509, 0.257],
    [w * 0.533, h * 0.423, 0.257],
  ]
  m.line(cream, curve, 0.128, 9, 5)
  m.gem(gold, 0, h * 0.619, 0.328, 0.229, 0.291, 0.153)
  if (hash(y * 1311 + x * 613) > 0.592) {
    m.box(iron, 0, -h * 0.352, 0.344, w, 0.098, 0.263)
    for (const s of both) m.box(sill, s * w * 0.374, -h * 0.336, 0.407, 0.066, 0.281, 0.093)
    for (let i = 0; i < 3; i++)
      flowers(m, (i - 1) * w * 0.318, -h * 0.233, 0.384, 0.296, i % 2 ? 0xff79ad : 0xff4356)
  }
}
export function seasons(m, id, p) {
  const { x, y, z, w, h, d, c, mark } = p
  const seed = hash((x * 293 + y * 371 + z * 104) | 0)
  switch (mark) {
    case 'trunk':
    case 'twig': {
      m.core(0.431, 0.879, 0.563)
      m.line(
        c,
        [
          [0.064, -h * 0.442, 0],
          [-w * 0.145, -h * 0.116, 0.113],
          [w * 0.16, h * 0.212, 0],
          [w * 0.06, h * 0.454, 0],
        ],
        w * 0.881,
        11,
        7,
      )
      if (mark === 'trunk') {
        m.pot(0x84381e, 0, -h * 0.378, 0, w * 1.11, h * 0.268, d * 1.082, [PI, 0, 0])
        m.line(
          0x70311f,
          [
            [0, -h * 0.051, 0],
            [w * 0.413, 0.168, -0.308],
            [w * 0.79, h * 0.235, -0.601],
            [w * 0.861, h * 0.601, -0.586],
          ],
          w * 0.421,
          8,
          6,
        )
      }
      break
    }
    case 'bough': {
      const side = h / d > 0.772 ? 1 : -1
      m.core(0.673, 0.441, 0.438)
      m.line(
        c,
        [
          [-w * 0.411 * side, -h * 0.721, 0],
          [-w * 0.082 * side, -h * 0.071, 0.036],
          [w * 0.263 * side, 0.241 * h, 0.021],
          [w * 0.449 * side, 0.977 * h, 0.021],
        ],
        h * 0.96,
        9,
        7,
      )
      m.line(
        0x732f1e,
        [
          [0, 0, 0],
          [w * 0.157 * side, h * 0.741, 0.421],
          [w * 0.181 * side, h * 1.302, 0.587],
        ],
        h * 0.508,
      )
      break
    }
    case 'blossom': {
      m.core(0.724, 0.571, 0.678)
      m.flakes(c, 0, 0, 0, w * 0.988, h * 0.926, d * 0.966)
      for (let j = 0; j < 3; j++) {
        const a = (j * TAU) / 3 + 0.537 * seed
        flowers(m, sin(a) * w * 0.355, h * 0.287, cos(a) * d * 0.35, 0.583, j === 1 ? 0xff5390 : c)
      }
      break
    }
    case 'maple': {
      m.core(0.684, 0.491, 0.553)
      m.flakes(c, 0, 0, 0, w * 0.955, h * 0.824, d * 0.897)
      for (let j = 0; j < 7; j++) {
        const a = (TAU * j) / 7 + seed
        m.gem(
          j % 2 ? c : 0xed4026,
          w * 0.34 * sin(a),
          h * 0.34,
          d * 0.331 * cos(a),
          w * 0.428,
          h * 0.379,
          d * 0.606,
          [0.284, a + PI / 2, 0.132],
        )
      }
      break
    }
    case 'window':
      frame(m, id, p)
      break
    case 'lamp': {
      m.box(0xffe983, 0, 0.061, 0.356, 0.475, 0.598, 0.034)
      for (const s of both) for (const u of both) m.box(iron, s * 0.322, 0, u * 0.322, 0.079, 0.96, 0.079)
      for (const s of both) m.box(gold, 0, s * 0.398, 0, 0.726, 0.078, 0.726)
      break
    }
    case 'shade':
      m.core(0.46, 0.559, 0.46)
      m.diamond(iron, 0, 0.013, 0, 1.521, 0.39, 1.521)
      break
    case 'clock': {
      m.core(0.338, 0.432, 0.737)
      m.drum(iron, 0, 0, 0, 0.918, 0.281, 0.918, face)
      m.ring(gold, 0, 0, 0.13, 0.977, 0.977, 0.835)
      m.drum(cream, 0, 0, 0.15, 0.721, 0.107, 0.721, face)
      m.box(iron, -0.098, 0.041, 0.221, 0.256, 0.068, 0.047, [0, 0, -0.528])
      m.box(iron, 0.066, 0.141, 0.217, 0.061, 0.346, 0.044, [0, 0, -0.337])
      break
    }
    case 'spire': {
      m.core(0.531, 0.913, 0.537)
      m.pot(c, 0, 0, 0, w * 1.191, h, d * 1.191, [PI, 0, 0])
      m.drum(0x144551, 0, -h * 0.404, 0, w * 1.228, 0.163, d * 1.228)
      if (w > 2) m.drum(0x58ab88, 0, -h * 0.283, 0, w * 1.203, 0.082, d * 1.203)
      break
    }
    case 'finial': {
      m.core(0.31, 0.444, 0.31)
      m.ball(gold, 0, -0.178, 0, 0.651)
      m.box(gold, 0, 0.307, 0, 0.153, 0.928, 0.153)
      m.box(gold, 0, 0.497, 0, 0.593, 0.137, 0.161)
      break
    }
    default:
      if (id === 1) tinyNile(m, p)
      else if (id === 2) tinyShrine(m, p)
      else if (id !== 3 || !tinyGifts(m, p, seed)) rail(m, mark, p)
  }
}
