import * as T from 'three'
import { color, group, mesh, patch, standard, sweep, vec } from './shape.js'
import { folio } from './bindery.js'
import { brass, glint, honey, walnut } from './props.js'
import { asset, Craft, softSpot, TAU, turned } from './craft.js'
import { sculpture } from './sculpture.js'
import { plaque } from './placard.js'
import { playerDeck, sleeve } from '../play/records.js'
import { saturate } from '../cat/kinematics.js'

const { sin, cos, PI, max, min } = Math
const black = 0x291e25,
  rust = 0xa8581e
const yaw = 0.429
// The brass bell opens in ten scallops. The radial seams follow the same
// surface all the way to the rolled lip. Deep down the throat it tends
// towards black even when looking into the bell in full sunlight.
function bell() {
  const d = sculpture()
  function point(t, a) {
    const lobe = (1 - cos(a * 10)) * 0.5
    const radius = 0.066 + 0.076 * t + 0.181 * t * t + 0.448 * t ** 4.867
    const r = radius * (1 + t ** 1.36 * (0.147 * lobe ** 0.62 - 0.067))
    const z = (t - 0.417) * 1.14 + 0.078 * lobe ** 0.711 * t ** 2.88
    const x = r * cos(a),
      y = r * sin(a)
    return [x - 0.157, z * 0.474 + y * 0.881 + 1.328, z * 0.881 - y * 0.474 - 0.032]
  }
  d.coat(
    patch(
      140,
      46,
      (u, t) => {
        const a = TAU * u
        const paint = color(0xffbb39).lerp(color(0xc25618), 0.19 + 0.166 * cos(10 * a) + 0.098 * sin(t * 39))
        paint.multiplyScalar((0.007 + 0.988 * t ** 1.831) * (0.936 + 0.087 * cos(91 * t)))
        return [...point(t, a), paint]
      },
      true,
      true,
    ),
  )
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU
    d.line(
      Array.from({ length: 22 }, (_, j) => point(0.33 + (j / 21) * 0.667, a)),
      (t) => 0.003 + 0.009 * t,
      glint,
      21,
      6,
    )
  }
  for (const v of [0.631, 0.673, 0.872, 0.892, 1]) {
    const edge = Array.from({ length: 150 }, (_, i) => point(v, (TAU * i) / 150))
    d.coat(sweep(edge, v === 1 ? 0.021 : 0.005, 140, 7, true), v === 1 || v === 0.673 ? glint : rust)
  }
  const tube = [
    [0.448, 0.517, -0.476],
    [0.448, 0.926, -0.476],
    [0.424, 1.029, -0.548],
    [0.277, 1.096, -0.617],
    [0.069, 1.058, -0.631],
    [-0.121, 1.031, -0.563],
    point(0, 0).map((a, i) => (i === 0 ? a - 0.066 : a)),
    [-0.157, 1.144, -0.371],
  ]
  d.line(tube, (t) => 0.055 + 0.013 * t, brass, 44, 13)
  return d.combine()
}

function phonograph(o) {
  const b = new Craft(o)
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      b.put('coin', walnut, 0.521 * s, 0.071, 0.452 * t, 0.164, 0.123, 0.164, 0, 'oak')
      b.put('pole', brass, 0.521 * s, 0.049, 0.452 * t, 0.172, 0.028, 0.172, 0, 'foil')
      for (const y of [0.179, 0.393])
        b.put('pole', glint, 0.551 * s, y, 0.463 * t, 0.114, 0.046, 0.114, 0, 'foil')
      b.put('pole', brass, 0.551 * s, 0.288, 0.463 * t, 0.084, 0.257, 0.084, 0, 'bronze')
    }
    for (let i = -1; i <= 1; i++) {
      b.bar(0x441923, 0.366 * s, 0.284 + i * 0.045, 0.483, 0.201, 0.039, 0.037)
      b.bar(brass, 0.366 * s, 0.268 + i * 0.045, 0.503, 0.21, 0.011, 0.014, 0, 'foil')
    }
  }
  for (const [w, h, y, c, mat] of [
    [1.141, 0.272, 0.287, walnut],
    [1.256, 0.097, 0.119, honey],
    [1.193, 0.032, 0.078, brass, 'foil'],
    [1.293, 0.023, 0.163, glint, 'foil'],
    [1.237, 0.093, 0.436, honey],
    [1.309, 0.031, 0.478, glint, 'foil'],
    [1.36, 0.041, 0.508, walnut],
  ])
    b.box(c, 0, y, 0, w, h, w - 0.19, 0, mat || 'oak')
  plaque(b, 'RĪGA', 0, 0.284, 0.489, 0.384, 0.142, 0, 'green')
  b.put('coin', rust, 0.662, 0.301, 0.073, 0.128, 0.077, 0.128, [0, 0, PI / 2], 'bronze')
  b.post(brass, [0.537, 0.298, 0.073], [0.804, 0.298, 0.073], 0.054, 'foil')
  b.post(brass, [0.804, 0.298, 0.073], [0.804, 0.104, 0.116], 0.052, 'foil')
  b.post(black, [0.788, 0.104, 0.116], [0.977, 0.104, 0.116], 0.077, 'oak')
  b.ball(glint, 0.977, 0.104, 0.116, 0.061, 0.061, 0.061, 0, 'foil')
  for (const [y, w, h] of [
    [0.537, 0.214, 0.072],
    [0.589, 0.173, 0.087],
    [0.624, 0.183, 0.034],
    [0.871, 0.149, 0.032],
    [0.919, 0.177, 0.034],
  ]) {
    b.put('coin', brass, 0.448, y, -0.476, w, h, w, 0, 'foil')
  }
  b.put('coin', black, -0.058, 0.545, 0.044, 1.075, 0.034, 1.075, 0, 'velvet')
  b.put('coin', glint, -0.058, 0.568, 0.044, 1.068, 0.018, 1.068, 0, 'foil')
  b.put(
    asset('phonograph flower', bell),
    0xffffff,
    0,
    0,
    0,
    1,
    1,
    1,
    0,
    asset('phonograph brass', () =>
      standard(0xffffff, { vertexColors: true, metalness: 0.326, roughness: 0.296, side: T.DoubleSide }),
    ),
  )
  b.bake()
}

function spindle(o) {
  const b = new Craft(o, -0.058, 0.593, 0.044)
  const shellac = asset('shellac', () => standard(0xffffff, { metalness: 0.281, roughness: 0.251 }))
  const circle = asset('78rpm', () => new T.CylinderGeometry(0.5, 0.5, 1, 72))
  b.put(circle, 0x151220, 0, 0, 0, 1.012, 0.025, 1.012, 0, shellac)
  for (let i = 0; i < 23; i++) {
    const r = 0.363 + 0.0287 * i
    b.put('ring', i % 4 ? 0x292639 : 0x544649, 0, 0.013, 0, r, r, 0.074, [-PI / 2, 0, 0], shellac)
  }
  b.put('coin', 0xffe6aa, 0, 0.015, 0, 0.361, 0.007, 0.361, 0, 'foil')
  b.put('pole', brass, 0, 0.058, 0, 0.039, 0.084, 0.039, 0, 'foil')
  for (const side of [1, -1]) {
    b.put('berry', 0xfff0ac, 0.091 * side, 0.026, 0, 0.038, 0.007, 0.038, 0, 'foil')
    for (let j = 0; j < 3; j++)
      b.put('berry', 0xfff0ac, 0.091 * side + (j - 1) * 0.025, 0.026, -0.036, 0.016, 0.005, 0.021, 0, 'foil')
  }
  b.bake()
  const label = mesh(
    b.node,
    asset('78 label', () => new T.CylinderGeometry(0.164, 0.164, 0.005, 40)),
    standard(0xffffff),
    0,
    0.021,
    0,
  )
  const arm = new Craft(o, 0.448, 0.769, -0.476)
  arm.ball(brass, 0, 0, 0, 0.171, 0.171, 0.171, 0, 'foil')
  arm.put(
    asset('phonograph arm', () =>
      sweep(
        [
          [0, 0, 0],
          [0.039, 0, 0.11],
          [0.033, 0.013, 0.323],
          [0.006, 0.017, 0.552],
          [-0.058, 0.001, 0.618],
          [-0.111, 0, 0.612],
        ],
        0.041,
        23,
        11,
      ),
    ),
    glint,
    0,
    0,
    0,
    1,
    1,
    1,
    0,
    'foil',
  )
  for (const [x, w, c] of [
    [-0.101, 0.212, brass],
    [-0.151, 0.197, black],
    [-0.171, 0.144, brass],
    [-0.193, 0.074, glint],
  ]) {
    arm.put('coin', c, x, 0, 0.612, w, 0.049, w, [0, 0, PI / 2], 'foil')
  }
  arm.post(0x513b36, [-0.134, -0.067, 0.612], [-0.178, -0.167, 0.596], 0.018, 'bronze')
  arm.bake()
  return (deck) => {
    const f = saturate(deck.change / 0.639)
    const lift = sin(PI * saturate((f - 0.196) / 0.596)) ** 2
    b.node.rotation.y = -deck.spin
    b.node.position.y = 0.593 + lift * 0.095
    label.material.color.setHex(sleeve[deck.slot][2])
    arm.node.rotation.x = -0.26 * sin(PI * f) ** 0.651
    arm.node.rotation.y = 0.344 * sin(PI * f) ** 1.421 - 0.244 * saturate(deck.last / 60)
  }
}
function pedestal(o) {
  const b = new Craft(o, 0, -1.886, 0)
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const x = 0.746 * s,
        z = 0.622 * t
      b.bar(walnut, x, 0.912, z, 0.174, 1.839, 0.174)
      for (const y of [0.097, 0.394, 1.334, 1.644]) {
        b.bar(honey, x, y, z, 0.225, 0.121, 0.225)
        b.bar(brass, x, y + 0.052, z, 0.236, 0.026, 0.236, 0, 'foil')
      }
    }
  for (const y of [0.308, 1.138, 1.812]) {
    b.bar(honey, 0, y, 0, 1.817, 0.147, 1.565)
    b.bar(0x783321, 0, y - 0.045, 0.778, 1.797, 0.036, 0.027)
  }
  for (const s of [-1, 1]) {
    b.box(0x723325, s * 0.353, 1.493, 0, 0.681, 0.439, 1.379, 0, 'oak')
    b.bar(honey, s * 0.353, 1.493, 0.71, 0.599, 0.367, 0.066)
    b.ball(brass, s * 0.353, 1.493, 0.769, 0.109, 0.105, 0.114, 0, 'foil')
  }
  for (let i = 0; i < 4; i++)
    folio(
      b,
      -0.019,
      0.474 + i * 0.163,
      0.051,
      1.083,
      0.161,
      0.948,
      [0x485a52, 0xa8412a, 0x293d53, 0x89393a][i],
      sin(i * 11) * 0.144,
    )
  b.bake()
  softSpot(o, 3.669, 3.232, 0, -1.879, 0, 0.628)
  softSpot(o, 1.822, 1.673, 0, 0.006, 0, 0.803)
}
export function stillLife(o) {
  phonograph(o)
  spindle(o)({ change: 0, spin: 0, slot: 0, last: 0 })
}

export function gramophone(scene) {
  const { x, y, z } = playerDeck
  const o = group(scene, x, y, z)
  o.rotation.y = yaw
  pedestal(o)
  phonograph(o)
  return spindle(o)
}
