import { needle, sphereOfRa, ripple, looped } from './dunes.js'
import { asset, Craft } from '../art/craft.js'
import { group, sweep, smooth, sat } from '../art/shape.js'
import { gold, lapis, enamel, red, sand, light, umber, deep, anubisHead, cartouche } from '../art/temple.js'
import { eye, form, ink, ivory, line, lip, mint, pair, saffron } from './common.js'

const { sin, cos, PI } = Math
const black = 0x171d34,
  dark = 0x3c2144,
  linen = 0xffe7b1

export function beetle(parent, scorpion = false) {
  const shell = group(parent)
  const b = new Craft(shell)
  const tint = scorpion ? 0xae3922 : 0x16868a
  const base = scorpion ? 0x46263b : 0x262347
  b.ball(base, 0, 0.316, 0.012, 0.834, 0.541, 0.978, 0, 'glaze')
  for (let j = 0; j < 4; j++)
    b.put('hoop', tint, 0, 0.314, -0.097 * j, 0.779, 0.497, 0.861, [0, 0, 0.049], 'glaze')
  const limbs = []
  for (const s of [-1, 1]) {
    b.ball(tint, s * 0.211, 0.415, -0.071, 0.41, 0.511, 0.857, [-0.17, s * 0.133, s * 0.062], 'glaze')
    if (!scorpion)
      b.ball(0x266cc4, s * 0.226, 0.487, -0.118, 0.357, 0.351, 0.689, [-0.177, s * 0.083, s * 0.061], 'foil')
    b.ball(gold, s * 0.371, 0.423, 0.172, 0.074, 0.121, 0.092, 0, 'foil')
    for (let i = 0; i < 3; i++) {
      const l = new Craft(shell, s * 0.338, 0.274, 0.261 * (i - 1))
      const knee = [s * 0.215, 0.098, (i - 1) * 0.056]
      l.post(black, [0, 0, 0], knee, 0.071)
      l.ball(gold, ...knee, 0.118)
      l.post(base, knee, [s * 0.336, -0.174, (i - 1) * 0.156], 0.065)
      l.ball(black, s * 0.33, -0.177, (i - 1) * 0.164, 0.102, 0.107, 0.166)
      limbs.push(l.bake())
    }
    const a = asset('antenna' + s, () =>
      sweep(
        [
          [0, 0.536, 0.291],
          [s * 0.159, 0.723, 0.301],
          [s * 0.337, 0.861, 0.396],
          [s * 0.414, 0.748, 0.546],
        ],
        (t) => 0.027 - 0.01 * t,
        13,
        7,
      ),
    )
    b.put(a, ink, 0, 0, 0, 1, 1, 1)
    b.ball(gold, s * 0.414, 0.748, 0.546, 0.082, 0.084, 0.085)
    if (scorpion) {
      b.post(red, [s * 0.351, 0.282, 0.229], [s * 0.611, 0.34, 0.649], 0.099)
      b.ball(red, s * 0.613, 0.329, 0.762, 0.319, 0.209, 0.312, 0, 'glaze')
      for (let d of [-1, 1])
        b.ball(red, s * 0.613 + d * 0.089, 0.33, 0.903, 0.103, 0.119, 0.265, [0.067, d * 0.142, 0], 'glaze')
    }
  }
  b.ball(base, 0, 0.451, 0.382, 0.676, 0.472, 0.447, 0, 'glaze')
  pair(b, 0.143, 0.505, 0.588, 1.116, 1.227, scorpion ? 0xff714b : 0xb6ece8)
  b.ball(lip, 0, 0.323, 0.592, 0.228, 0.088, 0.047)
  for (const dir of [-1, 1]) b.put('sprig', ivory, dir * 0.061, 0.324, 0.61, 0.042, 0.08, 0.062, [PI, 0, 0])
  b.bake()
  if (!scorpion) {
    const crest = new Craft(shell)
    crest.put('coin', gold, 0, 0.612, 0.101, 0.254, 0.081, 0.271, [-0.521, 0, 0], 'foil')
    crest.bake()
  }
  const sting = scorpion ? needle(parent, shell) : null
  return {
    root: shell,
    tip: sting?.tip,
    effects: sting?.effects ?? sphereOfRa(parent),
    pose(t, e = {}) {
      for (const [i, l] of limbs.entries()) {
        l.rotation.x = 0.279 * sin(i * 3.149 + t * 13.11)
        l.rotation.y = 0.24 * sin(t * 13.11 + 1.24 + i * PI)
      }
      b.node.rotation.z = 0.049 * sin(t * 6)
      sting?.pose(t, e)
      if (e.sun) b.node.rotation.x = -0.24 * sin(PI * sat(e.sun.age / 0.627))
    },
  }
}

export function guardian(parent) {
  const root = group(parent)
  const b = new Craft(root)
  const body = form('guardian', [
    [0.311, 0.003, 0.035],
    [0.344, 0.278, 0.219],
    [0.528, 0.329, 0.252],
    [0.7, 0.227, 0.259],
    [0.932, 0.371, 0.244],
    [1.031, 0.277, 0.237],
    [1.099, 0.044, 0.023],
  ])
  b.put(body, 0x596477, 0, 0, 0, 1, 1, 1, 0, 'stone')
  b.put('pot', lapis, 0, 0.457, 0, 0.73, 0.331, 0.511, [PI, 0, 0])
  b.put('pole', gold, 0, 0.583, 0, 0.659, 0.073, 0.521, 0, 'foil')
  b.put('hoop', gold, 0, 0.924, 0.049, 0.79, 0.611, 0.858, [1.246, 0, 0], 'foil')
  anubisHead(b, 0, 1.269, 0.091, 0.761, 0x657584, true)
  const arms = [],
    feet = []
  for (const s of [-1, 1]) {
    const a = new Craft(root, s * 0.314, 0.913, 0.008)
    a.ball(0x596778, s * 0.066, -0.135, 0.069, 0.214, 0.412, 0.267, [-0.32, 0, s * 0.381], 'stone')
    a.put('pole', gold, s * 0.123, -0.286, 0.153, 0.204, 0.122, 0.216, [-0.515, 0, 0], 'foil')
    a.box(0x586579, s * 0.186, -0.429, 0.278, 0.247, 0.251, 0.29, 0, 'stone', 'cushion')
    arms.push(a.bake())
    const foot = new Craft(root, s * 0.186, 0.388, 0.013)
    foot.put('pole', 0x5d6579, 0, -0.164, 0, 0.224, 0.403, 0.223, 0, 'stone')
    foot.box(0x485267, 0, -0.296, 0.063, 0.272, 0.163, 0.383, 0, 'stone', 'cushion')
    feet.push(foot.bake())
  }
  b.bake()
  return {
    root,
    effects: ripple(parent),
    pose(t, e = {}) {
      const q = e.quake
      const age = q?.age ?? 0
      const wake = smooth(age / 0.551) * (1 - smooth((age - 0.668) / 0.148))
      const fall = smooth((age - 0.659) / 0.148) * (1 - smooth((age - 0.89) / 0.56))
      b.node.position.y = 0.117 * wake - 0.145 * fall
      b.node.rotation.x = 0.114 * fall
      for (let j = 0; j < 2; j++) {
        feet[j].rotation.x = 0.214 * fall
        arms[j].position.y = 1.008 + 0.102 * wake - 0.31 * fall
        arms[j].rotation.x = -0.831 - 2.23 * wake + 0.541 * fall
        arms[j].rotation.y = (j ? 1 : -1) * 0.579
      }
    },
  }
}

export function mummy(parent) {
  const root = group(parent)
  const body = new Craft(root)
  body.ball(0x684238, 0, 0.851, 0, 0.658, 1.171, 0.502)
  body.ball(ink, 0, 1.387, 0.01, 0.827, 0.671, 0.707)
  for (let j = 0; j < 3; j++) {
    const band = new Craft(root)
    for (let n = 0; n < 3; n++) {
      const k = j * 3 + n
      const head = k >= 6
      const y = 0.399 + 0.131 * k + (head ? 0.061 : 0)
      const w = 0.647 + 0.113 * cos(k * 1.257) + (head ? 0.224 : 0)
      const z = 0.573 + (head ? 0.145 : 0)
      band.put(
        'coin',
        k % 2 ? 0xeed3a8 : 0xffe5b3,
        0,
        y,
        0,
        w,
        0.162,
        z,
        [0.033, 0, 0.127 * sin(k * 9.079)],
        'velvet',
      )
    }
    band.bake()
  }
  for (const s of [-1, 1]) {
    body.ball(lapis, s * 0.146, 1.418, 0.347, 0.301, 0.143, 0.084, [0, 0, s * 0.347])
    body.ball(0xffb317, s * 0.147, 1.417, 0.384, 0.219, 0.081, 0.063, [0, 0, s * 0.401], 'bulb')
    body.ball(ink, s * 0.143, 1.424, 0.419, 0.042, 0.084, 0.023)
    body.ball(0xead8b9, s * 0.189, 1.494, 0.389, 0.39, 0.066, 0.086, [0, 0, s * 0.332])
  }
  body.put('coin', linen, 0, 1.636, 0, 0.789, 0.156, 0.651, [0, 0, -0.16], 'velvet')
  body.put('coin', 0xc69b72, 0, 1.239, -0.009, 0.798, 0.109, 0.621, [0, 0, 0.121], 'velvet')
  body.put('coin', linen, 0, 1.317, -0.015, 0.809, 0.116, 0.671, [0, 0, -0.081], 'velvet')
  const arms = [],
    feet = []
  for (const s of [-1, 1]) {
    const arm = new Craft(root, s * 0.314, 1.029, 0.025)
    const leg = new Craft(root, s * 0.201, 0.471, 0)
    for (let j = 0; j < 6; j++) {
      arm.put(
        'pole',
        j % 2 ? linen : 0xdbbf8e,
        s * 0.058,
        0,
        0.123 * j,
        0.239,
        0.146,
        0.231,
        [PI / 2 + 0.065 * j, 0, 0],
        'velvet',
      )
      if (j < 4)
        leg.put(
          'pole',
          j % 2 ? linen : 0xdcba88,
          0,
          -0.098 * j,
          0,
          0.211,
          0.134,
          0.24,
          [0, 0, 0.121 * sin(j)],
          'velvet',
        )
    }
    arm.ball(umber, s * 0.081, -0.017, 0.692, 0.236, 0.191, 0.221)
    for (let n = -1; n <= 1; n++)
      arm.ball(0xffde9d, s * 0.071 + n * 0.066, -0.059, 0.781, 0.057, 0.086, 0.173, [0.238, 0, 0.02])
    leg.box(linen, 0, -0.336, 0.08, 0.288, 0.228, 0.441, 0, 'velvet', 'cushion')
    leg.put('pole', 0xceb08f, 0, -0.141, 0, 0.234, 0.071, 0.244)
    arms.push(arm.bake())
    feet.push(leg.bake())
  }
  body.bake()
  return {
    root,
    effects: looped(parent, arms[0]),
    pose(t, state = {}) {
      for (let j = 0; j < 2; j++) {
        const step = sin((state.walk ?? 0) * 9.213 + PI * j)
        const aim = state.band && j === 0 ? smooth(state.band.age / 0.259) : 0
        arms[j].rotation.x = (-0.19 + 0.23 * step) * (1 - aim) + aim * 0.34
        arms[j].rotation.y = (j ? 1 : -1) * 0.176
        feet[j].rotation.x = step * 0.321
      }
      body.node.rotation.z = 0.018 * sin(t * 6.71)
      root.scale.multiplyScalar(0.743)
    },
  }
}
