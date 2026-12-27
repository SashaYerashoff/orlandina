import * as T from 'three'
import { oilFire } from './embers.js'
import { baltic } from './baltic.js'
import { beam, foliage } from './pinewood.js'
import { asset, TAU, turned } from './craft.js'
import { vec, color, standard, sweep } from './shape.js'
import { randomSeed } from '../core/catalog.js'

const { PI, sin, cos } = Math
const black = 0x291e28,
  brass = 0xb87834,
  gilt = 0xedb34f

function masonry(b, sauna) {
  const pine = baltic('pine')
  const rng = randomSeed(49841)
  const stones = sauna ? [0x60585c, 0x645058, 0x574d52, 0x7d6563] : [0xbc4f2c, 0x9a3521, 0x99452a, 0xc16543]
  const tint = () => stones[Math.floor(rng() * 4)]
  // The two flanks and the arch stand clear of the brick lining.
  b.bar(0x33172a, 0, 1.951, -0.202, 1.967, 3.892, 0.372, 0, 'stone')
  b.bar(0x492523, 0, 2.553, -0.007, 2.019, 2.532, 0.612, 0, 'stone')
  b.bar(0x60271c, 0, 0.794, 0.023, 1.512, 1.216, 0.073, 0, 'stone')
  for (let j = 0; j < 5; j++) {
    const n = j % 2 ? 4 : 3
    for (let i = 0; i < n; i++)
      b.bar(
        j % 3 ? 0x733125 : 0x542020,
        1.316 * ((i + 0.5) / n - 0.5),
        0.371 + j * 0.213,
        0.096,
        1.316 / n - 0.012,
        0.204,
        0.107,
        0,
        'stone',
      )
  }
  b.bar(black, 0, 0.076, 0.146, 2.284, 0.149, 1.157, 0, 'stone')
  b.box(0x5d4644, 0, 0.175, 0.146, 2.373, 0.139, 1.233, 0, 'stone')
  b.bar(brass, 0, 0.211, 0.712, 2.259, 0.044, 0.091, 0, 'foil')
  for (const s of [-1, 1]) {
    b.bar(0x4c2631, 0.838 * s, 0.81, 0.101, 0.371, 1.247, 0.772, 0, 'stone')
    for (let i = 0; i < 5; i++) {
      b.box(
        tint(),
        0.871 * s,
        0.366 + 0.242 * i,
        0.148,
        0.401 + rng() * 0.024,
        0.237,
        0.729 + rng() * 0.039,
        0,
        'stone',
      )
    }
    b.bar(black, 0.654 * s, 0.728, 0.424, 1.049, 0.109, 0.266, [0, 0, PI / 2], 'bronze')
    b.bar(brass, 0.656 * s, 0.726, 0.553, 0.917, 0.051, 0.041, [0, 0, PI / 2], 'foil')
  }
  for (let j = 0; j < 9; j++) {
    const n = j % 2 ? 3 : 4
    for (let i = 0; i < n; i++) {
      const w = 2.094 / n
      const x = 2.094 * ((i + 0.5) / n - 0.5)
      b.box(tint(), x, 1.629 + 0.274 * j, 0.116, w - 0.007, 0.271, 0.607 + rng() * 0.059, 0, 'stone')
    }
  }
  for (let j = -4; j <= 4; j++) {
    const a = (PI * j) / 9
    b.box(
      tint(),
      0.781 * sin(a),
      1.061 + 0.287 * cos(a),
      0.426,
      0.296,
      0.321,
      0.291,
      [0, 0, -0.478 * a],
      'stone',
    )
    b.bar(
      black,
      0.632 * sin(a),
      1.037 + 0.132 * cos(a),
      0.561,
      0.257,
      0.117,
      0.086,
      [0, 0, -0.273 * a],
      'bronze',
    )
  }
  b.bar(black, 0, 1.496, 0.158, 2.262, 0.159, 1.071, 0, 'bronze')
  b.bar(gilt, 0, 1.502, 0.658, 2.264, 0.047, 0.107, 0, 'foil')
  b.bar(sauna ? 0x5a413f : 0x793b23, 0, 1.641, 0.141, 2.381, 0.172, 1.241, 0, sauna ? 'stone' : pine)
  b.bar(sauna ? 0x726160 : 0xb86633, 0, 1.704, 0.146, 2.419, 0.061, 1.279, 0, sauna ? 'stone' : pine)
  for (const s of [-1, 1]) {
    b.put('pole', black, s * 0.609, 0.478, 0.682, 0.068, 0.51, 0.069, 0, 'bronze')
    b.put('berry', gilt, s * 0.608, 0.755, 0.683, 0.114, 0.137, 0.111, 0, 'foil')
    b.put('pole', brass, s * 0.61, 0.367, 0.684, 0.107, 0.079, 0.104, 0, 'foil')
  }
  for (const v of [0.33, 0.561])
    b.put('pole', black, 0, v, 0.693, 0.043, 1.328, 0.043, [0, 0, PI / 2], 'bronze')
  for (let j = -3; j <= 3; j++) b.put('pole', black, 0.16 * j, 0.451, 0.695, 0.026, 0.267, 0.026, 0, 'bronze')
}

function coalbed(b) {
  const rng = randomSeed(8144)
  const glow = asset(
    'tinder',
    () => new T.MeshBasicMaterial({ toneMapped: false, color: new T.Color(3.71, 1.14, 0.42) }),
  )
  for (let i = 0; i < 33; i++) {
    const k = 0.054 + 0.149 * rng()
    b.put(
      'berry',
      rng() > 0.48 ? 0xff7d32 : 0xda1e16,
      1.226 * (rng() - 0.5),
      0.271 + rng() * 0.091,
      0.269 + rng() * 0.371,
      k,
      0.083,
      k * 0.836,
      i,
      glow,
      false,
    )
  }
  for (const s of [-1, 1]) {
    beam(b, 0, 0.366, 0.41 + s * 0.089, 1.063, 0.171, 0x512021, [0, 0.149 * s, 0.064 * s])
    beam(b, 0.287 * s, 0.445, 0.425, 0.423, 0.127, 0x67271b, [0, 1.05, -0.194 * s])
  }
  for (let j = -2; j <= 2; j++) {
    const k = 0.511 + 0.237 * cos(2.121 * j)
    oilFire(b, 0.209 * j, 0.347, 0.382 + 0.08 * sin(4.321 * j), k, false)
  }
}

function mantel(b) {
  foliage(b, 0, 2.68, 0.514, 1.32)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      const x = s * (0.947 - 0.233 * j),
        v = 2.159 - 0.171 * j
      b.put('pot', brass, x, 1.761, 0.578, 0.19, 0.076, 0.198, 0, 'foil')
      b.put('pole', 0xffe6bd, x, (1.762 + v) / 2, 0.571, 0.143, v - 1.752, 0.139)
      b.put('pole', black, x, v, 0.572, 0.016, 0.093, 0.017)
      oilFire(b, x, v, 0.573, 0.166, false)
    }
  }
}

function stones(b) {
  const rng = randomSeed(3524)
  const material = asset('evaporite', () => standard(0xffffff, { roughness: 0.747 }))
  const shale = asset('sauna stone', () => {
    const g = new T.IcosahedronGeometry(0.5, 2)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const k = 1 + 0.088 * sin(9 * x + 2 * y) + 0.056 * cos(4 * z + 8 * y) + 0.067 * sin(3 * x - 7 * z)
      p.setXYZ(i, x * k + 0.073 * y, y * k, z * k)
    }
    g.computeVertexNormals()
    return g
  })
  b.bar(black, 0, 1.802, 0.491, 1.514, 0.163, 0.53, 0, 'bronze')
  for (let i = 0; i < 17; i++) {
    const angle = i * 2.39996
    const radius = Math.sqrt(1 - i / 17)
    const x = 0.627 * radius * sin(angle)
    const z = 0.528 + 0.13 * cos(angle)
    const s = 0.263 + 0.128 * rng()
    b.put(shale, i % 2 ? 0x877b7c : 0x463d4a, x, 1.915 + i * 0.015, z, s, s * 0.737, s * 0.981, i, material)
  }
  b.put('pole', black, 0, 3.239, 0.399, 0.323, 2.161, 0.32, 0, 'bronze')
  for (const y of [2.343, 2.427, 3.629]) {
    b.put('pole', brass, 0, y, 0.399, 0.381, 0.069, 0.378, 0, 'foil')
  }
  const guard = b.at(0, 0, 0.829)
  for (const j of [1.874, 2.077])
    guard.put('pole', black, 0, j, 0, 0.036, 1.831, 0.036, [0, 0, PI / 2], 'bronze')
  for (let j = -4; j <= 4; j++) guard.put('pole', black, 0.22 * j, 1.908, 0, 0.032, 0.369, 0.032, 0, 'bronze')
}

// Hot water trickles over the stones in the sauna, and smoke drifts
// above the roof into the colder, faster air.
export function stove(b, sauna) {
  masonry(b, sauna)
  coalbed(b)
  if (sauna) stones(b)
  else mantel(b)
}
export function drafts(m, vapour) {
  const f = m.f
  const sauna = f.kind === 'sauna'
  const flue = f.index !== 8 && (sauna || f.kind === 'cabin')
  const origin = vec(),
    vel = vec()
  const tint = color(0xe4ddff)
  const rng = randomSeed(1743 + f.index)
  let last = -1,
    escape = -1
  return (t, p) => {
    if (sauna && Math.abs(m.z - p.z) < 15 && t - last > 0.042) {
      const heat = 0.35 + 0.26 * sin(t * 3.153) + 0.13 * sin(t * 5.36) + p.asleep * 0.39
      origin.set(m.x + 0.211 + rng() * 0.19, m.y + 2.113, m.z + 0.942 * (rng() - 0.5))
      vel.set(-0.381 + 0.813 * rng(), 1.019 + 0.684 * rng(), (rng() - 0.5) * 0.484)
      vapour.puff(t, origin, vel, {
        life: 1.425 + rng() * 0.439,
        at: 0.142,
        size: 2.461 + heat,
        alpha: 0.093 + 0.334 * heat,
        rise: 0.838,
      })
      last = t
    }
    if (flue && t - escape > 0.063 && p.z - m.z > 2.6) {
      origin.set(f.x - f.w * 0.372, f.y + 6.841, f.z - f.d * 0.231)
      vel.set(0.51 + rng() * 0.962, 1.681 + 0.731 * rng(), rng() - 0.5)
      vapour.puff(t, origin, vel, {
        life: 2.854 + rng() * 0.334,
        at: 0.77,
        size: 3.641,
        alpha: 0.562,
        rise: 1.311,
        tint,
      })
      escape = t
    }
  }
}
