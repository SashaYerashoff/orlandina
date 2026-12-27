import * as T from 'three'
import { asset, Craft, halo, TAU, turned, softSpot } from './craft.js'
import { patch, standard, sweep, group, color, smooth, table, vec } from './shape.js'
import { plaque } from './placard.js'
import { stringStar, parcel } from './north.js'
import { lantern } from './embers.js'

const { PI, sin, cos, min, max } = Math
const teal = 0x106262,
  ivory = 0xffe6a9,
  gold = 0xffad42,
  cool = 0x7affff,
  red = 0xe03031,
  band = 0x222944
const podZ = 0.03
const cross = [PI * 0.5, 0, 0]
const palette = () =>
  asset('mother-of-pearl', () =>
    standard(0xffffff, { vertexColors: true, metalness: 0.247, roughness: 0.27 }),
  )
function stabiliser(s) {
  return asset('lobed nacelle ' + s, () => {
    const profile = [
      [-1.276, 0.761, 0.231, 0, 0],
      [-1.222, 0.793, 0.226, 0.083, 0.061],
      [-0.927, 0.862, 0.114, 0.174, 0.144],
      [-0.257, 0.918, 0.063, 0.323, 0.224],
      [0.341, 0.919, 0.024, 0.322, 0.281],
      [0.766, 0.883, 0.003, 0.257, 0.239],
      [0.843, 0.876, 0, 0.197, 0.193],
    ]
    return patch(
      18,
      30,
      (u, v) => {
        const z = -1.276 + v * 2.119,
          a = TAU * u
        const x = table(profile, z, 1),
          y = table(profile, z, 2)
        const px = table(profile, z, 3) * sin(a),
          py = table(profile, z, 4) * cos(a)
        const tint = z < -0.917 || (z > 0.33 && z < 0.447) ? red : z > 0.721 ? band : ivory
        return [s * (x + px), y + py, z, color(tint).multiplyScalar(0.756 + 0.244 * cos(a))]
      },
      s > 0,
      true,
    )
  })
}
function fins(s) {
  return asset('postcat ear ' + s, () => {
    const outline = [
      [0, 0.429, 0.027, 0.221, 0.214],
      [0.114, 0.477, 0.094, 0.27, 0.198],
      [0.377, 0.55, 0.207, 0.174, 0.161],
      [0.556, 0.631, 0.294, 0.063, 0.098],
      [0.606, 0.662, 0.319, 0.002, 0.003],
    ]
    return patch(
      18,
      13,
      (u, v) => {
        const y = v * 0.606,
          a = u * TAU
        const x = table(outline, y, 1) + sin(a) * table(outline, y, 3)
        const z = table(outline, y, 2) + cos(a) * table(outline, y, 4)
        const tint = v < 0.21 ? teal : v > 0.371 && sin(PI * v) > 0.591 && cos(a) < -0.58 ? red : ivory
        return [x * s, y, z, color(tint)]
      },
      s < 0,
      true,
    )
  })
}
function hull(b) {
  const shell = asset('oblate mail capsule', () =>
    turned(
      [
        [0, -0.344],
        [0.269, -0.339],
        [0.484, -0.314],
        [0.796, -0.246],
        [1.028, -0.111],
        [1.046, -0.036],
        [1.029, 0.064],
        [0.959, 0.12],
        [0.742, 0.236],
        [0.497, 0.283],
        [0, 0.32],
      ],
      32,
    ),
  )
  b.put(shell, ivory, 0, 0, 0, 1, 1, 0.977, 0, 'foil')
  b.put('coin', band, 0, -0.061, 0, 2.132, 0.106, 2.077, 0, 'bronze')
  b.put('coin', red, 0, -0.123, 0, 2.105, 0.049, 2.059, 0, 'glaze')
  b.put('coin', gold, 0, 0.046, 0, 2.093, 0.057, 2.049, 0, 'foil')
  b.put('ring', gold, 0, 0.233, -0.03, 1.593, 1.53, 1.464, cross, 'bronze')
  b.ball(teal, 0, 0.213, -0.113, 1.486, 0.916, 1.24, 0, 'foil')
  b.ball(band, 0, 0.302, -0.391, 1.273, 0.746, 1.011, 0, 'glaze')
  for (let j = 0; j < 21; j++) {
    const a = (TAU * j) / 21
    b.put(
      'berry',
      j % 3 === 0 ? red : cool,
      1.074 * cos(a),
      -0.051,
      1.044 * sin(a),
      0.067,
      0.064,
      0.071,
      0,
      'text',
      false,
    )
  }
  for (const s of [-1, 1]) {
    b.put(stabiliser(s), 0xffffff, 0, 0, podZ, 1, 1, 1, 0, palette())
    b.put(fins(s), 0xffffff, 0, 0.279, -0.061, 1, 1, 1, 0, palette())
    const x = s * 0.879
    for (const [z, r, h, c] of [
      [0.814, 0.479, 0.106, band],
      [0.857, 0.496, 0.047, gold],
      [0.897, 0.419, 0.067, teal],
      [0.947, 0.481, 0.064, band],
      [0.997, 0.39, 0.036, cool],
    ]) {
      b.put('coin', c, x, 0, z, r, h, r, cross, c === cool ? 'text' : 'foil')
    }
    const arc = asset('engine coil ' + s, () =>
      sweep(
        [
          [s * 0.487, 0.123, 0.446],
          [s * 0.634, 0.311, 0.562],
          [s * 0.818, 0.328, 0.553],
          [s * 0.94, 0.241, 0.414],
        ],
        0.032,
        12,
        6,
      ),
    )
    b.put(arc, gold, 0, 0, 0, 1, 1, 1, 0, 'foil')
    for (let i = 0; i < 4; i++) {
      b.bar(teal, s * 1.221, 0.184, 0.128 - 0.114 * i, 0.022, 0.117, 0.034, [0, 0, s * 0.412], 'glaze')
    }
    // A cap, little whisker aerials and cyan navigation eyes.
    b.put(
      'berry',
      cool,
      s * 0.264,
      0.353,
      -0.841,
      0.19,
      0.272,
      0.104,
      [0, -s * 0.379, -0.196 * s],
      'text',
      false,
    )
    for (let j = 0; j < 2; j++) {
      const end = [s * (1.343 + 0.091 * j), 0.137 + j * 0.189, -0.776 - j * 0.327]
      b.post(gold, [s * 0.447, 0.267, -0.62], end, 0.023, 'foil')
      b.put('berry', j ? cool : red, ...end, 0.082, 0.084, 0.084, 0, 'text', false)
    }
  }
  b.put('berry', red, 0, 0.247, -0.892, 0.097, 0.077, 0.061, 0, 'glaze')
  b.put('coin', gold, 0, 0.653, -0.011, 0.527, 0.114, 0.527, 0, 'foil')
  b.put('pot', red, 0, 0.776, -0.011, 0.234, 0.179, 0.233, 0, 'glaze')
  b.put('berry', 0xffe9ac, 0, 0.889, -0.011, 0.154, 0.167, 0.154, 0, 'text', false)
  b.put('coin', band, 0, -0.317, 0, 0.696, 0.119, 0.697, 0, 'bronze')
  b.put('hoop', cool, 0, -0.384, 0, 0.617, 0.619, 0.757, cross, 'text', false)
  const logo = b.at(0, 0.326, 0.577)
  logo.bar(red, 0, 0, 0, 0.471, 0.268, 0.096, 0, 'glaze')
  plaque(logo, '42', 0, 0, 0.056, 0.426, 0.249, 0, 'red')
}
function exhaust(b) {
  const body = asset('ionic plume', () =>
    patch(
      16,
      11,
      (u, v) => {
        const a = TAU * u
        const radius = 0.133 * (1 - v ** 1.673)
        return [sin(a) * radius, cos(a) * radius, v, color(0xc3ffff).lerp(color(0x1344ff), v)]
      },
      true,
      true,
    ),
  )
  const material = asset(
    'electron glow',
    () =>
      new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.811,
        side: T.DoubleSide,
        forceSinglePass: true,
        toneMapped: false,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
  )
  for (const s of [-1, 1]) b.put(body, 0xffffff, 0.879 * s, 0, 0, 1, 1, 1, 0, material, false)
}

export function courier(parent, f) {
  const shell = new Craft(parent),
    jet = new Craft(shell.node, 0, 0, 1)
  const box = new Craft(parent)
  const wing = []
  hull(shell)
  exhaust(jet)
  jet.bake()
  for (const s of [-1, 1]) {
    wing.push(halo(shell.node, s * 0.879, 0, 1.074, cool, 1.373, 0.931))
  }
  shell.bake()
  shell.node.scale.setScalar(1.411)
  parcel(box, 0, 0, 0, 0.726, 0x07c3ca, 0xffcb37)
  stringStar(box, 0, 0.224, 0.271, 0.272)
  box.bake()
  const spark = halo(box.node, 0, 0.376, 0, 0x49fffe, 1.891, 0.811)
  const shade = softSpot(parent, 1.386, 1.451, 0, 0.021, 0, 0.513)
  lantern(shell.node, vec(0, -0.433, 0), {
    tint: 0x50faff,
    range: 5.278,
    power: 5.721,
    decay: 1.381,
    moving: true,
    flicker: 0.219,
  })
  return () => {
    const mail = f.parcel
    shell.node.visible = !!mail && mail.age < 3.326
    box.node.visible = !!mail && (mail.taken == null || mail.age - mail.taken < 0.396)
    shade.visible = !!mail && mail.away && box.node.visible
    if (!mail) return
    const { age: t, ship, box: b } = mail
    if (shell.node.visible) {
      shell.node.position.set(ship.x, ship.y + 0.241, ship.z)
      shell.node.rotation.set(ship.pitch, ship.yaw, ship.roll, 'YXZ')
      const thrust = 1 - smooth(t / 0.952) + smooth((t - 1.727) / 0.831)
      jet.node.scale.z = 0.391 + 0.069 * sin(t * 56) + 2.349 * thrust
      for (const glow of wing) glow.material.opacity = 0.731 + 0.14 * thrust + 0.073 * sin(t * 41.44)
    }
    if (!box.node.visible) return
    const take = mail.taken == null ? 0 : smooth((t - mail.taken) / 0.396)
    const lift = smooth((t - 2.116) / 0.46) * (0.061 + 0.036 * sin(t * 4.721))
    box.node.position.set(b.x, b.y + lift + take * 0.91, b.z)
    box.node.rotation.y = b.turn + lift * 3.165 + 2.013 * take
    box.node.scale.setScalar(1 - take * take)
    spark.scale.setScalar(1.641 + 0.249 * sin(t * 8.116) + take * 2)
    spark.material.opacity = (0.768 + 0.21 * sin(t * 5.176)) * (1 - take * take)
    if (shade.visible) {
      shade.position.set(b.x, 0.023, b.z)
      shade.material.uniforms.opacity.value = 0.621 * (1 - take) * max(0, 1 - b.y * 0.739)
    }
  }
}
