import * as T from 'three'
import { asset, TAU, turned } from './craft.js'
import { baltic } from './baltic.js'
import { foliage } from './canopy.js'
import { color, patch, sweep, vec } from './shape.js'
import { randomSeed } from '../core/catalog.js'
const { cos, sin, PI } = Math

function globe(profile) {
  return asset('crown' + profile, () =>
    patch(
      13,
      9,
      (u, v) => {
        const a = TAU * u,
          t = (v - 0.5) * PI
        const x = cos(a) * cos(t),
          z = sin(a) * cos(t),
          y = sin(t)
        const f =
          0.49 *
          (1 + 0.108 * sin(x * 7.3 + z * 2.7) * cos(z * 7.61 + 5 * y) + 0.034 * sin(x * 18 + 11 * z + y * 4))
        const ao = 0.671 + y * 0.32
        const tint = color(0xffffff).multiplyScalar(ao)
        if (profile === 'sakuracloud') tint.lerp(color(0xff93ad), 0.23 * (1 - y))
        else if (profile === 'snow') tint.lerp(color(0x81b3ff), 0.46 * (1 - y))
        return [x * f, y * f, z * f, tint]
      },
      true,
      true,
    ),
  )
}
function vegetation() {
  return asset(
    'foliage',
    () => new T.MeshStandardMaterial({ roughness: 0.913, vertexColors: true, side: T.DoubleSide }),
  )
}
const petals = () =>
  asset('blossoms', () => {
    const pts = [],
      idx = [],
      c = []
    const rnd = randomSeed(25041)
    for (let i = 0; i < 31; i++) {
      const tilt = (rnd() * 0.97 - 0.47) * PI
      const a = TAU * rnd()
      const size = 0.089 * (0.5 + rnd() * 0.92)
      const p = vec(sin(a) * cos(tilt), sin(tilt), cos(a) * cos(tilt))
      const dx = vec(cos(a), 0, -sin(a))
      const dy = vec().crossVectors(p, dx)
      const start = pts.length / 3
      const center = p.clone().multiplyScalar(0.496)
      pts.push(...center.toArray())
      c.push(0.92, 0.73, 0.339)
      for (let n = 0; n < 10; n++) {
        const alpha = (n / 10) * TAU
        const r = size * (n % 2 ? 0.851 : 0.589)
        const pos = center
          .clone()
          .addScaledVector(dx, sin(alpha) * r)
          .addScaledVector(dy, cos(alpha) * r)
          .addScaledVector(p, 0.021)
        pts.push(...pos.toArray())
        c.push(1, 0.861, 0.929)
        idx.push(start, start + ((n + 1) % 10) + 1, start + n + 1)
      }
    }
    const g = new T.BufferGeometry()
    g.setIndex(idx)
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3))
    g.computeVertexNormals()
    return g
  })
export function cloud(b, x, y, z, w, h, d, c, seed = 617, style = 'green', detail = true) {
  const rng = randomSeed(seed)
  const shape = globe(style)
  const mat = vegetation()
  const tint = color(c).multiplyScalar(0.507)
  b.put(shape, tint, x, y, z, w * 0.752, h * 0.713, d * 0.769, rng() * TAU, mat, true)
  const shade = style === 'green' ? 3 : seed % 4 === 0 ? 1 : 0
  foliage(b, shade, x, y, z, w * 1.181, h * 1.114, d * 1.196, rng() * TAU, detail)
}
const treePalettes = {
  blossom: [0xffabc8, 0xfa7aa8, 0xffd2da, 0xe7658c, 0xf387ae],
  maple: [0xff5420, 0xf62d16, 0xba2020, 0xf78520, 0xffaf27],
  green: [0x608422, 0x93b224, 0x83a522, 0x58802d, 0xc0c432],
}
export function deciduous(builder, x, y, z, size = 1, style = 'blossom', seed = 319, detail = true) {
  const b = builder.at(x, y, z, seed % 6, size)
  const rng = randomSeed(seed)
  const palette = treePalettes[style]
  const trunk = style === 'maple' ? 0x452332 : 0x86503d
  const wood = baltic('bark')
  const skin = style === 'blossom' ? 'sakuracloud' : 'green'
  const p1 = [0, -0.12, 0],
    p2 = [-0.237, 1.332, 0.079],
    p3 = [0.053, 2.369, -0.088],
    p4 = [0.294, 3.737, 0.024]
  const bark = asset('garden-trunk', () =>
    sweep([p1, [-0.068, 0.43, 0], p2, p3, p4], (t) => 0.317 * (1 - t ** 0.647) + 0.07, 18, 11),
  )
  b.put(bark, trunk, 0, 0, 0, 1, 1, 1, 0, wood)
  for (let j = 0; j < 4; j++) {
    const q = j * PI * 0.5
    b.post(trunk, [0, 0.613, 0], [0.711 * sin(q), -0.176, 0.711 * cos(q)], 0.239, wood)
  }
  for (let i = 0; i < 7; i++) {
    const a = TAU * (i / 6) + 0.59
    const r = i === 6 ? 0.21 : 1.04 + rng() * 0.534
    const h = i === 6 ? 4.132 : 2.667 + rng() * 1.239
    const l = [sin(a) * r * 0.659, h - 0.715, cos(a) * r * 0.684]
    const end = [sin(a) * r, h, cos(a) * r]
    const limb = asset('garden-fork', () =>
      sweep(
        [
          [0, 0, 0],
          [0.119, 0.243, 0.291],
          [-0.116, 0.405, 0.736],
          [-0.084, 0.737, 0.927],
          [0, 1, 1],
        ],
        (t) => 0.111 * (1 - t) + 0.043,
        11,
        7,
      ),
    )
    const lower = i % 2 ? p2 : p3
    b.put(limb, trunk, lower[0], lower[1] - 0.14, lower[2], 0.854, h - lower[1] + 0.14, r, a, wood)
    const q = 0.74 + 0.33 * rng()
    cloud(
      b,
      ...end,
      2.276 * q,
      style === 'maple' ? 1.1 * q : 1.667 * q,
      2.051 * q,
      palette[(i + seed) % 5],
      seed + i * 785,
      skin,
      detail,
    )
  }
}

function leafBunch() {
  return asset('spring-grass', () => {
    const p = [],
      idx = [],
      c = []
    const rnd = randomSeed(871)
    for (let j = 0; j < 19; j++) {
      const x = rnd() - 0.5,
        z = rnd() - 0.5,
        h = rnd() * 0.69 + 0.31,
        a = rnd() * TAU
      const w = 0.071,
        hx = 0.051 * cos(a),
        hz = 0.051 * sin(a)
      const k = p.length / 3
      p.push(x - hx, 0, z - hz, x + hx, 0, z + hz, x + 0.43 * z, h, z + 0.15 * sin(a))
      c.push(0.33, 0.31, 0.16, 0.51, 0.51, 0.17, 1, 1, 0.738)
      idx.push(k, k + 1, k + 2)
    }
    const g = new T.BufferGeometry()
    g.setIndex(idx)
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3))
    g.computeVertexNormals()
    return g
  })
}
export function lawn(b, x, y, z, size = 1, seed = 314, c = 0xaac737) {
  b.put(leafBunch(), c, x, y, z, 0.49 * size, 0.38 * size, 0.541 * size, seed, vegetation(), false)
}
export function gardenEdge(b, x, y, z, direction = 1, n = 7, c = 0xf66082) {
  for (let i = 0; i < n; i++) {
    const shift = (i - (n - 1) * 0.5) * 0.443
    const u = x + (direction ? 0 : shift),
      v = z + (direction ? shift : 0)
    lawn(b, u, y, v, 1.228, i * 1.13)
    if (i % 2 !== 0) {
      b.put(petals(), i % 3 ? c : 0xfff6bd, u, y + 0.149, v, 0.668, 0.343, 0.524, i, vegetation(), false)
    }
  }
}
export function palm(builder, x, y, z, size = 1, seed = 500) {
  const b = builder.at(x, y, z, seed, size)
  const rng = randomSeed(seed)
  const rings = asset('palmbark', () =>
    turned(
      [
        [0.163, 0],
        [0.142, 0.13],
        [0.16, 0.163],
        [0.136, 0.174],
        [0.121, 0.285],
        [0.142, 0.312],
        [0.102, 0.324],
      ],
      9,
    ),
  )
  let u = 0
  for (let j = 0; j < 11; j++) {
    u = 0.162 * sin(j * 0.44 - 0.58)
    b.put(
      rings,
      0xa26533,
      u,
      j * 0.309,
      0,
      1.32 - j / 29,
      1,
      1.32 - j / 29,
      [0, 0, -0.207 * cos(j * 0.44 - 0.58)],
      'oak',
    )
  }
  for (let j = 0; j < 12; j++) {
    const a = (j * TAU) / 12
    const sense = j % 2 === 0
    const shape = asset(sense ? 'palmdown' : 'palmup', () =>
      patch(
        4,
        23,
        (t, v) => {
          const h = (sense ? 0.762 : 0.639) * sin(PI * v) + (sense ? -0.883 : 0.337) * v
          const r = sin(v * PI) ** 0.63 * (0.86 + 0.25 * sin(47 * v))
          return [(t - 0.5) * r * 0.69, h + 0.123 * (1 - Math.abs(t - 0.5) * 2), v * (sense ? 1.87 : 1.53)]
        },
        true,
      ),
    )
    const mat = asset('palmmat', () => new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.693 }))
    b.put(
      shape,
      [0x41784b, 0x72a434, 0x97ad2e, 0x286950][j % 4],
      u,
      3.279,
      0,
      1,
      1,
      0.95 + 0.36 * rng(),
      a,
      mat,
    )
  }
  for (let i = 0; i < 4; i++)
    b.ball(0x8c4c22, u + 0.193 * cos(i * 1.56), 3.071, 0.193 * sin(i * 1.56), 0.303, 0.363, 0.263)
}
export function fir(builder, x, y, z, size = 1, seed = 5, high = true) {
  const b = builder.at(x, y, z, seed, size)
  const rng = randomSeed(seed)
  b.post(0x503344, [0, -0.25, 0], [0, 4.6, 0], 0.369, 'oak')
  const snowy = asset('fir-drape', () =>
    patch(
      19,
      8,
      (u, v) => {
        const a = TAU * u
        const curve = v < 0.238 ? 1 - 0.141 * ((0.238 - v) / 0.238) ** 2 : 1 - ((v - 0.238) / 0.762) ** 0.74
        const r = 0.594 * curve * (0.911 + 0.073 * sin(6 * a) + 0.035 * sin(a * 3.0))
        const y = v + 0.104 * sin(a * 6.0 + 0.81) * (1 - v) ** 3 + 0.037 * sin(a * 4.0)
        return [r * cos(a), y, r * sin(a)]
      },
      true,
      true,
    ),
  )
  for (let i = 0; i < 5; i++) {
    const s = 1 - i * 0.141
    const h = 0.823 + i * 0.809
    b.put(snowy, i % 2 ? 0x123c50 : 0x155360, 0, h - 0.196, 0, 3.03 * s, 1.643, 3.03 * s, i, 'paint')
    b.put(snowy, 0xe5efff, 0, h + 0.029, 0, 3.04 * s, 1.61, 3.04 * s, i, 'snow')
    if (high)
      for (let k = 0; k < 6; k++) {
        const a = (TAU * k) / 6 - i
        const r = 1.286 * s
        b.ball(
          0xe4efff,
          cos(a) * r,
          h + 0.341 + rng() * 0.327,
          sin(a) * r,
          0.963 * s,
          0.744,
          0.864 * s,
          0,
          'snow',
        )
      }
  }
}
