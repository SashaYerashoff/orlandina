import { Craft, asset, halo, softSpot, turned } from './craft.js'
import { group } from './shape.js'
import { bellFound, striker } from '../play/bells.js'
const { cos, sin, PI, exp, max } = Math
const gold = 0xffba39,
  brass = 0xb86022,
  cream = 0xffebbe,
  green = 0x187577,
  oxblood = 0x952d21
const flat = [PI / 2, 0, 0]
const tints = [0x087974, 0x1c5487, 0xf35435, 0x268e66]

function canvas(b, f, fixed) {
  const { w, d } = f
  const stripe = f.walk.n % 2 ? 0x238b87 : 0xd54d3d
  const base = fixed.at(-w / 2 + 0.24, -0.248, 0)
  base.bar(0xa06241, -1.62, -4.593, 0, 4.29, 9.21, d - 0.07, 0, 'stone')
  // Sheet copper on the wall cap, and a narrow rail along the outer edge.
  base.bar(0x3b877f, -1.666, 0.159, 0, 4.314, 0.158, d - 0.06, 0, 'bronze')
  // A pair of lit dormer windows and a window box make the dividing
  // rail read as the end of the playable canvas even from above.
  const cottage = base.at(-2.39, 0.24, 0)
  const paint = [0xf8c58c, 0x93c6b8, 0xf6a37a, 0xffdbac][f.walk.n]
  cottage.bar(paint, 0, 0.645, 0, 2.4, 1.34, d * 0.82, 0, 'stone')
  for (const side of [-1, 1]) {
    const z = side * d * 0.214
    cottage.bar(cream, 1.222, 0.68, z, 0.13, 0.989, 0.924)
    cottage.bar(0x2d4556, 1.288, 0.68, z, 0.083, 0.896, 0.78, 0, 'glaze')
    cottage.bar(0xfdce7f, 1.341, 0.68, z, 0.025, 0.761, 0.612, 0, 'bulb')
    cottage.bar(cream, 1.36, 0.68, z, 0.035, 0.816, 0.061)
    cottage.bar(cream, 1.36, 0.77, z, 0.036, 0.053, 0.68)
    cottage.bar(0x813e34, 1.44, 0.233, z, 0.41, 0.267, 0.975)
    cottage.bar(0x26524b, 1.454, 0.394, z, 0.418, 0.141, 1.032)
    for (let i = 0; i < 5; i++) {
      const dz = z + (i - 2) * 0.191
      cottage.ball(0x3c834c, 1.46, 0.484, dz, 0.284, 0.229, 0.206)
      cottage.ball(i % 2 ? 0xf64244 : 0xffe6a1, 1.574, 0.55 + 0.07 * cos(i * 3), dz, 0.139)
    }
    const slope = cottage.at(side * 0.699, 1.625, 0).tilt(0, -side * 0.461)
    slope.bar(0x194c51, 0, 0, 0, 1.614, 0.144, d * 0.921, 0, 'bronze')
    slope.bar(0x488c84, 0, 0.086, 0, 1.614, 0.048, d * 0.921, 0, 'bronze')
    for (let i = 0; i <= 7; i++) slope.bar(0x316666, 0, 0.126, (i - 3.5) * d * 0.126, 1.627, 0.047, 0.049)
  }
  cottage.post(0x9f673e, [0, 1.997, -d * 0.462], [0, 1.997, d * 0.462], 0.101)
  for (const z of [-1, 0, 1]) {
    base.post(0x21384a, [0.221, 0, z * d * 0.423], [0.221, 0.872, z * d * 0.423], 0.059)
    base.ball(gold, 0.221, 0.876, z * d * 0.423, 0.111)
  }
  base.post(0x21384a, [0.221, 0.784, -d * 0.423], [0.221, 0.784, d * 0.423], 0.067)
  for (let i = 0; i < 6; i++)
    base.put(
      'hoop',
      0x264252,
      0.221,
      0.544,
      d * (i - 2.5) * 0.136,
      0.406,
      0.39,
      0.404,
      [0, PI / 2, 0],
      'bronze',
    )
  for (const s of [-1, 1]) {
    base.post(0x244d56, [0.44, -1.613, s * d * 0.328], [w - 0.38, -0.049, s * d * 0.328], 0.088)
    base.post(brass, [0.44, -0.088, s * d * 0.328], [0.44, -1.68, s * d * 0.328], 0.13)
    base.bar(cream, -1.557, s < 0 ? -0.293 : -0.079, 0, 4.427, 0.124, d)
    base.bar(0x583926, 0.543, -2.445, s * 0.21 * d, 0.104, 3.682, 0.907, 0, 'stone')
  }
  for (let i = 0; i < 11; i++) {
    const c = i % 2 ? cream : stripe
    const z = ((i - 5) * d) / 11
    b.bar(c, 0, -0.061, z, w, 0.12, d / 11 + 0.005, 0, 'velvet')
    b.ball(c, w * 0.5 - 0.036, -0.129, z, 0.113, 0.431, d / 11 + 0.012, 0, 'velvet')
    b.bar(c, ((i - 5) * w) / 11, -0.129, d * 0.5 - 0.018, w / 11 + 0.003, 0.24, 0.051, 0, 'velvet')
    b.ball(c, ((i - 5) * w) / 11, -0.193, d * 0.5 - 0.018, w / 11 + 0.002, 0.255, 0.056, 0, 'velvet')
  }
  b.bar(gold, 0, -0.035, d * 0.5, w, 0.034, 0.057, 0, 'foil')
}
function sunColumn(b, f) {
  const { w, d } = f
  const r = w * 0.728
  b.put('pole', 0xc0773a, 0, -5.7, 0, r, 10.28, r, 0, 'stone')
  for (let j = 0; j < 14; j++) {
    const a = (PI * j) / 7
    b.put('pole', 0xf3b568, sin(a) * r * 0.493, -5.55, cos(a) * r * 0.493, 0.222, 10.5, 0.222, 0, 'stone')
  }
  for (const [offset, width, height, c] of [
    [-1.6, 0.862, 0.22, 0x26657c],
    [-1.42, 0.89, 0.11, gold],
    [-1.19, 0.899, 0.3, 0xba5832],
    [-1, 0.927, 0.14, gold],
    [-0.784, 0.949, 0.314, green],
    [-0.534, 0.964, 0.187, 0xffd469],
  ]) {
    b.put('coin', c, 0, offset, 0, w * width, height, w * width, 0, 'foil')
  }
  b.bar(0xf9cb82, 0, -0.24, 0, w, 0.471, d, 0, 'stone')
  b.bar(0x154066, 0, -0.296, 0, w + 0.011, 0.172, d + 0.011)
  for (const s of [-1, 1]) {
    b.bar(gold, 0, -0.141, s * d * 0.5, w, 0.057, 0.032, 0, 'foil')
    b.bar(0x176878, 0, -0.005, s * (d / 2 - 0.157), w - 0.245, 0.021, 0.111)
  }
  for (const s of [-1, 1]) {
    b.bar(0x176878, s * (w / 2 - 0.157), -0.005, 0, 0.111, 0.021, d - 0.245)
    for (const z of [-1, 1]) {
      const x = s * (w / 2 - 0.225),
        v = z * (d / 2 - 0.225)
      b.put('slab', brass, x, 0.019, v, 0.27, 0.032, 0.27, [0, 0.785, 0], 'foil')
      b.put('slab', 0x1c7193, x, 0.043, v, 0.16, 0.026, 0.16, [0, 0.785, 0], 'glaze')
    }
  }
  for (let j = -5; j <= 5; j++)
    b.put('slab', gold, j * w * 0.083, -0.286, d / 2 + 0.018, 0.115, 0.115, 0.04, [0, 0, 0.785], 'foil')
}
function bridge(b, f) {
  const { w, d } = f
  for (const side of [-1, 1]) {
    const x = side * (w * 0.5 - 0.233)
    b.bar(oxblood, x, -0.246, 0, 0.26, 0.267, d + 0.06)
    for (const z of [-0.314, 0.314]) {
      b.put('pole', 0x542a22, x, -2.575, z * d, 0.227, 4.96, 0.227, 0, 'oak')
      b.put('coin', gold, x, -0.49, z * d, 0.28, 0.136, 0.28, 0, 'foil')
    }
    b.post(0x992d21, [-x, -0.37, -d * 0.29], [x, -1.98, -d * 0.29], 0.132, 'oak', true)
  }
  for (let j = -5; j <= 5; j++)
    b.bar(j % 2 ? 0xde6d3c : 0xed8956, 0, -0.071, (j * d) / 11, w, 0.142, d / 11 - 0.012, 0, 'oak')
  const s = f.walk.n % 2 ? -1 : 1
  const lamp = b.at(s * (w * 0.5 - 0.097), 0, -d * 0.297)
  lamp.bar(oxblood, 0, 0.524, 0, 0.092, 1.05, 0.092)
  lamp.ball(0xff8c35, 0, 0.672, 0, 0.383, 0.635, 0.383, 0, 'bulb')
  for (let i = -1; i <= 1; i++)
    lamp.put(
      'coin',
      i ? 0x411f31 : 0xffef99,
      0,
      0.674 + i * 0.301,
      0,
      i ? 0.269 : 0.395,
      i ? 0.085 : 0.038,
      i ? 0.269 : 0.395,
    )
  halo(b.node, s * (w * 0.5 - 0.097), 0.718, -d * 0.297, 0xff9a48, 1.53, 0.44)
}
function present(b, f) {
  const { w, d } = f
  const tint = [0xa91e3b, 0x159579, 0x911736][f.walk.n]
  b.box(tint, 0, -0.773, 0, w - 0.153, 1.426, d - 0.149, 0, 'glaze')
  b.bar(0x66162c, 0, -0.358, 0, w - 0.1, 0.083, d - 0.101)
  b.box(tint, 0, -0.194, 0, w, 0.313, d)
  const ribbon = f.walk.n === 1 ? cream : gold
  for (const z of [-1, 1]) {
    b.bar(ribbon, z * 0.07, -0.777, z * (d / 2 - 0.059), 0.46, 1.41, 0.054, 0, 'foil')
    b.bar(ribbon, z * w * 0.5, -0.177, 0, 0.028, 0.309, 0.46, 0, 'foil')
    b.bar(ribbon, 0, -0.177, z * d * 0.5, 0.47, 0.309, 0.023, 0, 'foil')
    b.bar(ribbon, z * (w / 2 - 0.056), -0.813, 0, 0.055, 1.272, 0.46, 0, 'foil')
  }
  b.bar(ribbon, 0, -0.018, 0, 0.462, 0.035, d, 0, 'foil')
  b.bar(ribbon, 0, -0.023, 0, w, 0.037, 0.459, 0, 'foil')
  for (let i = -3; i <= 3; i++)
    if (i) {
      b.ball(0xfff0cc, i * w * 0.128, -0.719, d * 0.5 - 0.059, 0.081)
      for (let n = 0; n < 3; n++)
        b.bar(0xfff7dc, i * w * 0.128, -0.719, d * 0.5 - 0.061, 0.028, 0.251, 0.023, [0, 0, (PI * n) / 3])
    }
  // An old workshop piston carries each parcel over the lake.
  b.put('coin', 0x25445d, 0, -1.573, 0, w * 0.575, 0.195, d * 0.566)
  b.put('pole', 0x6399a3, 0, -4.3, 0, 0.624, 5.55, 0.624, 0, 'bronze')
  for (const y of [-1.76, -1.926, -2.487]) b.put('coin', gold, 0, y, 0, 0.852, 0.086, 0.852, 0, 'foil')
}
export function bellDeck(b, f, fixed) {
  const id = f.walk.id
  ;[canvas, sunColumn, bridge, present][id](b, f, fixed)
  const u = f.walk.n === 2 ? 0.272 : 0
  b.put('ring', gold, 0, 0.019, u, 0.748, 0.748, 0.302, flat, 'foil')
  b.put('coin', 0x183f51, 0, 0.011, u, 0.674, 0.017, 0.674)
  b.put('coin', cream, 0, 0.027, u + 0.058, 0.214, 0.018, 0.155)
  for (let j = 0; j < 4; j++) {
    const a = (j - 1.5) * 0.711
    b.put('coin', cream, 0.155 * sin(a), 0.027, u - 0.173 * cos(a), 0.069, 0.018, 0.097)
  }
  if (id === 0)
    return () => {
      fixed.node.position.y = f.origin.y - f.y
    }
}

// Pivot at the top eye. The weighted tongue has its own phase and swings
// past the rim on the return stroke.
function instrument(parent, id) {
  const pivot = group(parent),
    body = new Craft(pivot)
  const tint = tints[id],
    snow = id === 3,
    glass = id === 2
  const shell = asset(glass ? 'furin bell' : snow ? 'sleigh bell' : 'foundry bell', () =>
    turned(
      glass
        ? [
            [0.353, -0.757],
            [0.383, -0.715],
            [0.414, -0.522],
            [0.391, -0.358],
            [0.306, -0.239],
            [0.171, -0.152],
            [0, -0.134],
          ]
        : snow
          ? [
              [0, -0.938],
              [0.184, -0.896],
              [0.341, -0.777],
              [0.409, -0.599],
              [0.404, -0.439],
              [0.315, -0.288],
              [0.181, -0.179],
              [0, -0.147],
            ]
          : [
              [0.012, -0.501],
              [0.221, -0.543],
              [0.334, -0.835],
              [0.459, -0.835],
              [0.457, -0.782],
              [0.37, -0.716],
              [0.319, -0.609],
              [0.273, -0.308],
              [0.218, -0.223],
              [0.109, -0.172],
              [0, -0.172],
            ],
      32,
    ),
  )
  body.put(
    shell,
    glass ? 0x73dddb : snow ? 0xffbc28 : id === 1 ? 0xf9af27 : 0xf7a337,
    0,
    0,
    0,
    1,
    1,
    1,
    0,
    glass ? 'glaze' : 'foil',
  )
  body.put('hoop', gold, 0, -0.1, 0, 0.24, 0.25, 0.24, 0, 'bronze')
  const band = snow ? 0.543 : 0.694
  body.put(
    'coin',
    tint,
    0,
    -band,
    0,
    snow ? 0.858 : glass ? 0.789 : 0.733,
    0.074,
    snow ? 0.858 : glass ? 0.789 : 0.733,
    0,
    'glaze',
  )
  for (let j = 0; j < 9; j++) {
    const a = (j * 2 * PI) / 9
    const q = body.at(0, 0, 0, a)
    if (snow) q.ball(0x873710, 0, -0.698, 0.38, 0.064, 0.071, 0.032)
    else
      q.bar(
        id === 2 ? 0xf6373c : 0xfff0ae,
        0,
        -0.493,
        glass ? 0.414 : 0.306,
        0.079,
        0.079,
        0.043,
        [0, 0, 0.785],
        'glaze',
      )
  }
  body.bake()
  const tongue = new Craft(pivot, 0, -striker.hinge, 0)
  tongue.put('pole', brass, 0, -0.338, 0, 0.039, 0.672, 0.039)
  tongue.ball(0xad4128, 0, -0.662, 0, 0.164, 0.197, 0.164, 0, 'bronze')
  if (glass) {
    tongue.bar(cream, 0, -0.974, 0, 0.177, 0.615, 0.024)
    tongue.ball(0xdd3030, 0, -1.095, 0.011, 0.094, 0.1, 0.036)
  } else {
    tongue.put('pole', brass, 0, -0.883, 0, 0.041, 0.403, 0.041)
    tongue.put('hoop', tint, 0, -1.192, 0, 0.22, 0.22, 0.22)
    tongue.ball(gold, 0, -1.089, 0, 0.116, 0.115, 0.116, 0, 'foil')
  }
  const h = striker.pivot - striker.hinge - striker.height
  const diameter = 2 * striker.radius
  tongue.ball(brass, 0, -h, 0, diameter, diameter, diameter, 0, 'bronze')
  tongue.bake()
  return { pivot, clapper: tongue.node }
}
function swing(chime, t, age, direction = 1) {
  const k = exp(-1.672 * age) * direction
  chime.pivot.rotation.z = 0.046 * sin(t * 2.35) + 0.874 * k * sin(10.47 * age)
  chime.clapper.rotation.z = -0.054 * sin(t * 2.35) + 0.44 * k * sin(15.91 * age)
}
export function ringingPost(node, m) {
  const frame = new Craft(node)
  const ink = tints[m.id]
  for (const x of [-1.057, 1.057]) {
    frame.bar(ink, x, 0.996, 0, 0.123, 1.98, 0.16)
    frame.put('coin', brass, x, 0.099, 0, 0.312, 0.184, 0.314, 0, 'bronze')
    frame.put('coin', gold, x, 0.224, 0, 0.207, 0.092, 0.211, 0, 'foil')
    frame.ball(gold, x, 2.079, 0, 0.192, 0.213, 0.194, 0, 'foil')
    frame.post(ink, [x, 1.481, 0], [x * 0.611, 1.94, 0], 0.091)
  }
  frame.bar(ink, 0, 1.961, 0, 2.54, 0.133, 0.176)
  frame.bar(gold, 0, 2.041, 0, 2.635, 0.045, 0.206, 0, 'foil')
  frame.bake()
  const chime = instrument(node, m.id)
  chime.pivot.position.y = striker.pivot
  softSpot(node, 1.9, 1.1, 0, 0.023, 0, 0.49)
  const gleam = halo(node, 0, 1.496, 0.01, 0xffc550, 3.377, 0.454)
  const burst = new Craft(node, 0, 1.276, 0)
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8
    burst.bar(i % 2 ? gold : cream, sin(a), cos(a), 0, 0.049, i % 2 ? 0.195 : 0.32, 0.049, [0, 0, -a], 'bulb')
  }
  burst.bake()
  return (t) => {
    const age = max(0, t - m.at)
    swing(chime, t, age, m.sign)
    gleam.material.opacity = m.found ? 0.098 : 0.465 + 0.16 * sin(t * 4.29)
    burst.node.visible = age < 0.614
    if (burst.node.visible) burst.node.scale.setScalar(0.54 + 1.178 * Math.sqrt(age))
  }
}
export function souvenirs(parent, stage) {
  const all = []
  for (const m of stage.level.portals) {
    if (!bellFound(stage.profile.data.worlds[m.id])) continue
    const x = m.x + 0.995,
      y = 3.468,
      z = -6.088
    const hanger = new Craft(parent, x, y, z)
    hanger.bar(brass, 0, 0, -0.164, 0.077, 0.089, 0.581, 0, 'bronze')
    hanger.ball(gold, 0, 0, 0, 0.142)
    hanger.bake()
    const chime = instrument(parent, m.id)
    chime.pivot.scale.setScalar(0.672)
    chime.pivot.position.set(x, y, z)
    all.push({ m, chime })
  }
  return (t) => {
    for (const { m, chime } of all) swing(chime, t, t - (m.bellAt ?? -10))
  }
}
