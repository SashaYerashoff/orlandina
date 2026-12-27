import { asset, TAU, softSpot } from '../art/craft.js'
import { sculpture } from '../art/sculpture.js'
import { color, group, mesh, patch, standard, smooth, sweep, table } from '../art/shape.js'

const { sin, cos, abs, PI, sqrt, exp } = Math
const flax = 0xffeed5,
  linen = 0xfff9ea,
  clay = 0xbb6443,
  ochre = 0xd77a4d,
  ink = 0x200f23,
  hair = 0x20182e
const cyan = 0x12b4ae,
  red = 0xd2421d,
  blue = 0x164b9c,
  gold = 0xffb837
const bell = (x) => exp(-x * x)
const vary = (c, f) => color(c).multiplyScalar(f)
function silk(dst, sections, c, pleat = 0.03, ys = 22, draped = false) {
  const roll = patch(
    64,
    ys,
    (u, v) => {
      const a = TAU * u
      const y = sections[0][0] + v * (sections.at(-1)[0] - sections[0][0])
      const fold = sin(14 * a + 0.41 * sin(4 * a + 3 * v)) + 0.35 * cos(23 * a + 2.7 * v)
      const w = table(sections, y, 1),
        d = table(sections, y, 2)
      const t = 1 + pleat * fold
      const offset = sections[0].length > 3 ? table(sections, y, 3) : 0
      const shade = 0.918 + 0.101 * fold - 0.12 * bell(v / 0.07)
      const bulge = draped
        ? 0.199 * bell((abs(sin(a)) - 0.52) / 0.36) * bell((v - 0.316) / 0.267) * smooth(cos(a) * 2)
        : 0
      const fringe = draped
        ? v < 0.226
          ? v < 0.069
            ? 0xa46226
            : v > 0.177
              ? 0x31639c
              : 0xffbc41
          : null
        : null
      return [sin(a) * w * (t + bulge), y, offset + cos(a) * d * (t + bulge), vary(fringe ?? c, shade)]
    },
    false,
    true,
  )
  dst.coat(roll)
}
function hem(d, y, w, r, z, fall, c, thickness = 0.012) {
  const loop = Array.from({ length: 28 }, (_, i) => {
    const a = (TAU * i) / 28
    return [w * sin(a), y - fall * cos(a), z + r * cos(a)]
  })
  d.coat(sweep(loop, thickness, 37, 7, true), c)
}
function kneeling() {
  const d = sculpture()
  silk(
    d,
    [
      [0.014, 0.014, 0.026, 0.067],
      [0.023, 0.297, 0.428, 0.079],
      [0.122, 0.348, 0.477, 0.094],
      [0.213, 0.338, 0.449, 0.088],
      [0.317, 0.291, 0.312, 0.014],
      [0.453, 0.213, 0.217, -0.068],
      [0.495, 0.149, 0.153, -0.069],
      [0.524, 0.007, 0.011, -0.072],
    ],
    linen,
    0.037,
    37,
    true,
  )
  for (const s of [-1, 1]) {
    d.ball([s * 0.144, 0.079, -0.368], [0.098, 0.072, 0.191], clay)
    for (let i = 0; i < 4; i++)
      d.ball([s * (0.093 + i * 0.037), 0.048, -0.517 + 0.007 * i], [0.021, 0.031, 0.064], clay)
  }
  return d.combine()
}
function palms(d, s) {
  const upper = [
    [0.212, 0.435, 0.009],
    [0.291, 0.383, 0.017],
    [0.348, 0.252, 0.132],
    [0.399, 0.131, 0.224],
    [0.401, 0.076, 0.238],
  ]
  const lower = [
    [0.395, 0.078, 0.229],
    [0.318, 0.134, 0.317],
    [0.212, 0.196, 0.358],
    [0.123, 0.281, 0.396],
    [0.06, 0.364, 0.417],
  ]
  function roll(path, rad) {
    d.line(
      path.map(([x, y, z]) => [s * x, y, z]),
      rad,
      clay,
      22,
      12,
    )
  }
  roll(upper, (t) => 0.082 + 0.017 * sin(PI * t) - 0.018 * t)
  roll(lower, (t) => 0.073 + 0.004 * sin(PI * t) - 0.021 * t)
  d.ball([s * 0.395, 0.083, 0.237], [0.075, 0.079, 0.077], clay)
  d.ball([s * 0.051, 0.378, 0.42], [0.051, 0.109, 0.055], ochre)
  for (let i = 0; i < 4; i++) {
    const z = 0.387 + i * 0.023
    const l = 0.512 - 0.018 * abs(i - 1)
    d.line(
      [
        [s * 0.04, 0.386, z],
        [s * 0.028, 0.444, z + 0.006],
        [s * 0.013, l, z + 0.007],
      ],
      (t) => 0.019 - 0.006 * t,
      ochre,
      8,
      7,
    )
    d.ball([s * 0.013, l, z + 0.007], [0.013, 0.018, 0.013], ochre)
  }
  d.line(
    [
      [s * 0.052, 0.326, 0.398],
      [s * 0.031, 0.359, 0.363],
      [s * 0.029, 0.406, 0.357],
    ],
    (t) => 0.024 - 0.006 * t,
    clay,
    10,
    7,
  )
  d.ball([s * 0.029, 0.406, 0.357], [0.021, 0.023, 0.019], clay)
  const band = (x, y, z, a, b, r, c) =>
    d.line(
      [
        [s * x, y, z],
        [s * (x + a), y + b * 0.73, z + b * 0.377],
        [s * (x + 2 * a), y + b * 1.46, z + b * 0.749],
      ],
      r,
      c,
      5,
      12,
    )
  band(0.313, 0.329, 0.064, 0.008, -0.017, 0.099, gold)
  band(0.327, 0.3, 0.085, 0.008, -0.015, 0.104, cyan)
  for (const [x, y, z, c] of [
    [0.14, 0.258, 0.386, gold],
    [0.12, 0.28, 0.395, blue],
    [0.103, 0.301, 0.402, gold],
  ]) {
    d.line(
      [
        [s * x, y, z],
        [s * (x - 0.012), y + 0.013, z + 0.003],
      ],
      0.071,
      c,
      2,
      14,
    )
  }
}
function robe() {
  const d = sculpture()
  silk(
    d,
    [
      [-0.183, 0.052, 0.045],
      [-0.121, 0.214, 0.193],
      [-0.051, 0.241, 0.201],
      [0.117, 0.181, 0.143],
      [0.272, 0.219, 0.182],
      [0.427, 0.267, 0.191],
      [0.489, 0.229, 0.147],
      [0.532, 0.094, 0.108],
    ],
    flax,
    0.036,
  )
  silk(
    d,
    [
      [-0.123, 0.231, 0.206],
      [-0.093, 0.244, 0.212],
      [-0.047, 0.25, 0.212],
      [0.015, 0.24, 0.191],
      [0.018, 0.203, 0.18],
    ],
    0x185898,
    0.001,
    5,
  )
  hem(d, -0.111, 0.245, 0.21, 0, 0.026, gold)
  hem(d, 0.011, 0.242, 0.193, 0, 0.02, gold)
  d.ball([0, 0.535, 0.002], [0.123, 0.209, 0.117], clay)
  // Broad faience usekh, with an inlaid scarab and two rows of beads.
  for (let k = 0; k < 6; k++) {
    const h = 0.562 - k * 0.021
    const width = 0.181 + 0.027 * k,
      depth = 0.138 + 0.02 * k,
      slope = 0.019 + 0.018 * k
    const tint = [gold, blue, cyan, gold, blue, gold][k]
    hem(d, h, width, depth, 0, slope, tint, 0.018)
    if (k === 4)
      for (let j = -7; j <= 7; j++) {
        const a = j * 0.193
        d.ball(
          [width * sin(a), h - slope * cos(a), depth * cos(a) + 0.008],
          [0.013, 0.037, 0.016],
          j % 3 ? cyan : gold,
        )
      }
  }
  d.ball([0, 0.312, 0.253], [0.066, 0.084, 0.032], gold)
  d.ball([0, 0.315, 0.274], [0.045, 0.061, 0.022], red)
  for (const s of [-1, 1]) palms(d, s)
  return d.combine()
}
function features() {
  const d = sculpture()
  const prof = [
    [-0.221, 0.009, 0.012, 0.09],
    [-0.212, 0.061, 0.067, 0.088],
    [-0.184, 0.114, 0.122, 0.043],
    [-0.137, 0.152, 0.168, 0.006],
    [-0.06, 0.193, 0.196, 0],
    [0.019, 0.202, 0.193, 0],
    [0.119, 0.191, 0.184, -0.011],
    [0.17, 0.145, 0.16, -0.013],
    [0.23, 0.019, 0.016, -0.024],
  ]
  function delta(x, y) {
    x = abs(x)
    const nose = 0.042 * bell(x / 0.033) * bell((y + 0.052) / 0.054)
    const lip = 0.008 * bell(x / 0.059) * bell((y + 0.124) / 0.021)
    const cheeks = 0.025 * bell((x - 0.126) / 0.067) * bell((y + 0.061) / 0.078)
    const lids = 0.012 * bell((x - 0.083) / 0.054) * bell((y - 0.002) / 0.036)
    return nose + lip + lids + cheeks
  }
  function front(x, y) {
    return (
      table(prof, y, 3) +
      table(prof, y, 2) * sqrt(Math.max(0, 1 - (x / table(prof, y, 1)) ** 2)) +
      delta(x, y)
    )
  }
  d.coat(
    patch(
      68,
      39,
      (u, v) => {
        const a = TAU * (u - 0.5),
          y = -0.221 + 0.451 * v,
          x = table(prof, y, 1) * sin(a)
        const z = table(prof, y, 3) + table(prof, y, 2) * cos(a) + smooth(cos(a) / 0.38) * delta(x, y)
        const blush = bell((abs(x) - 0.096) / 0.057) * bell((y + 0.069) / 0.037)
        const under = bell((y - 0.09) / 0.047)
        return [
          x,
          y,
          z,
          color(ochre)
            .lerp(color(0xbf3727), blush * 0.461)
            .multiplyScalar(1 - 0.223 * under),
        ]
      },
      false,
      true,
    ),
  )
  for (const s of [-1, 1]) {
    const eyelid = [],
      brow = [],
      crease = [],
      lips = []
    for (let i = 0; i <= 16; i++) {
      const t = i / 16,
        x = s * (0.035 + 0.108 * t)
      const h = 0.001 + 0.013 * t - 0.019 * sin(t * PI)
      eyelid.push([x, h, front(x, h) + 0.006])
      const x2 = 0.031 * s + t * s * 0.113,
        h2 = 0.041 + 0.025 * sin(PI * t) + 0.009 * t
      brow.push([x2, h2, front(x2, h2) + 0.004])
      crease.push([x, h + 0.01, front(x, h + 0.01) + 0.004])
      const x3 = s * t * 0.053,
        h3 = -0.121 + t ** 2 * 0.012
      lips.push([x3, h3, front(x3, h3) + 0.002])
    }
    d.line(eyelid, (t) => 0.004 + 0.005 * sin(PI * t), ink, 22, 6)
    d.line(crease, (t) => 0.003 + 0.004 * sin(PI * t), 0x6f4451, 22, 6)
    d.line(brow, (t) => 0.0013 + 0.008 * (1 - t * t), ink, 20, 6)
    d.line(lips, (t) => 0.006 - 0.005 * t, 0x6a1924, 12, 6)
    d.ball([s * 0.026, -0.074, 0.211], [0.008, 0.004, 0.006], 0x742519)
  }
  // Fluted bob with a flat fringe. Separate side plaits sit below the
  // headdress to keep a readable outline while bowing.
  d.coat(
    patch(
      76,
      24,
      (u, v) => {
        const a = TAU * (u - 0.5),
          cs = cos(a)
        const base = -0.213 + 0.303 * smooth((cs - 0.34) / 0.316) - 0.012 * cs + 0.0021 * cos(19 * a)
        const start = Math.asin(base / 0.263)
        const angle = start + v * (PI * 0.5 - start)
        const w = cos(angle) * (0.24 + 0.073 * bell((angle + 0.831) / 0.515) + 0.0045 * cos(31 * a))
        const rgb = color(hair)
          .lerp(color(0x684d7f), 0.217 * bell((v - 0.366) / 0.147))
          .multiplyScalar(0.98 + 0.276 * cos(18 * a))
        return [w * sin(a), 0.263 * sin(angle), -0.012 + cs * w, rgb]
      },
      false,
      true,
    ),
  )
  for (const s of [-1, 1]) {
    d.ball([s * 0.188, -0.037, 0.066], [0.055, 0.066, 0.029], clay)
    d.ball([s * 0.208, -0.081, 0.095], [0.025, 0.032, 0.018], gold)
    d.ball([s * 0.208, -0.114, 0.105], [0.029, 0.026, 0.019], cyan)
    for (let j = 0; j < 4; j++) {
      const x = 0.204 + 0.016 * j,
        z = 0.066 - j * 0.059
      const tail = [s * (x + 0.021), -0.306 + 0.016 * j, z + 0.026]
      d.line(
        [
          [s * (x - 0.092), 0.087, z],
          [s * x, 0.019, z - 0.02],
          [s * (x + 0.01), -0.149, z],
          [s * (x + 0.039), -0.243, z + 0.018],
          tail,
        ],
        (t) => 0.056 - 0.014 * t,
        hair,
        18,
        8,
      )
      const [a, b, c] = tail
      d.ball([a, b + 0.039, c], [0.044, 0.02, 0.046], gold)
      d.ball([a, b + 0.012, c], [0.044, 0.02, 0.046], blue)
      d.ball([a, b, c], [0.043, 0.029, 0.045], ink)
    }
  }
  hem(d, 0.11, 0.257, 0.244, -0.015, 0.006, gold, 0.021)
  hem(d, 0.13, 0.244, 0.235, -0.015, 0.006, cyan, 0.011)
  d.ball([0, 0.114, 0.239], [0.042, 0.059, 0.028], gold)
  d.ball([0, 0.114, 0.255], [0.029, 0.041, 0.019], red)
  return d.combine()
}
export function worship(parent, x, y, z, direction = 0.8) {
  const mat = asset('offerings', () => standard(0xffffff, { vertexColors: true, roughness: 0.513 }))
  const root = group(parent, x, y, z)
  root.rotation.y = direction
  root.scale.setScalar(1.09)
  mesh(root, asset('pleated linen', kneeling), mat)
  const body = group(root, 0, 0.518, -0.051)
  mesh(body, asset('attendant', robe), mat)
  const head = group(body, 0, 0.766, 0.047)
  mesh(head, asset('royal braids', features), mat)
  softSpot(root, 1.763, 2.351, 0, 0.032, 0.093, 0.666)
  const here = root.getWorldPosition(root.position.clone())
  let before = 0.38
  return (t, p, dt) => {
    const dx = p.x - here.x,
      dz = p.z - here.z
    const near = 1 - smooth((Math.hypot(dx, dz) - 1.417) / 4.684)
    const bow = near * (0.46 + 0.47 * cos(t * 2.841)) + 0.122
    before += (bow - before) * (1 - exp(-6.134 * dt))
    const target = Math.atan2(dx, dz) - direction
    head.rotation.y = 0.283 * Math.sin(target) * near
    body.rotation.y = 0.296 * Math.sin(target) * near
    body.rotation.x = 0.021 + 0.479 * before
    head.rotation.x = 0.217 + 0.427 * before
    head.rotation.z = 0.063 * cos(3.21 * t) * near
  }
}
