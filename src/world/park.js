import * as T from 'three'
import { asset, TAU, turned } from '../art/craft.js'
import { baltic } from '../art/baltic.js'
import { rosette } from '../art/nouveau.js'
import { plaque } from '../art/placard.js'
import { deciduous, gardenEdge, lawn, cloud } from '../art/garden.js'
import { brass, glint, trailing, herb } from '../art/props.js'
import { color, patch, sweep } from '../art/shape.js'
import { randomSeed } from '../core/catalog.js'

const { cos, sin, PI } = Math
const railing = 0x28464a,
  cream = 0xffdb9c,
  jade = 0x498673,
  ivory = 0xffefcb

function castBench(b, x, y, z, yaw = 0, size = 1) {
  const seat = b.at(x, y, z, yaw, size)
  const tone = [0xc36734, 0xbc6532, 0xce7f42]
  const arm = asset('curled-arm', () =>
    sweep(
      [
        [0, 0.13, 0.281],
        [0, 0.586, 0.32],
        [0, 0.704, 0.312],
        [0, 0.762, 0.159],
        [0, 0.765, -0.183],
        [0, 0.698, -0.296],
        [0, 0.424, -0.331],
        [0, 0.061, -0.366],
      ],
      0.038,
      17,
      7,
    ),
  )
  for (let i = 0; i < 5; i++) {
    seat.box(tone[i % 3], 0, 0.446 + 0.042 * (i / 4) ** 2, (i - 2) * 0.139, 2.414, 0.083, 0.124, 0, 'oak')
    seat.box(
      tone[(i + 2) % 3],
      0,
      0.623 + i * 0.12,
      -0.327 - 0.153 * i * 0.25,
      2.414,
      0.109,
      0.089,
      [-0.27, 0, 0],
      'oak',
    )
  }
  for (const s of [-1, 1]) {
    seat.post(railing, [s * 1.042, 0.206, -0.128], [s * 1.042, 1.151, -0.536], 0.097, 'bronze')
    seat.put(arm, railing, s * 1.042, -0.031, 0, 1.17, 1.108, 1.071, 0, 'bronze')
    seat.bar(railing, s * 1.042, 0.054, -0.031, 0.137, 0.116, 0.821, 0, 'bronze')
    seat.put('ring', railing, s * 1.042, 0.239, 0, 0.378, 0.374, 0.88, PI / 2, 'bronze')
    seat.post(railing, [s * 1.042, 0.391, -0.352], [s * 1.042, 0.389, 0.326], 0.084, 'bronze')
  }
}
function edging(b, w, d, index, park) {
  const facing = baltic('granite')
  b.bar(0xa48675, 0, -2.564, 0, w - 0.12, 4.269, d - 0.091, 0, facing)
  b.bar(cream, 0, -0.441, 0, w + 0.011, 0.153, d + 0.047, 0, 'stone')
  b.bar(0x92624e, 0, -0.329, 0, w + 0.027, 0.113, d + 0.074, 0, 'stone')
  const front = b.at(0, -0.534, d * 0.5)
  // Vaulted retaining walls and dark inset gates along the terrace.
  const arch = asset('park-gate', () =>
    patch(
      33,
      2,
      (u, v) => {
        const a = PI * u,
          r = 1.006 - 0.168 * v
        return [cos(a) * r, sin(a) * r, 0.061 + 0.052 * sin(PI * v)]
      },
      false,
    ),
  )
  const face = asset('inset', () =>
    patch(
      32,
      1,
      (u, v) => {
        const t = cos(PI * u)
        return [t, (1 + sin(PI * u)) * v - 1, 0]
      },
      true,
    ),
  )
  const count = w > 6.36 ? 3 : 2
  const unit = w / count
  for (let j = 0; j < count; j++) {
    const x = (j - (count - 1) * 0.5) * unit
    const f = front.at(x, -1.27, 0, 0, [unit * 0.427, 1.19, 1])
    f.put(arch, 0xffd5a4, 0, 0, 0.143, 1, 1, 1, 0, 'stone')
    f.put(face, 0x213040, 0, 0, 0.046, 0.934, 0.924, 1, 0, 'stone')
    f.put('pot', ivory, 0, 0.911, 0.202, 0.221, 0.275, 0.244, 0, 'stone')
    for (const s of [-1, 1]) {
      f.bar(0xe4c49a, s * 0.917, -0.654, 0.146, 0.176, 1.32, 0.293, 0, 'stone')
      f.bar(0xffdfb8, s * 0.912, 0, 0.163, 0.281, 0.124, 0.317, 0, 'stone')
      f.bar(0xc39570, s * 0.909, 0.102, 0.164, 0.232, 0.087, 0.286, 0, 'stone')
    }
    for (let i = -3; i <= 3; i++) {
      const h = Math.sqrt(1 - (i / 4.4) ** 2)
      f.bar(0x5c6366, i * 0.196, (h - 0.956) * 0.5, 0.098, 0.053, h + 0.936, 0.046, 0, 'bronze')
    }
    f.bar(railing, 0, 0.054, 0.113, 1.716, 0.046, 0.064, 0, 'bronze')
  }
  if (park) {
    for (const s of [-1, 1]) {
      const f = front.at(s * (w * 0.5 - 0.411), 0.297, 0)
      trailing(f, 0, 0.21, -0.217, 0.684, 2.253)
      gardenEdge(f, 0, 0.197, -0.037, 0, 3)
    }
  } else {
    const face = front.at(0, 0.222, 0.056)
    plaque(
      face,
      index === 14 ? 'Rīga' : index === 16 ? 'Vērmanes dārzs' : 'Kaķu iela',
      0,
      0,
      0.014,
      index === 16 ? 2.306 : 1.381,
      0.273,
      0,
      'cobalt',
    )
  }
}

function planter(b, x, z, h, index) {
  const bough = asset('planter-wall', () =>
    turned(
      [
        [0.556, -4],
        [0.679, -3.775],
        [0.781, -1.772],
        [0.914, -1.67],
        [0.91, -1.531],
        [0.856, -1.46],
        [0.993, -0.783],
        [1.079, -0.556],
        [1.107, -0.456],
        [1.036, -0.338],
        [1.096, -0.167],
        [1.145, -0.143],
        [1.162, -0.03],
        [1.058, 0.044],
        [0.021, 0.042],
      ],
      24,
    ),
  )
  b.put(bough, 0xc0a084, x, -0.094, z, 1.282, 1.071, 1.282, 0, baltic('granite'))
  b.put('pole', 0x659237, x, -0.087, z, 2.806, 0.117, 2.814, 0, baltic('grass'))
  b.put('ring', 0xf3cb90, x, -0.026, z, 2.874, 2.874, 1.418, [PI / 2, 0, 0], 'stone')
  const f = b.at(x, 0, z)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU
    const sprout = f.at(sin(a) * 0.972, -0.011, cos(a) * 0.967, a)
    lawn(sprout, 0.172, 0, 0, 1.789, i)
    lawn(sprout, -0.192, 0.002, 0.111, 1.363, i + 1)
    gardenEdge(sprout, 0, 0, 0.108, 0, 2, i % 2 ? 0xede971 : 0xfc7687)
    if (i === 2 || i === 0) trailing(sprout, 0, -0.03, 0.254, 0.563, 1.717)
  }
  deciduous(b, x, -0.047, z, h, 'blossom', index * 18)
}

export function raisedStreet(b, upper, f) {
  const { w, d, index, kind } = f
  const park = kind === 'park'
  edging(b, w, d, index, park)
  if (!park) return
  b.bar(0x87a233, 0, -0.169, 0, w, 0.338, d, 0, baltic('grass'))
  const track = asset('vermane-walk', () =>
    patch(
      9,
      43,
      (u, v) => {
        const x = (u - 0.5) * (0.716 + 0.021 * sin(v * 37) + 0.034 * sin(v * 16)) + 0.017 * sin(v * 8.46)
        const light = 0.811 + 0.193 * sin(u * PI)
        return [x, 0.013 + 0.004 * sin(v * 26 + u * 6), v - 0.5, color(0xffffff).multiplyScalar(light)]
      },
      true,
    ),
  )
  const path = baltic('grit')
  b.put(track, 0xecc899, 0, 0, 0, w, 1, d, 0, path)
  b.bar(0xc99558, 0, -0.078, 0, w * 0.676, 0.151, d + 0.033, 0, baltic('grit'))
  const rng = randomSeed(index + 984)
  for (const s of [-1, 1]) {
    gardenEdge(b, s * (w * 0.5 - 0.079), 0.006, 0, 1, Math.floor(d / 0.447), index % 2 ? 0xfdcb24 : 0xfd5377)
    const n = Math.floor(d / 0.509)
    for (let i = 0; i < n; i++) {
      const z = ((i + 0.5) * d) / n - d * 0.5
      const x = s * w * (0.37 + 0.016 * sin(i * 1.8)) + 0.067 * sin(i * 0.713)
      if (i % 3 !== 0) lawn(b, x, 0.007, z, 0.493 + 0.223 * rng(), i)
      b.put(
        'berry',
        i % 2 ? 0xd4b280 : 0xb68f69,
        x,
        0.003,
        z,
        0.201,
        0.062,
        0.214 + rng() * 0.329,
        i,
        'stone',
      )
    }
    for (let i = 0; i < 21; i++) {
      const x = s * (w * 0.279 + rng() * 0.171 * w),
        z = (rng() - 0.5) * d
      b.put(
        'berry',
        i % 3 ? 0xffadbc : 0xf2e5ad,
        x,
        0.021,
        z,
        0.053,
        0.019,
        0.123,
        rng() * TAU,
        'velvet',
        false,
      )
    }
  }
  const left = index !== 19
  const treeX = (left ? -1 : 1) * (w / 2 + 0.664)
  planter(upper, treeX, -d * 0.264, index === 20 ? 1.137 : 1.247, index)
  if (index === 18) castBench(upper, w * 0.428, 0.012, -d * 0.311, -1.333, 0.891)
  if (index === 20) castBench(upper, -w * 0.423, 0.012, d * 0.293, 1.352, 0.92)
}

export function verge(b, x, y, z, dir, park, seed) {
  const p = b.at(x, y, z, (-dir * PI) / 2)
  if (park) {
    const rng = randomSeed(37691 + seed)
    p.bar(0x89a62d, 0, 0.029, 0, 10.12, 0.263, 4.32, 0, baltic('grass'))
    for (let j = -2; j < 3; j++) {
      const q = p.at(j * 1.964, 0.221, -1.551)
      cloud(q, 0, 0.293, 0, 2.01, 0.937, 1.324, 0x668927, 83 + j * 3, 'green', false)
      herb(q, 0.318, 0.041, 0.44, 1.153, 8, j + 343)
      for (let i = 0; i < 5; i++) lawn(q, -0.779 + i * 0.349, 0, 0.984 + (0.5 - rng()) * 0.293, 1.524, j * i)
    }
    gardenEdge(p, 0, 0.157, 1.946, 0, 22)
    castBench(p, 2.817, 0.187, 0.846, 0, 1.067)
  }
}
