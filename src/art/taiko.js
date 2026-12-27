import * as T from 'three'
import { asset, turned, TAU } from './craft.js'
import { baltic } from './baltic.js'
import { lantern, mossStone } from './lanterns.js'
import { fallen } from './momiji.js'
import { randomSeed } from '../core/catalog.js'
import { offset, gradeZ } from '../play/contour.js'

const { PI, atan, sqrt } = Math
const black = 0x291e34,
  red = 0xc42414,
  oxblood = 0x7d1b19,
  brass = 0xf2bc59

// A curved timber with chased edges. Parallel offsets keep the handrail
// and its inlay exactly the same distance above each board of the arch.
function bowed(f, round = false) {
  const rise = -offset(f, 0, f.d * 0.5)
  return asset('taiko-rail/' + round + '/' + rise.toFixed(5), () => {
    const slices = 31
    const points = [],
      indices = [],
      uv = []
    const profile = round
      ? Array.from({ length: 10 }, (_, i) => [
          Math.cos((-i / 10) * TAU) * 0.5,
          Math.sin((-i / 10) * TAU) * 0.5,
        ])
      : [
          [-0.42, -0.5],
          [-0.5, -0.4],
          [-0.5, 0.4],
          [-0.42, 0.5],
          [0.42, 0.5],
          [0.5, 0.4],
          [0.5, -0.4],
          [0.42, -0.5],
        ]
    const n = profile.length
    for (let i = 0; i <= slices; i++) {
      const t = i / slices
      const h = -rise * (2 * t - 1) ** 2
      for (const [j, [x, y]] of profile.entries()) {
        const u = i * n + j,
          v = i * n + ((j + 1) % n)
        points.push(x, h + y * (round ? 0.081 : 0.166), t - 0.5)
        uv.push(j / n, t)
        if (i) indices.push(u - n, u, v - n, v - n, u, v)
      }
    }
    const last = n * slices
    for (let j = 1; j < n - 1; j++) {
      indices.push(0, j, j + 1, last, last + j + 1, last + j)
    }
    const g = new T.BufferGeometry()
    g.setIndex(indices)
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.computeVertexNormals()
    return g
  })
}

export function archedBridge(b, f, upper) {
  const { w, d, index } = f
  const rng = randomSeed(12491 + index)
  const lacquer = baltic('lacquer')
  const timber = baltic('screen')
  const granite = baltic('basalt')
  const lampFinial = asset('ornamental post', () =>
    turned(
      [
        [0.001, -0.017],
        [0.11, -0.017],
        [0.114, 0.018],
        [0.109, 0.054],
        [0.069, 0.074],
        [0.084, 0.119],
        [0.089, 0.172],
        [0.069, 0.204],
        [0.044, 0.253],
        [0.006, 0.291],
      ],
      13,
    ),
  )
  const base = asset('taiko-shoe', () =>
    turned(
      [
        [0.009, -1.246],
        [0.218, -1.246],
        [0.218, -0.357],
        [0.254, -0.335],
        [0.254, -0.271],
        [0.208, -0.25],
        [0.162, 0.172],
        [0.232, 0.196],
        [0.236, 0.237],
        [0, 0.237],
      ],
      12,
    ),
  )
  const n = Math.ceil(d / 0.352)
  const plank = d / n
  for (let i = 0; i < n; i++) {
    const dz = (i + 0.5 - n / 2) * plank
    const slope = gradeZ(f, f.z + dz)
    const arc = offset(f, 0, dz)
    const tilt = -atan(slope),
      length = plank * sqrt(1 + slope * slope)
    const tint = [0xa33e21, 0xc45c35, 0xc44d2b, 0xb3411e, 0xd55933][i % 5]
    b.bar(0x5b2a25, 0, arc - 0.138, dz, w, 0.117, length + 0.017, [tilt, 0, 0], timber)
    b.bar(tint, 0, arc - 0.051, dz, w - 0.028, 0.109, length - 0.009, [tilt, 0, 0], timber)
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - 0.399)
      b.put('berry', i % 3 ? 0x674139 : brass, x, arc + 0.004, dz, 0.056, 0.021, 0.054, 0, 'bronze', false)
      if (rng() < 0.57) {
        const dx = s * (w / 2 - 0.503 - rng() * 0.653)
        fallen(b, dx, arc + 0.012, dz, rng() * 0.14 + 0.146, [tilt, rng() * TAU, 0, 'XYZ'], i)
      }
    }
  }
  const rail = bowed(f),
    top = bowed(f, true)
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.147)
    b.put(rail, oxblood, x, -0.242, 0, 0.461, 1, d + 0.009, 0, lacquer)
    b.put(rail, red, x, -0.361, 0, 0.378, 1, d + 0.031, 0, lacquer)
    b.put(top, brass, x + s * 0.238, -0.215, 0, 0.036, 1, d + 0.007, 0, 'foil')
    for (const v of [-1, 1]) {
      const z = v * d * 0.342
      b.put(base, 0x89787d, x, -0.827, z, 1.53, 1.44, 1.53, 0, granite)
      b.bar(oxblood, 0, -0.741, z, w + 0.363, 0.29, 0.357, 0, lacquer)
      b.bar(black, x, -0.734, z, 0.774, 0.373, 0.486, 0, lacquer)
      b.put('coin', brass, x + s * 0.381, -0.72, z, 0.203, 0.047, 0.201, [0, 0, PI / 2], 'foil')
      mossStone(b, x + s * 0.114, -f.y - 0.296, z, 1.287, 0.813, 1.37, v * 0.281, 0xad9897, false)
    }
    for (let j = 0; j <= 10; j++) {
      const high = j % 5 === 0
      const z = (j / 10 - 0.5) * (d - 0.097)
      const h = offset(f, 0, z)
      const ht = high ? 1.061 : 0.768
      const wid = high ? 0.219 : 0.107
      upper.bar(high ? red : 0xa62a12, x, h + ht * 0.5 - 0.093, z, wid, ht + 0.246, wid, 0, lacquer)
      if (high) {
        upper.bar(black, x, h + 1.092, z, 0.251, 0.158, 0.258, 0, lacquer)
        upper.bar(brass, x, h + 0.927, z, 0.237, 0.066, 0.234, 0, 'foil')
        upper.put(lampFinial, brass, x, h + 1.159, z, 1, 1, 1, 0, 'foil')
        upper.bar(black, x, h + 0.122, z, 0.247, 0.233, 0.251, 0, lacquer)
      }
      if (j % 2 === 0)
        upper.put(
          'coin',
          brass,
          x - s * 0.104,
          h + 0.533,
          z,
          0.076,
          0.031,
          0.077,
          [0, 0, PI / 2],
          'foil',
          false,
        )
    }
    upper.put(rail, red, x, 0.798, 0, 0.184, 1, d + 0.12, 0, lacquer)
    upper.put(top, 0xeb4c25, x, 0.87, 0, 0.191, 1, d + 0.112, 0, lacquer)
    upper.put(top, 0xbc2313, x, 0.389, 0, 0.093, 1, d, 0, lacquer)
    upper.put(top, oxblood, x, 0.132, 0, 0.138, 1, d, 0, lacquer)
    for (const v of [-1, 1]) {
      const at = v * (d - 0.097) * 0.4
      upper.bar(red, x, 1.043 + offset(f, 0, at), at, 0.106, 0.54, 0.11, 0, lacquer)
      upper.bar(brass, x + s * 0.47, 1.223 + offset(f, 0, at), at, 0.03, 0.164, 0.03, 0, 'foil')
      upper.bar(oxblood, x + s * 0.193, 1.296 + offset(f, 0, at), at, 0.548, 0.083, 0.086, 0, lacquer)
      lantern(upper, x + s * 0.477, 0.852 + offset(f, 0, at), at, 0.661)
    }
  }
}
