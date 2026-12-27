import * as T from 'three'
import { asset, Craft, cord, decal, finish, geometry, halo, softSpot, TAU, turned } from './craft.js'
import { group, mesh, patch, standard, sweep, vec } from './shape.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, PI } = Math
export const brass = 0xe59a42,
  glint = 0xffd078,
  walnut = 0x66312a,
  honey = 0xb86233
export function book(b, x, y, z, w, h, d, c, angle = 0) {
  b.bar(0xe5bd8c, x, y, z, w, h * 0.79, d * 0.965, angle, 'paint')
  const sp = x + sin(angle) * d * 0.49
  const side = z + cos(angle) * d * 0.49
  b.box(c, sp, y, side, w * 1.029, h, 0.089, angle, 'velvet')
  for (const s of [-1, 1]) {
    b.bar(c, x, y + s * h * 0.454, z, w * 1.02, h * 0.121, d, angle, 'velvet')
    for (let i = 0; i < 2; i++) {
      const u = s * w * (0.409 - 0.04 * i)
      b.box(
        brass,
        sp + cos(angle) * u + sin(angle) * 0.044,
        y,
        side - sin(angle) * u + cos(angle) * 0.044,
        0.019,
        h * 0.949,
        0.015,
        angle,
        'foil',
      )
    }
  }
  b.box(
    brass,
    sp + sin(angle) * 0.044,
    y,
    side + cos(angle) * 0.044,
    h * 0.48,
    h * 0.48,
    0.023,
    [0, angle, PI / 4],
    'foil',
  )
}

const bloom = [0xe74454, 0xfb6987, 0xf5b3bc, 0xf5375f]
export function bouquet(b, x, y, z, size = 1, palette = bloom, seed = 5) {
  const rnd = randomSeed(seed)
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU
    const gap = (0.09 + rnd() * 0.203) * size
    const p = x + gap * cos(a),
      q = z + gap * sin(a)
    const top = y + (0.51 - gap * 0.53 + 0.16 * rnd()) * size
    b.post(0x536d2a, [x, y, z], [p, top, q], 0.019 * size)
    b.put(
      'leaf',
      0x719b36,
      (p + x) * 0.5,
      top - 0.153 * size,
      (q + z) * 0.5,
      0.146 * size,
      0.19 * size,
      0.25 * size,
      [-0.65, PI / 2 - a, 0.018],
    )
    const width = (0.071 + rnd() * 0.042) * size
    const shade = palette[i % palette.length]
    for (let j = 0; j < 5; j++) {
      const angle = (j / 5) * TAU
      b.put(
        'berry',
        shade,
        p + cos(angle) * width * 0.61,
        top + sin(angle) * width * 0.58,
        q,
        width,
        width,
        width * 0.94,
      )
    }
    b.put('berry', 0xffca51, p, top, q + width * 0.481, width * 0.75, width * 0.71, width * 0.65)
  }
}
export function herb(b, x, y, z, s = 1, count = 19, seed = 3141) {
  const rnd = randomSeed(seed)
  for (let i = 0; i < count; i++) {
    const a = rnd() * TAU
    const lean = rnd()
    const radius = (0.09 + 0.26 * lean) * s
    const height = (0.4 - 0.26 * lean + rnd() * 0.27) * s
    const or = x + sin(a) * radius,
      oz = z + cos(a) * radius
    const mid = y + height * 0.7
    b.post(0x576c28, [x, y, z], [or, mid, oz], 0.017 * s)
    b.put(
      'leaf',
      [0x6d9d36, 0x90b62a, 0x2d683a, 0x47792d][i % 4],
      or,
      mid + 0.014 * s,
      oz,
      s * (0.184 + rnd() * 0.13),
      s * 0.68,
      s * (0.51 + 0.23 * rnd()),
      [lean * 1.52 - 1.37, a, rnd() - 0.5],
    )
  }
}
export function trailing(b, x, y, z, s = 0.85, length = 2.3) {
  for (let j = 0; j < 4; j++) {
    const dist = length * (1 - j * 0.183)
    let prev = [x, y, z]
    for (let i = 0; i < 11; i++) {
      const a = i / 10
      const p = [
        x + s * (j * 0.16 - 0.246 + 0.105 * sin(i * 0.91 - j) + a * 0.31 * cos(4 * j)),
        y + s * (0.164 * sin(a * PI) - a * dist),
        z + s * (0.548 * (1 - Math.exp(-a * 16)) + 0.1 * j),
      ]
      b.post(0x486124, prev, p, 0.023 * s)
      const dir = sin(i * 4 + j) * 1.31
      const w = s * (0.38 - 0.12 * a)
      b.put(
        'leaf',
        i % 3 === 0 ? 0x93aa2e : 0x51741e,
        p[0] + sin(dir) * w * 0.37,
        p[1],
        p[2] + w * 0.11,
        w,
        w * 1.86,
        w * 1.61,
        [1.14, dir, dir * 0.73],
      )
      prev = p
    }
  }
}

export function cartonTilt(node, m) {
  const step = m.wobble || 0
  node.position.y = m.y + Math.abs(step) * 0.048
  node.rotation.z = step * 0.053
  node.rotation.y = step * 0.031
}

export function carton(parent, x, y, z) {
  const c = new Craft(parent, x, y, z)
  for (const dir of [-1, 1]) {
    c.box(0xc7824a, 0, 0.417, dir * 0.626, 1.42, 0.823, 0.036, 0, 'oak')
    c.box(0xd69b5d, dir * 0.696, 0.417, 0, 0.036, 0.823, 1.26, 0, 'oak')
    c.box(0xe0a772, 0, 0.713, dir * 0.822, 1.39, 0.039, 0.461, [dir * 0.51, 0, 0], 'oak')
    c.box(0xe0a36a, dir * 0.842, 0.723, 0, 0.387, 0.039, 1.23, [0, 0, -dir * 0.61], 'oak')
  }
  c.box(0x784228, 0, 0.021, 0, 1.38, 0.03, 1.23)
  const ink = 0x64311e
  c.ball(ink, 0, 0.321, 0.648, 0.219, 0.164, 0.013)
  for (let n = 0; n < 4; n++) {
    const a = PI * (n / 3 - 0.5) * 0.81
    c.ball(ink, sin(a) * 0.161, 0.324 + cos(a) * 0.151, 0.648, 0.061, 0.084, 0.013)
  }
  c.box(0xdeb67d, -0.391, 0.414, 0.649, 0.163, 0.822, 0.012)
  softSpot(c.node, 2.95, 2.61, 0, 0.008, 0, 0.47)
  c.bake()
  return c.node
}

const finishes = [
  0xc43c3f, 0x16a09e, 0xffb625, 0xa14081, 0xd47537, 0x273b62, 0x719045, 0x872d39, 0x8dbfc0, 0xe28c70,
  0x634128, 0x7d7396,
]
export function miniChair(parent, type = 0, size = 1) {
  const b = new Craft(parent)
  const hue = finishes[type % finishes.length]
  const bent = type % 6 === 1 || type % 6 === 5
  const modern = type % 6 === 2
  const gilded = type % 6 === 3
  const frame = gilded ? brass : type % 2 ? honey : hue
  const paint = gilded ? 'foil' : 'paint'
  if (modern) {
    const base = asset('tulip', () =>
      turned([
        [0.01, 0],
        [0.28, 0],
        [0.257, 0.02],
        [0.136, 0.062],
        [0.067, 0.122],
        [0.046, 0.28],
        [0.071, 0.39],
        [0.206, 0.424],
        [0.013, 0.425],
      ]),
    )
    b.put(base, 0xfff0d7, 0, 0, 0, 1, 1, 1)
    b.ball(hue, 0, 0.474, 0, 0.658, 0.146, 0.601)
    b.ball(hue, 0, 0.681, -0.219, 0.672, 0.61, 0.187, [-0.27, 0, 0])
  } else {
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        b.post(frame, [0.257 * u, 0.017, 0.258 * v], [0.218 * u, 0.467, 0.19 * v], 0.054, paint)
        b.ball(frame, 0.257 * u, 0.041, 0.258 * v, 0.068, 0.084, 0.068, 0, paint)
      }
    b.box(frame, 0, 0.414, 0, 0.579, 0.071, 0.527, 0, paint)
    b.box(hue, 0, 0.48, 0, 0.544, 0.09, 0.534, 0, 'velvet', 'cushion')
    for (const s of [-1, 1]) {
      b.post(frame, [s * 0.25, 0.422, -0.214], [s * 0.282, 0.98, -0.272], 0.052, paint)
      if (bent || gilded) {
        b.post(frame, [s * 0.257, 0.51, 0.157], [s * 0.263, 0.665, 0.162], 0.046, paint)
        b.box(frame, s * 0.263, 0.666, -0.056, 0.077, 0.055, 0.464, [-0.08, 0, 0], paint)
      }
    }
    if (!bent && !gilded) {
      for (let i = -1; i < 2; i++)
        b.post(frame, [i * 0.1, 0.469, -0.207], [i * 0.132, 0.929, -0.267], 0.035, paint)
      b.box(frame, 0, 0.937, -0.268, 0.607, 0.108, 0.082, 0, paint, 'cushion')
    } else {
      b.box(frame, 0, 0.805, -0.279, 0.598, 0.426, 0.11, [-0.1, 0, 0], paint, 'cushion')
      b.box(hue, 0, 0.816, -0.244, 0.501, 0.353, 0.108, [-0.1, 0, 0], 'velvet', 'cushion')
    }
    if (gilded) {
      for (let i = -2; i <= 2; i++)
        b.ball(frame, i * 0.083, 1.04 - 0.032 * abs(i), -0.296, 0.087, 0.164, 0.094, [0, 0, -i * 0.38], paint)
      b.ball(brass, 0, 0.841, -0.176, 0.049, 0.049, 0.031)
    }
  }
  details(b, type, hue)
  const node = b.bake()
  node.scale.setScalar(size)
  return node
}

function details(b, type, hue) {
  const dot = (x, y, z, c = brass, r = 0.038) => b.put('berry', c, x, y, z, r, r, r, 0, 'foil')
  const rail = (a, d, c = walnut, size = 0.027) => b.post(c, a, d, size, 'oak')
  const button = (x, y, z, c, r) => b.ball(c, x, y, z, r, r, 0.021, 0, 'bronze')
  switch (type) {
    case 0:
      for (const s of [-1, 1]) {
        dot(s * 0.282, 1.016, -0.277, 0xffbd3d, 0.073)
        rail([0.248 * s, 0.193, -0.224], [0.248 * s, 0.193, 0.224], hue, 0.041)
      }
      for (const k of [-1, 0, 1])
        b.box(0xffe3a9, k * 0.104, 0.948, -0.217, 0.048, 0.048, 0.013, [0, 0, 0.785])
      break
    case 1:
      for (let j = 0; j < 7; j++) {
        const h = 0.823 + 0.117 * sin(j * 2.091)
        button((j - 3) * 0.058, h, -0.178, glint, 0.024)
      }
      rail([-0.236, 0.193, 0.241], [0.236, 0.193, 0.241], honey, 0.032)
      break
    case 2:
      b.put('ring', brass, 0, 0.067, 0, 0.298, 0.298, 0.194, [PI / 2, 0, 0], 'foil')
      button(0, 0.728, -0.124, 0xfff0cc, 0.086)
      break
    case 3:
      for (const s of [-1, 1]) {
        for (let j = 0; j < 4; j++) b.bar(0x196181, 0.235 * s, 0.631 + j * 0.081, -0.19, 0.042, 0.063, 0.029)
        dot(0.256 * s, 0.711, 0.157, 0x27a99e, 0.078)
      }
      button(0, 0.833, -0.148, 0x35bbbb, 0.083)
      break
    case 4:
      for (let j = 0; j < 4; j++) {
        b.bar(0xffbc41, 0, 0.558 + j * 0.099, -0.209 - j * 0.009, 0.498, 0.052, 0.044)
        for (const s of [-1, 1]) dot(0.19 * s, 0.561 + j * 0.099, -0.179 - j * 0.009, 0x724823, 0.029)
      }
      rail([-0.242, 0.232, 0.235], [0.242, 0.232, 0.235], 0x246e60, 0.063)
      break
    case 5:
      b.ball(brass, 0, 0.852, -0.171, 0.211, 0.228, 0.027, 0, 'foil')
      b.ball(0x17848a, 0, 0.852, -0.152, 0.174, 0.196, 0.026, 0, 'glaze')
      for (const s of [-1, 1]) {
        rail([s * 0.227, 0.234, -0.223], [s * 0.227, 0.234, 0.223], brass, 0.036)
        dot(0.242 * s, 0.737, -0.182)
        dot(0.242 * s, 0.939, -0.214)
      }
      break
    case 6:
      for (let j = 0; j < 3; j++) {
        const x = 0.136 * (j - 1)
        b.put('leaf', 0xacc94d, x, 0.727, -0.192, 0.229, 0.351, 0.34, [-0.052, 0.0, -x * 2.796])
      }
      for (const s of [-1, 1]) b.box(0x934626, 0.239 * s, 0.048, 0, 0.078, 0.075, 0.62)
      break
    case 7:
      for (let j = 0; j < 3; j++) {
        const x = (j - 1) * 0.142,
          y = 0.753 + 0.121 * (j % 2)
        for (let k = 0; k < 5; k++) {
          const a = (k * TAU) / 5
          button(x + sin(a) * 0.042, y + cos(a) * 0.042, -0.167, 0xffb3bc, 0.054)
        }
        dot(x, y, -0.156, glint)
      }
      for (const s of [-1, 1]) b.bar(0x261815, 0.263 * s, 0.712, -0.056, 0.086, 0.055, 0.474, [-0.08, 0, 0])
      break
    case 8:
      for (let j = -2; j <= 2; j++) {
        b.ball(
          0xbde2cd,
          j * 0.117,
          0.821 - 0.032 * j * j,
          -0.205,
          0.167,
          0.416,
          0.147,
          [-0.21, 0, -0.294 * j],
          'glaze',
        )
      }
      b.ball(0xe88795, 0, 0.535, 0.026, 0.594, 0.095, 0.46)
      break
    case 9:
      b.box(0x1b6848, 0, 0.792, -0.182, 0.291, 0.296, 0.056, 0, 'velvet', 'cushion')
      for (const r of [0, 0.786, 1.571, 2.356])
        b.bar(0xffe9bd, 0, 0.789, -0.145, 0.021, 0.236, 0.014, [0, 0, r])
      button(0, 0.791, -0.128, brass, 0.05)
      break
    case 10:
      for (let k = 0; k < 2; k++) {
        const d = k * 0.191
        b.bar(0x723313, 0, 0.588 + d, -0.207 - d * 0.143, 0.568, 0.161, 0.064)
        for (let j = 0; j < 7; j++)
          b.bar(
            j % 2 ? 0xa33022 : 0xffe2b9,
            (j - 3) * 0.073,
            0.589 + d,
            -0.166 - d * 0.143,
            0.046,
            0.046,
            0.016,
            [0, 0, 0.785],
          )
      }
      for (const s of [-1, 1]) b.bar(0x823338, s * 0.245, 0.217, 0, 0.054, 0.068, 0.524)
      break
    case 11:
      for (const s of [-1, 1]) {
        dot(s * 0.282, 1.011, -0.277, 0xaffbff, 0.084)
        b.box(0xd0edf7, 0.257 * s, 0.914, -0.231, 0.051, 0.23, 0.052)
        b.box(0xd0edf7, 0.26 * s, 0.704, -0.059, 0.086, 0.066, 0.453, [-0.08, 0, 0])
      }
      for (let j = 0; j < 6; j++) {
        const a = (j * PI) / 3
        b.bar(0xa6e1f4, 0, 0.79, -0.172, 0.028, 0.296, 0.019, [0, 0, a])
      }
      button(0, 0.795, -0.146, 0xffebad, 0.093)
  }
}
const abs = Math.abs
export function frame(b, x, y, z, w, h, tile, name = 'paintings', trim = 0.099) {
  const board = b.node
  const inner = 0.027
  b.bar(0x72331c, x, y, z - 0.063, w + trim * 2, h + trim * 2, 0.124)
  for (const s of [-1, 1]) {
    for (const [distance, size, depth, shade] of [
      [trim * 0.6, trim, 0.021, 0xb85f20],
      [trim, 0.037, 0.046, brass],
      [trim * 0.34, 0.023, 0.067, glint],
      [0.009, 0.032, 0.039, 0xffac49],
    ]) {
      const ext = 2 * distance + size
      b.box(shade, x, y + s * (h / 2 + distance), z + depth, w + ext, size, 0.059, 0, 'foil')
      b.box(shade, x + s * (w / 2 + distance), y, z + depth, size, h + ext, 0.059, 0, 'foil')
    }
    for (const v of [-1, 1]) {
      b.box(
        glint,
        x + s * (w / 2 + trim * 0.64),
        y + v * (h / 2 + trim * 0.64),
        z + 0.083,
        0.123,
        0.123,
        0.05,
        [0, 0, PI / 4],
        'foil',
      )
      b.ball(
        brass,
        x + s * (w / 2 + trim * 0.64),
        y + v * (h / 2 + trim * 0.64),
        z + 0.103,
        0.078,
        0.078,
        0.043,
        0,
        'foil',
      )
    }
  }
  const art = decal(board, name, w + inner, h + inner, x, y, z + 0.016, {
    tile,
    glow: name === 'wall' ? 0.12 : 0.39,
  })
  return art
}
