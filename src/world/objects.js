import { folio } from '../art/bindery.js'
import { plaque } from '../art/placard.js'
import { teaService } from './porcelain.js'
import * as T from 'three'
import { color, group, mesh, patch, standard, sweep, vec } from '../art/shape.js'
import { Craft, asset, cord, decal, halo, softSpot, TAU, turned } from '../art/craft.js'
import {
  bouquet,
  brass,
  carton,
  cartonTilt,
  frame,
  glint,
  herb,
  honey,
  miniChair,
  trailing,
  walnut,
} from '../art/props.js'
import { rollSides, chairTilt } from '../play/upholstery.js'
import { stitched, honeyThrow, seatBack, warmingQuilt } from '../art/cosy.js'
import { baltic } from '../art/baltic.js'
import { randomSeed } from '../core/catalog.js'

const { cos, sin, PI } = Math
const teal = 0x104858,
  jade = 0x217073,
  dark = 0x113236
export function armchair(parent, f) {
  const b = new Craft(parent, f.x, 0, f.z)
  const cush = (c, x, y, z, w, h, d, r) => b.box(c, x, y, z, w, h, d, r, baltic('damask'), 'cushion')
  b.node.rotation.y = chairTilt
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      b.put('pot', walnut, 1.14 * s, 0.268, 0.86 * t, 0.234, 0.517, 0.234, [0, 0, -s * 0.117], 'oak')
      b.put('pole', brass, 1.165 * s, 0.123, 0.87 * t, 0.206, 0.106, 0.206, 0, 'foil')
    }
    cush(teal, 1.414 * s, 1.073, 0.025, 0.572, 1.329, 2.489)
    b.put(
      asset('velvet roll', () => new T.CylinderGeometry(0.5, 0.5, 1, rollSides)),
      jade,
      1.45 * s,
      1.596,
      0.034,
      0.63,
      2.365,
      0.63,
      [PI / 2, 0, 0],
      baltic('damask'),
    )
    b.put('coin', teal, 1.452 * s, 1.596, 1.214, 0.534, 0.097, 0.534, [PI / 2, 0, 0], baltic('damask'))
    b.put('ring', dark, 1.453 * s, 1.599, 1.267, 0.482, 0.482, 0.623)
  }
  cush(dark, 0, 0.588, 0, 3.151, 0.477, 2.571)
  cush(teal, 0, 1.769, -1.013, 3.186, 2.734, 0.691, [-0.136, 0, 0])
  seatBack(b, teal, dark)
  cush(jade, 0, 0.893, 0.144, 2.299, 0.433, 2.184)
  stitched(b.node)
  honeyThrow(b.node, f.y)
  softSpot(b.node, 6.096, 4.873, 0, 0.017, 0, 0.68)
  b.bake()
  return b.node
}

export function luggage(parent, f) {
  const x = f.x,
    z = f.z
  const b = new Craft(parent, x, 0, z)
  const w = f.w,
    d = f.d
  const chestnut = 0x71372a
  b.box(chestnut, 0, 0.383, 0, w, 0.721, d, 0, baltic('cowhide'))
  b.box(0x441d17, 0, 0.599, 0, w + 0.011, 0.059, d + 0.014)
  b.box(0x783c28, 0, 0.704, 0, w + 0.031, 0.173, d + 0.034, 0, baltic('cowhide'))
  decal(b.node, 'wall', w - 0.023, d - 0.023, 0, f.y, 0, { tile: 2, rot: [-PI / 2, 0, 0] })
  for (const s of [-1, 1]) {
    const u = s * (w / 2 - 0.397)
    b.box(0x492421, u, 0.381, 0, 0.158, 0.734, d + 0.067, 0, baltic('cowhide'))
    b.box(brass, u, 0.488, d * 0.5 + 0.047, 0.206, 0.249, 0.044, 0, 'foil')
    b.box(0x5c3022, u, 0.518, d * 0.5 + 0.079, 0.109, 0.126, 0.041)
    b.box(glint, u, 0.533, d * 0.5 + 0.095, 0.066, 0.147, 0.037, 0, 'foil')
    b.box(brass, s * 0.402, 0.398, d * 0.5 + 0.08, 0.191, 0.161, 0.067, 0, 'foil')
    b.ball(0x592c21, s * 0.401, 0.388, d * 0.5 + 0.095, 0.094)
    for (const t of [-1, 1]) {
      for (const v of [-1, 1]) {
        const a = s * (w * 0.5 - 0.065),
          k = t * (d * 0.5 - 0.056),
          h = 0.389 + v * 0.317
        b.box(brass, a, h, k, 0.223, 0.171, 0.221, 0, 'bronze', 'cushion')
        b.ball(glint, a, h, k + t * 0.114, 0.049, 0.048, 0.031, 0, 'foil')
      }
    }
  }
  cord(
    b.node,
    0x6a2c1f,
    [
      [-0.38, 0.398, d * 0.5 + 0.089],
      [-0.342, 0.297, d * 0.5 + 0.218],
      [0, 0.213, d * 0.5 + 0.298],
      [0.342, 0.297, d * 0.5 + 0.218],
      [0.38, 0.398, d * 0.5 + 0.089],
    ],
    0.058,
  )
  folio(b, 0.045, 0.882, -0.337, 0.893, 0.165, 0.594, 0x275360, -0.148)
  folio(b, 0.027, 1.036, -0.338, 0.784, 0.138, 0.562, 0x983e35, 0.052)
  softSpot(b.node, 5.673, 3.881, 0, 0.026, 0, 0.609)
  b.bake()
  const rug = decal(parent, 'wall', 7.324, 5.061, -6.241, 0.013, 2.657, {
    tile: 3,
    rot: [-PI / 2, 0.132, 0, 'YXZ'],
  })
  rug.material.roughness = 1
  return b.node
}

export function footstool(parent, f) {
  const b = new Craft(parent, f.x, 0, f.z)
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      b.put('pot', 0x78331b, s * 0.727, 0.24, t * 0.616, 0.21, 0.484, 0.194, [-0.13 * t, 0, 0.197 * s], 'oak')
    }
  b.box(0x9e562b, 0, 0.437, 0, f.w - 0.07, 0.165, f.d - 0.09, 0, 'oak', 'cushion')
  b.box(teal, 0, 0.563, 0, f.w, 0.319, f.d, 0, baltic('damask'), 'cushion')
  for (let j = 0; j < 7; j++)
    b.box(
      j % 2 ? teal : 0x165461,
      (j - 3) * 0.295,
      0.663,
      0,
      0.489,
      0.309,
      1.843,
      0,
      baltic('damask'),
      'cushion',
    )
  warmingQuilt(b.node, f.y)
  softSpot(b.node, 4.474, 3.979, 0, 0.02, 0, 0.51)
  b.bake()
  const r = new Craft(parent, 10.551, 0, f.z)
  for (let i = -8; i <= 8; i++) {
    r.box(0xe6bf9a, 0, 0.792, i * 0.205, 0.452, 1.48, 0.174, 0, 'glaze', 'cushion')
    if (i % 2 === 0) r.box(0xb78d6a, 0, 0.697, i * 0.205, 0.289, 1.28, 0.234, 0, 'bronze')
  }
  r.post(0xb16c41, [0.18, 1.39, -3.063], [0.18, 1.39, 4.317], 0.147, 'bronze')
  r.post(brass, [0.18, 0.174, -3.063], [0.18, 1.47, -3.063], 0.144, 'bronze')
  // Small bronze inlet flanges and an enamel shut-off wheel.
  for (const s of [-1, 1]) {
    const z = s * 1.79
    for (const y of [0.271, 1.295]) {
      r.post(0x9b4a21, [0.092, y, z - 0.281], [0.092, y, z + 0.275], 0.125, 'bronze')
      r.put('coin', brass, 0.092, y, z, 0.221, 0.067, 0.221, [PI / 2, 0, 0], 'bronze')
      r.put('coin', 0xac5728, 0.092, y, z + s * 0.058, 0.26, 0.061, 0.26, [PI / 2, 0, 0], 'bronze')
    }
    r.post(brass, [0.092, 0.27, z + s * 0.268], [0.092, 1.299, z + s * 0.268], 0.127, 'bronze')
    const dial = r.at(0.099, 1.316, z + 0.253 * s)
    dial.post(0x9b4a21, [0, 0, 0], [-0.455, 0, 0], 0.118, 'bronze')
    dial.put('hoop', 0x943823, -0.407, 0, 0, 0.365, 0.365, 0.455, [0, PI / 2, 0], 'glaze')
    for (let i = 0; i < 5; i++) {
      const angle = (TAU * i) / 5
      dial.post(0x943823, [-0.407, 0, 0], [-0.407, 0.169 * cos(angle), 0.169 * sin(angle)], 0.047, 'glaze')
    }
    dial.ball(brass, -0.474, 0, 0, 0.118, 0.145, 0.145, 0, 'foil')
  }
  for (let i = -8; i <= 8; i++) {
    for (const y of [0.166, 1.391]) {
      r.put('coin', 0xe8c496, 0, y, i * 0.205, 0.452, 0.226, 0.173, 0, 'glaze')
      r.ball(0xc49364, -0.217, y, i * 0.205, 0.049, 0.079, 0.063, 0, 'bronze')
    }
  }
  r.bake()
  halo(parent, 9.951, 1.061, 0.618, 0xf78e38, 4.23, 0.271)
  softSpot(parent, 2.117, 7.236, 10.48, 0.018, f.z, 0.521)
  const heat = new T.PointLight(0xffaa62, 4.81, 5)
  heat.position.set(9.26, 1.51, 0.304)
  parent.add(heat)
}

export function shelf(parent, a, profile) {
  const b = new Craft(parent)
  const { shelf: s, books: f } = a
  b.bar(honey, s.x, s.y - 0.109, s.z, s.w, 0.219, s.d)
  b.bar(0x7f391c, s.x, s.y - 0.249, s.z, s.w - 0.168, 0.124, s.d - 0.135)
  b.bar(0xb4703c, s.x, s.y - 0.149, s.z + s.d / 2 + 0.012, s.w - 0.059, 0.041, 0.044)
  for (const x of [-6.27, -1.658, 1.658, 6.27]) {
    b.bar(0x8e4527, x, 0.561, s.z + 0.769, 0.321, 1.139, 0.365)
    b.bar(0x76331b, x, 0.141, s.z + 0.771, 0.397, 0.266, 0.436)
    b.bar(0xb46632, x, 1.024, s.z + 0.784, 0.457, 0.311, 0.489)
    for (const j of [-1, 1])
      b.post(0x9e4b26, [x, 0.61, s.z + 0.752], [x + j * 0.51, 1.193, s.z + 0.752], 0.155, 'oak', true)
  }
  for (let i = 0; i < 4; i++) {
    const x = a.portals[i].x
    const front = s.z + s.d * 0.5
    b.bar(0x402a31, x, s.y - 0.123, front + 0.037, 1.138, 0.185, 0.037, 0, 'velvet')
    plaque(
      b,
      ['РИГА', 'ЕГИПЕТ', 'ЯПОНИЯ', 'ЛАПЛАНДИЯ'][i],
      x,
      s.y - 0.122,
      front + 0.057,
      0.961,
      0.166,
      0,
      ['red', 'chocolate', 'green', 'cobalt'][i],
    )
    for (let n = 0; n < 2; n++)
      b.ball(glint, x + (n - 0.5) * 1.043, s.y - 0.124, front + 0.067, 0.035, 0.035, 0.018)
    // Each plinth remains even when no pieces have been collected.
    b.box(0x192f40, x, s.y + 0.048, s.z - 0.554, 2.793, 0.089, 2.012)
    b.box(brass, x, s.y + 0.107, s.z - 0.554, 2.782, 0.029, 1.981, 0, 'foil')
    b.box(0x21384e, x, s.y + 0.163, s.z - 0.554, 2.749, 0.092, 1.949)
    for (let k = 0; k < 15; k++)
      for (let j = 0; j < 8; j++) {
        if (profile.placed[i] > 0) break
        b.put(
          'pole',
          0x274159,
          x + (k - 7) * 0.177,
          s.y + 0.229,
          s.z - 0.554 + (j - 3.5) * 0.184,
          0.095,
          0.063,
          0.095,
        )
      }
  }
  for (const i of [0, 1, 2]) {
    folio(
      b,
      f.x + [0, 0.071, -0.147][i],
      0.142 + i * 0.277,
      f.z,
      f.w - i * 0.179,
      0.277,
      f.d,
      [0x233d47, 0x963b33, 0x455944][i],
      [-0.102, 0.044, 0.118][i],
    )
  }
  softSpot(parent, 5.7, 2.34, f.x, 0.011, f.z, 0.72)
  softSpot(parent, 19.877, 4.382, 0, 0.009, s.z + 0.42, 0.596)
  b.bake()
}
export function artist(parent, a) {
  const b = new Craft(parent)
  const s = a.stool
  const x = s.x,
    z = s.z
  const ex = x + 0.438,
    ez = z - 1.371
  for (let j = 0; j < 3; j++) {
    const angle = (j / 3) * TAU
    b.post(
      honey,
      [x + sin(angle) * 0.574, 0, z + cos(angle) * 0.535],
      [x + sin(angle) * 0.419, 1.029, z + cos(angle) * 0.39],
      0.105,
      'oak',
    )
  }
  b.put('coin', honey, x, s.y - 0.084, z, s.w, 0.17, s.d, 0, 'oak')
  for (const [j, c] of [0xda4d32, 0xc0ad58, 0x344c89].entries()) {
    const u = ex - 0.823 + j * 0.236
    b.put('pole', c, u, 1.605, ez + 0.227, 0.186, 0.193, 0.181)
    b.put('pole', 0x999294, u, 1.724, ez + 0.227, 0.19, 0.04, 0.19, 0, 'foil')
  }
  for (const s of [-1, 1])
    b.post(0xc58339, [ex + s * 1.157, 0, ez + 0.364], [ex, 4.169, ez - 0.376], 0.144, 'oak', true)
  b.post(honey, [ex - 0.289, 0, ez - 1.211], [ex, 4.162, ez - 0.378], 0.118, 'oak', true)
  b.bar(0xb26734, ex, 1.447, ez + 0.148, 2.809, 0.12, 0.38)
  b.bar(0xd79c54, ex, 3.756, ez - 0.267, 0.636, 0.24, 0.315)
  b.ball(brass, ex, 3.743, ez - 0.11, 0.118)
  b.box(0xc7a480, ex, 2.591, ez - 0.031, 2.241, 2.281, 0.141, [-0.16, 0, 0], 'velvet')
  const riga = decal(b.node, 'paintings', 2.136, 2.166, ex, 2.598, ez + 0.046, {
    tile: 0,
    rot: [-0.16, 0, 0],
  })
  const reward = decal(b.node, 'conspiracy', 2.14, 2.166, ex, 2.598, ez + 0.046, {
    glow: 0.195,
    rot: [-0.16, 0, 0],
  })
  b.bake()
  return (unlocked) => {
    riga.visible = !unlocked
    reward.visible = unlocked
  }
}
export function homeObjects(scene, a) {
  const chair = armchair(scene, a.chair)
  luggage(scene, a.table)
  footstool(scene, a.footstool)
  const exhibit = artist(scene, a)
  const box = a.marks.find((m) => m.type === 'box')
  const cartonObj = carton(scene, box.x, 0, box.z)
  const items = a.trinkets.map((m) => teaService(scene, m))
  return {
    chair,
    step(profile) {
      cartonObj.position.set(box.x, box.y, box.z)
      cartonTilt(cartonObj, box)
      exhibit(profile.data.awards.includes('signature'))
      for (const update of items) update()
    },
  }
}
