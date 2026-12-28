import { asset, Craft, halo } from './craft.js'
import { group, patch, sat, table } from './shape.js'

const { sin, cos, PI, abs, max } = Math
const sides = [-1, 1]
const jade = 0x1aba82,
  leaf = 0x78cd49,
  pine = 0x075857,
  gold = 0xffbb33,
  yellow = 0xffe890,
  cream = 0xffffdf,
  red = 0xf2302b,
  lapis = 0x16348a,
  turquoise = 0x07d0c0,
  ink = 0x211432

// Elliptical sections of the painted wooden carving, from snout to tail.
// Taper the nose in two stages and lift each corner of the smile.
function carve(b, key, tint, sections, lift = 0) {
  const g = asset('seb-' + key, () =>
    patch(
      32,
      32,
      (u, v) => {
        const a = 2 * PI * u,
          z = sections[0][0] + v * (sections.at(-1)[0] - sections[0][0])
        const x = table(sections, z, 1) * sin(a)
        const y = table(sections, z, 2) + table(sections, z, 3) * cos(a) + lift * x * x
        return [x, y, z]
      },
      true,
      true,
    ),
  )
  b.put(g, tint, 0, 0, 0, 1, 1, 1, 0, 'glaze')
}

function snout(parent) {
  const head = new Craft(parent, 0, -0.432, -1.554)
  carve(
    head,
    'cheeks',
    jade,
    [
      [-2.339, 0.008, 0.084, 0.008],
      [-2.265, 0.371, 0.093, 0.117],
      [-2.047, 0.559, 0.108, 0.194],
      [-1.827, 0.571, 0.106, 0.206],
      [-1.435, 0.503, 0.101, 0.142],
      [-1.144, 0.542, 0.113, 0.165],
      [-0.672, 0.73, 0.154, 0.311],
      [-0.323, 0.767, 0.161, 0.347],
      [0.144, 0.67, 0.117, 0.309],
      [0.487, 0.02, 0.049, 0.004],
    ],
    0.092,
  )
  const jaw = new Craft(head.node, 0, 0, -0.08)
  carve(
    jaw,
    'jaw',
    yellow,
    [
      [-2.192, 0.004, 0.022, 0.003],
      [-2.098, 0.36, -0.043, 0.098],
      [-1.874, 0.566, -0.078, 0.119],
      [-1.38, 0.507, -0.091, 0.122],
      [-0.748, 0.644, -0.101, 0.156],
      [-0.361, 0.702, -0.087, 0.222],
      [0.31, 0.141, -0.154, 0.032],
    ],
    0.054,
  )
  carve(
    jaw,
    'smile',
    0x551d3c,
    [
      [-2.204, 0.004, 0.045, 0.003],
      [-1.988, 0.531, 0.024, 0.051],
      [-1.844, 0.568, 0.021, 0.061],
      [-1.374, 0.516, 0.016, 0.043],
      [-1.032, 0.561, 0.04, 0.052],
      [-0.576, 0.697, 0.075, 0.061],
      [-0.477, 0.56, 0.109, 0.02],
    ],
    0.045,
  )
  const eyes = []
  for (const s of sides) {
    for (const [x, z, r] of [
      [0.479, -2.134, 0.103],
      [0.567, -1.79, 0.149],
      [0.493, -1.387, 0.131],
      [0.577, -1.042, 0.105],
    ]) {
      head.put('sprig', cream, x * s, 0.037, z, r, r * 1.41, r, [PI, 0, 0.07 * s], 'glaze')
    }
    const nose = head.at(s * 0.252, 0.276, -2.038, 0.223 * s)
    nose.ball(leaf, 0, 0, 0, 0.284, 0.184, 0.328, 0, 'glaze')
    nose.ball(pine, 0, 0.082, -0.025, 0.117, 0.041, 0.159, [-0.28, 0, 0], 'glaze')
    for (let i = 0; i < 5; i++) {
      head.put(
        'berry',
        i % 2 === 0 ? leaf : pine,
        (0.632 + 0.045 * i) * s,
        0.263 + 0.071 * sin(i * 2.581),
        -0.913 + 0.215 * i,
        0.056,
        0.065,
        0.092,
        0,
        'glaze',
      )
    }
    head.ball(jade, s * 0.459, 0.454, -0.589, 0.66, 0.793, 0.787, 0, 'glaze')
    head.ball(leaf, s * 0.473, 0.492, -0.629, 0.633, 0.753, 0.747, 0, 'glaze')
    const eye = new Craft(head.node, s * 0.572, 0.541, -0.741)
    eye.node.rotation.y = -s * 0.799
    eye.ball(cream, 0, 0, 0, 0.513, 0.58, 0.453, 0, 'glaze')
    eye.ball(gold, -0.018 * s, 0, -0.168, 0.398, 0.443, 0.156, 0, 'glaze')
    eye.ball(ink, -0.019 * s, 0.007, -0.182, 0.327, 0.36, 0.19, 0, 'glaze')
    eye.ball(0xffffff, 0.029, 0.093, -0.263, 0.121, 0.113, 0.044, 0, 'glaze')
    eye.ball(0xffffff, -0.093, -0.037, -0.269, 0.048, 0.048, 0.028, 0, 'glaze')
    eyes.push(eye.bake())
    head.ball(0x075343, 0.479 * s, 0.851, -0.695, 0.38, 0.094, 0.132, [0, 0.12 * s, -0.182 * s], 'glaze')
  }
  // Sun disc between the raised eyes, set in a striped lapis headband.
  const crown = head.at(0, 0.502, -0.211, 0).tilt(0.274)
  crown.put('pot', gold, 0, 0.086, 0, 0.567, 0.206, 0.438, 0, 'foil')
  crown.put('coin', lapis, 0, 0.098, 0, 0.527, 0.074, 0.416, 0, 'glaze')
  crown.put('hoop', gold, 0, 0.349, 0, 0.512, 0.512, 0.812, 0, 'foil')
  crown.ball(red, 0, 0.349, 0, 0.427, 0.427, 0.164, 0, 'glaze')
  crown.ball(yellow, -0.081, 0.453, -0.07, 0.084, 0.064, 0.027, 0, 'glaze')
  head.bake()
  jaw.bake()
  return (t, r) => {
    const idle = r.arrived ? 1 : 1 - sat(r.time * 1.672)
    const turn = (r.arrived ? -0.752 : -1.099) * idle
    const blink = max(0, 1 - abs(((t + 0.1) % 3.633) - 1.42) * 12.74)
    for (const eye of eyes) eye.scale.y = 1 - 0.948 * blink
    head.node.rotation.set(
      0.038 * sin(4.82 * t) + 0.204 * idle,
      turn + 0.084 * sin(3.721 * t),
      0.065 * sin(t * 2.61),
      'YXZ',
    )
    jaw.node.rotation.x = -0.017 - idle * 0.068 * max(0, sin(t * 3.71))
  }
}

function tail(parent) {
  const links = []
  let prev = parent
  for (let i = 0; i < 6; i++) {
    const w = 1.36 - 0.211 * i,
      h = 0.769 - 0.109 * i
    const piece = new Craft(prev, 0, i === 0 ? -0.512 : 0, i === 0 ? 1.539 : 0.403 - 0.018 * i)
    piece.ball(i % 2 ? 0x129d65 : jade, 0, 0, 0.206, w, h, 0.937 - 0.05 * i, [0, 0, 0], 'glaze')
    for (const s of sides) {
      const size = 1 - i * 0.114
      piece.put(
        'sprig',
        i === 2 ? gold : leaf,
        0.214 * s * w,
        0.422 * h,
        0.183,
        0.421 * size,
        0.388 * size,
        0.438 * size,
        [0.533, 0, -s * 0.196],
        'glaze',
      )
    }
    prev = piece.bake()
    links.push(prev)
  }
  return (t, r) => {
    const phase = t * 2.487 + 3.132 * r.time
    links.forEach((link, i) => {
      link.rotation.y = (0.157 + 0.052 * r.v) * sin(phase - i * 0.892)
      link.rotation.x = -0.034 * cos(phase * 0.77 - i * 0.556)
    })
  }
}

// Alternating paddle strokes and leather cuffs with brass studs.
function paw(parent, s, z) {
  const leg = new Craft(parent, s * 0.981, -0.538, z)
  leg.ball(pine, s * 0.217, 0, 0, 0.807, 0.387, 0.571, 0, 'glaze')
  leg.ball(jade, s * 0.461, 0.019, 0.026, 0.857, 0.401, 0.559, -s * 0.168, 'glaze')
  leg.put('pole', gold, s * 0.628, 0.023, 0.071, 0.469, 0.15, 0.534, [0, -s * 0.168, PI / 2], 'foil')
  leg.ball(leaf, s * 0.86, 0.003, 0.146, 0.522, 0.289, 0.627, 0, 'glaze')
  for (let i = -1; i <= 1; i++) {
    leg.ball(
      jade,
      s * (1.025 - 0.054 * abs(i)),
      0.028,
      0.14 + i * 0.195,
      0.367,
      0.19,
      0.191,
      -s * i * 0.293,
      'glaze',
    )
    leg.ball(
      yellow,
      s * (1.166 - 0.058 * abs(i)),
      0.02,
      0.14 + i * 0.241,
      0.156,
      0.083,
      0.111,
      -s * i * 0.293,
      'glaze',
    )
  }
  leg.bake()
  return (t, r) => {
    const u = t * 2.861 + r.time * 2.163 + (s * z > 0 ? PI : 0)
    leg.node.rotation.set(
      0.099 * cos(u),
      -s * (0.154 + (0.087 + 0.395 * r.v) * sin(u)),
      s * (-0.139 + 0.164 * cos(u)),
    )
  }
}

function saddle(b, f) {
  const w = f.w,
    d = f.d
  carve(b, 'belly', jade, [
    [-2.076, 0.026, -0.498, 0.021],
    [-1.819, 0.762, -0.456, 0.358],
    [-1.256, 1.139, -0.574, 0.474],
    [0, 1.352, -0.611, 0.545],
    [1.344, 1.126, -0.591, 0.511],
    [1.899, 0.731, -0.509, 0.344],
    [2.12, 0.092, -0.491, 0.072],
  ])
  b.put('cushion', pine, 0, -0.231, 0, w + 0.109, 0.337, d + 0.179, 0, 'glaze')
  b.put('cushion', gold, 0, -0.147, 0, w + 0.053, 0.237, d + 0.097, 0, 'foil')
  b.put('cushion', lapis, 0, -0.081, 0, w, 0.159, d, 0, 'glaze')
  b.put('cushion', turquoise, 0, -0.058, 0, w - 0.315, 0.121, d - 0.354, 0, 'glaze')
  b.put('cushion', lapis, 0, -0.042, 0, w - 0.48, 0.092, d - 0.514, 0, 'velvet')
  for (const s of sides) {
    for (let i = -4; i <= 4; i++)
      b.box(
        i % 2 ? turquoise : gold,
        s * (w / 2 - 0.11),
        -0.006,
        i * 0.288,
        0.134,
        0.02,
        0.127,
        PI / 4,
        'foil',
      )
    for (let i = -3; i <= 3; i++)
      b.box(i % 2 ? red : gold, i * 0.287, -0.006, s * (d / 2 - 0.125), 0.115, 0.021, 0.123, PI / 4, 'foil')
    for (let j = -1; j <= 1; j++) {
      b.ball(leaf, s * 1.266, -0.391, j * 0.286, 0.211, 0.186, 0.217, 0, 'glaze')
    }
  }
  const rug = b.at(0, 0.009, 0).tilt(PI / 2)
  rug.put('ring', gold, 0, 0, 0, 1.27, 1.27, 0.296, 0, 'foil')
  rug.put('coin', yellow, 0, 0, 0, 0.673, 0.017, 0.673, [PI / 2, 0, 0], 'foil')
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6
    rug.ball(gold, 0.469 * sin(a), 0.469 * cos(a), 0, 0.118, 0.222, 0.013, [0, 0, -a], 'foil')
  }
}

export function sebek(b, f) {
  saddle(b, f)
  const move = [snout(b.node), tail(b.node)]
  for (const s of sides) for (const z of [-1.073, 1.057]) move.push(paw(b.node, s, z))
  return (t) => {
    for (const update of move) update(t, f.ferry)
  }
}

function scarab(parent) {
  const unit = group(parent)
  const b = new Craft(unit)
  b.ball(gold, 0, 0, 0, 0.692, 0.815, 0.59, 0, 'foil')
  b.ball(lapis, 0, 0, 0.08, 0.583, 0.698, 0.524, 0, 'glaze')
  b.ball(turquoise, 0, 0.222, 0.183, 0.532, 0.248, 0.338, 0, 'glaze')
  b.ball(gold, 0, 0.37, 0, 0.316, 0.258, 0.31, 0, 'foil')
  b.put('hoop', gold, 0, 0.637, 0, 0.479, 0.479, 0.605, 0, 'foil')
  b.ball(0xff442a, 0, 0.637, 0, 0.401, 0.401, 0.236, 0, 'glaze')
  const wings = []
  for (const s of sides) {
    b.ball(turquoise, s * 0.117, -0.097, 0.236, 0.191, 0.377, 0.193, [0, 0, s * -0.219], 'glaze')
    const w = new Craft(unit, s * 0.297, 0.113, 0)
    for (let j = 0; j < 4; j++) {
      const angle = 0.486 - j * 0.216
      const length = 0.893 - 0.123 * j
      const feather = w.at(0, -j * 0.074, 0).tilt(0, s * angle)
      feather.ball(gold, s * length * 0.5, 0, 0, length, 0.242 - j * 0.021, 0.125, 0, 'foil')
      feather.ball(
        j % 2 ? lapis : turquoise,
        s * length * 0.528,
        0,
        0.027,
        length * 0.779,
        0.167 - j * 0.022,
        0.104,
        0,
        'glaze',
      )
    }
    wings.push(w.bake())
  }
  b.bake()
  const gleam = halo(unit, 0, 0.642, 0.121, 0xffcf45, 1.472)
  return (t, r, g, p) => {
    const active = r.active || p.lastGround === r.f
    const fade = g.state ? g.flash / (g.state > 0 ? 0.471 : 0.362) : 1
    unit.visible = active && fade > 0 && p.z - g.z < 32 && p.z - g.z > -3.1
    if (!unit.visible) return
    const a = t * 3.861 + g.i
    unit.position.set(g.x, g.y + sin(a) * 0.064 + (g.state > 0 ? 1 : -1) * 1.228 * (1 - fade), g.z)
    unit.rotation.set(0.084 * sin(a), 0.382 + r.v * 0.573 + 0.214 * cos(a) + 6.28 * (1 - fade), 0.09 * cos(a))
    unit.scale.setScalar((g.high ? 1 : 0.898) * fade)
    for (let j = 0; j < 2; j++) wings[j].rotation.z = sides[j] * 0.326 * sin(3.18 * a)
    gleam.material.opacity = 0.58 + 0.302 * cos(2.21 * a)
  }
}

export function sunTrail(scene, r) {
  const jewels = r.gems.map(() => scarab(scene))
  return (t, p) => r.gems.forEach((g, i) => jewels[i](t, r, g, p))
}
