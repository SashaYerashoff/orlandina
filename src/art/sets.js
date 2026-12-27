import { SEASONS, hash } from '../core/catalog.js'

// Model units are studs. Every entry is a distinct rigid piece, at its own
// placement and in its own colour. Small stud caps belong to their parent.
const ink = 0x143a50,
  gold = 0xf8ac21,
  bronze = 0xad531e,
  red = 0xe73529,
  wine = 0x9c2024,
  oak = 0x86412a,
  cream = 0xffefbf,
  ivory = 0xfffaf0,
  slate = 0x45596b,
  sky = 0x4ab3e4,
  green = 0x298157,
  mint = 0x67cda6,
  glass = 0x86e5e9,
  night = 0x133055,
  teal = 0x1e8c99,
  amber = 0xffcb49,
  gray = 0xb3a99b

class Kit {
  constructor(id) {
    this.id = id
    this.pieces = []
    const base = [0xd4b89d, 0xf5bd59, 0x77ae54, 0xe5faff][id]
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 4; k++) this.part(k * 6 - 9, 0, j * 6 - 6, 6, 0.45, 6, ink, false)
    this.part(0, 0.45, 0, 24, 0.15, 18, gold, false)
    this.part(0, 0.6, 0, 24, 0.39, 18, ink, false)
    this.part(0, 0.99, 0, 23.5, 0.24, 17.5, base, true)
  }
  part(x, y, z, w, h, d, c, stud = true, r = 0, rough = 0.34) {
    const b = { x, y, z, w, h, d, c, stud, r, rough }
    if (this.module) b.module = this.module
    this.pieces.push(b)
    return b
  }
  roof(x, y, z, w, d, c = red, layers = 4) {
    for (let i = 0; i < layers; i++)
      this.part(
        x,
        y + i * 0.52,
        z,
        w - i * 0.12,
        0.52,
        Math.max(1, d - (d - 1) * (i / (layers - 1))),
        i % 2 === 0 ? c : c === red ? wine : ink,
      )
  }
  tree(x, y, z, leaf, size = 1) {
    const b = (dx, dy, dz, w, h, d, c, l = true) =>
      this.part(x + dx * size, y + dy * size, z + dz * size, w * size, h * size, d * size, c, l)
    b(0, 0, 0, 1.05, 3, 1.05, oak, false).mark = 'trunk'
    b(-0.76, 2, 0, 2, 0.61, 0.8, oak, false).mark = 'bough'
    b(-1.5, 2.4, 0, 0.7, 1, 0.7, oak, false).mark = 'twig'
    b(0.6, 2.7, 0.3, 2, 0.7, 0.9, oak, false).mark = 'bough'
    const colors = Array.isArray(leaf) ? leaf : [leaf, 0xe94373, 0xffc2c7]
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i / 17) * 2.34
      b(
        Math.cos(a) * r,
        5.75 - 0.91 * r,
        Math.sin(a) * r * 0.77,
        1.9,
        0.68,
        1.51,
        colors[i % 3],
        false,
      ).mark = this.id === 0 ? 'blossom' : 'maple'
    }
  }
  fir(x, y, z, f = 1) {
    this.part(x, y, z, 0.91 * f, f, 0.91 * f, oak)
    for (let i = 0; i < 4; i++) {
      const w = (3.63 - 0.85 * i) * f
      this.part(x, y + (0.6 + i * 1.12) * f, z, w, 0.73 * f, w, green, false).mark = 'evergreen'
      this.part(x, y + (1.33 + i * 1.12) * f, z, w - 0.3 * f, 0.4 * f, w - 0.3 * f, ivory, false).mark =
        'snow'
    }
  }
  window(x, y, z, w = 1.35, h = 2, c = night, t = cream) {
    this.part(x, y, z, w, h, 0.32, c, false).mark = 'window'
    this.part(x, y - 0.19, z, w + 0.32, 0.24, 0.55, t)
    this.part(x, y + h - 0.12, z, w + 0.33, 0.27, 0.54, t)
    this.part(x, y, z + 0.17, 0.115, h, 0.12, t, false)
  }
  lamp(x, y, z, h = 2.2) {
    this.part(x, y, z, 0.73, 0.38, 0.73, ink)
    this.part(x, y + 0.38, z, 0.28, h, 0.28, slate)
    this.part(x, y + h + 0.35, z, 0.86, 0.27, 0.86, ink)
    this.part(x, y + h + 0.62, z, 0.7, 0.9, 0.7, amber, false).mark = 'lamp'
    this.part(x, y + h + 1.52, z, 1.07, 0.26, 1.07, ink, false).mark = 'shade'
    this.part(x, y + h + 1.78, z, 0.47, 0.29, 0.47, gold)
  }
  train(x, y, z, tram) {
    this.module = tram ? 'tram' : 'train'
    const c = tram ? 0x1d6ac3 : green
    for (let i = -1; i < 2; i++) {
      for (const s of [-1, 1])
        this.part(x + i * 1.96, y, z + s * 0.82, 1, 0.94, 0.46, ink, false).mark = 'wheel'
      this.part(x + i * 1.96, y + 0.22, z + 1.066, 0.57, 0.53, 0.095, gold, false).mark = 'hub'
    }
    this.part(x, y + 0.79, z, 6.6, 0.6, 2.42, c, false).mark = 'chassis'
    this.part(x, y + 1.39, z, 6.6, 0.7, 2.42, tram ? cream : red)
    if (tram) {
      this.part(x, y + 2.09, z, 6.4, 1.54, 2.27, sky, false).mark = 'tramglass'
      for (let j = 0; j < 6; j++) this.part(x - 3.1 + j * 1.24, y + 2.09, z, 0.21, 1.55, 2.45, cream, false)
      this.part(x, y + 3.63, z, 6.85, 0.32, 2.71, cream)
      this.part(x, y + 3.95, z, 5.49, 0.22, 2.35, slate)
      this.part(x, y + 4.17, z, 0.31, 0.8, 0.42, ink, false).mark = 'trolley'
      this.part(x, y + 4.97, z, 2.34, 0.16, 0.51, ink, false)
    } else {
      this.part(x + 1.79, y + 2.09, z, 2.71, 1.88, 2.31, green)
      this.part(x + 1.79, y + 2.46, z + 1.17, 1.32, 1, 0.19, amber, false).mark = 'firebox'
      this.part(x + 1.79, y + 3.97, z, 3.2, 0.37, 2.7, red)
      this.part(x - 1.42, y + 2.09, z, 3.5, 0.79, 1.72, red, false).mark = 'boiler'
      this.part(x - 2.37, y + 2.88, z, 0.94, 1.17, 1.09, ink, false).mark = 'chimney'
      this.part(x - 2.37, y + 4.05, z, 1.19, 0.25, 1.45, gold)
      this.part(x - 0.66, y + 2.88, z, 0.73, 0.53, 0.89, gold)
    }
    this.part(x - 3.41, y + 1.44, z, 0.32, 0.5, 0.5, amber, false).mark = 'headlight'
    this.module = null
  }
  finish() {
    // Split masonry into real sub-bricks at build time. Keep recognizable
    // modules intact and the very last, golden finial in its own slot.
    const last = this.pieces.pop()
    const arr = this.pieces,
      target = SEASONS[this.id].count
    while (arr.length < target - 1) {
      let score = 0,
        slot = -1
      for (const [i, p] of arr.entries()) {
        if (p.mark) continue
        let value = Math.max(p.w, p.d, p.h * 1.1) * p.w * p.d * Math.max(0.27, p.h)
        // Rails and skinny cornices also need joints. Without a length
        // term, a single rail the width of the whole base could remain
        // a lever a hundred times longer than its thickness in a crash.
        if (!p.r && Math.max(p.w, p.d, p.h) > 8.9) value += 1e5
        if (value > score) {
          slot = i
          score = value
        }
      }
      const src = arr[slot],
        copy = { ...src }
      const [a, b] =
        src.h * 1.1 > Math.max(src.d, src.w) ? ['h', 'y'] : src.d > src.w ? ['d', 'z'] : ['w', 'x']
      const half = src[a] / 2
      src[a] = copy[a] = half
      if (a !== 'h') {
        src[b] -= half * 0.5
        copy[b] += half * 0.5
      } else copy.y += half
      arr.push(copy)
    }
    if (arr.length >= target) throw Error('Too many parts in ' + this.id + ': ' + arr.length)
    // Bottom-up order, with deterministic variation within each course.
    arr.forEach((v, i) => (v.seq = v.y + hash(387 * i) * 0.16))
    arr.sort((a, b) => a.seq - b.seq)
    return [...arr, last]
  }
}

function riga(k) {
  const b = k.part.bind(k),
    g = 1.23
  b(0, g, -1, 22.7, 0.45, 10, gray)
  for (const [j, c] of [0x62baa8, 0xf49c7a, 0x91c3d6].entries()) {
    const x = -7.55 + 5.73 * j,
      H = [8.15, 9.37, 7.19][j]
    b(x, g + 0.45, -2.84, 5.51, H, 6, c)
    for (let l = 0; l < 3; l++) {
      const y = g + 1 + l * 2.16
      b(x, y - 0.43, 0.237, 5.65, 0.23, 0.49, cream)
      for (const sign of [-1, 1])
        k.window(x + 1.25 * sign, y, 0.25, 1.25, 1.56, sign + j === 1 ? amber : night)
    }
    for (const sign of [-1, 1]) b(x + sign * 2.52, g + 0.45, 0.29, 0.41, H, 0.48, cream)
    const top = g + H + 0.45
    k.roof(x, top, -2.84, 5.88, 7, red, 4)
    for (let l = 0; l < 4; l++) {
      b(x, top - 0.12 + l * 0.52, 0.31, 5.6 - l * 1.14, 0.52, 0.62, c)
      for (const sign of [-1, 1])
        b(x + (2.67 - l * 0.57) * sign, top - 0.12 + l * 0.52, 0.43, 0.47, 0.56, 0.63, ivory)
    }
    b(x, top + 0.07, 0.68, 1.16, 1.12, 0.34, cream)
    b(x, top + 0.19, 0.87, 0.79, 0.78, 0.23, teal, false).mark = 'clock'
    b(x, top + 1.93, 0.36, 1.82, 0.38, 0.81, ivory)
    b(x - 1.52, top + 0.92, -3.62, 0.94, 1.76, 0.92, wine)
  }
  const spire = (x, y, z) => {
    b(x, y, z, 3.21, 6, 3.21, 0xc8754e)
    b(x, y + 6, z, 3.69, 0.55, 3.69, cream)
    b(x, y + 6.55, z, 2.61, 2.23, 2.61, teal)
    k.window(x, y + 6.85, z + 1.29, 1, 1.44)
    for (let t = 0; t < 6; t++) {
      const w = [3.49, 2.75, 2.15, 1.68, 1.35, 0.84][t]
      b(x, y + 8.78 + t * 1.24, z, w, 1.24, w, t % 2 ? teal : 0x317568, false).mark = 'spire'
    }
  }
  spire(8, g + 0.45, -4)
  for (let i = 0; i < 12; i++) b(-10.56 + 1.92 * i, g, 5.87, 1.02, 0.16, 3, oak, false)
  for (const dz of [-0.89, 0.89]) b(0, g + 0.16, 5.86 + dz, 22.5, 0.21, 0.23, slate, false)
  k.train(-0.41, g + 0.37, 5.86, true)
  k.tree(-8.34, g + 0.45, 2.03, 0xff80ad, 0.97)
  k.tree(8.35, g + 0.45, 1.71, 0xffadc9, 1.07)
  k.lamp(-4.83, g + 0.45, 2.78)
  k.lamp(5.04, g + 0.45, 2.79)
  b(8, g + 16.67, -4, 0.64, 1, 0.64, gold, false).mark = 'finial'
}
// The heavy outer leaves swing towards the torches. The two
// inner seals then withdraw into the walls, revealing the altar.
export function chamber(p, t) {
  const s = Math.sign(p.gate),
    u = Math.max(0, Math.min(1, t * 1.79 - (Math.abs(p.gate) === 1 ? 0 : 0.79)))
  const k = u * u * (3 - 2 * u)
  if (Math.abs(p.gate) === 2) return { x: 1 + s * (1.106 + 2.189 * k), z: 0.831, r: 0 }
  const a = k * 1.628
  return { x: 1 + s * (2.331 - 1.144 * cos(a)), z: 1.591 + 1.144 * sin(a), r: s * a }
}
function egypt(k) {
  const b = k.part.bind(k),
    g = 1.23
  const sand = 0xf6b754,
    light = 0xffdf8f
  for (let level = 0; level < 12; level++) {
    // Opening into a turquoise burial chamber at the front of the pyramid.
    const w = 14.1 - level * 1.12,
      z = -1.24,
      y = g + level * 0.77
    const gap = Math.max(0, Math.min(w - 1, 5.44 - Math.max(0, level - 4) * 1.36))
    const c = [sand, light, 0xf6c868][level % 3]
    if (gap > 0) {
      const edge = Math.min(-0.46, z + w * 0.16)
      b(1, y, (z - w * 0.5 + edge) * 0.5, w, 0.77, edge - z + w * 0.5, c)
      for (const s of [-1, 1]) b(1 + (s * (w + gap)) / 4, y, z + w * 0.33, (w - gap) / 2, 0.77, w * 0.34, c)
    } else b(1, y, z, w, 0.77, w, c)
  }
  b(1, g, -0.273, 5.32, 4.55, 0.37, teal, false).mark = 'scarab'
  b(1, g, 0.273, 1.66, 1.14, 0.694, ink, false).mark = 'altar'
  b(1, g + 1.14, 0.228, 1.04, 1.35, 0.728, glass, false).mark = 'gem'
  for (const s of [-1, 1]) {
    for (const gate of [s, 2 * s]) {
      const inner = gate !== s
      const { x, z, r } = chamber({ gate }, 1)
      const part = b(
        x,
        g + 0.017,
        z,
        inner ? 2.206 : 2.281,
        inner ? 3.29 : 3.765,
        inner ? 0.14 : 0.25,
        inner ? teal : sand,
        false,
        r,
      )
      part.gate = gate
      part.mark = inner ? 'seal' : 'portal'
    }
    b(1 + s * 2.15, g, 0.17, 0.58, 4.15, 0.84, gold, false).mark = 'pillar'
    b(1 + s * 1.68, g, 4.61, 0.62, 1.19, 0.62, bronze)
    b(1 + s * 1.68, g + 1.19, 4.61, 0.99, 0.42, 0.99, gold, false).mark = 'burner'
    b(1 + s * 1.68, g + 1.61, 4.61, 0.582, 1.05, 0.582, amber, false).mark = 'flame'
  }
  for (let i = 0; i < 3; i++) b(1, g + (0.55 - 0.18 * i), 5.43 + i * 0.95, 3.05 + i * 0.61, 0.18, 1, sand)
  for (const z of [-3.88, 2.15])
    for (const x of [-10.23, -7.41]) {
      b(x, g, z, 1.91, 0.73, 1.91, bronze)
      for (let i = 0; i < 7; i++)
        b(x, g + 0.73 + i * 0.69, z, 1.39, 0.69, 1.39, i === 1 || i === 5 ? teal : light, false).mark = 'reed'
      b(x, g + 5.56, z, 2.1, 0.6, 2.1, gold, false).mark = 'flute'
      b(x, g + 6.16, z, 2.33, 0.75, 2.33, night)
    }
  b(-8.8, g + 6.91, -0.862, 5.51, 0.85, 8.64, sand)
  b(-8.8, g + 7.76, -0.862, 5.81, 0.26, 8.94, gold)
  b(-8.8, g + 8.02, -0.862, 5.72, 0.39, 8.82, teal)
  b(-8.8, g + 8.41, -0.862, 6.05, 0.43, 9.12, light)
  b(-6.3, g, 6.2, 7.66, 0.31, 3.82, 0x2ecac7)
  for (let i = 0; i < 4; i++)
    b(-9.31 + i * 1.82, g + 0.31, 6.8 + sin(i) * 0.83, 1.39, 0.42, 1.39, mint, false).mark = 'lily'
  const x = 7.65,
    z = 5.56
  b(x, g, z, 5.26, 0.62, 4.68, teal)
  b(x, g + 0.62, z, 5.12, 0.37, 4.54, gold)
  k.module = 'bastet'
  b(x, g + 0.99, z - 0.67, 3, 2.58, 2.16, 0xe8a429, false).mark = 'catHaunch'
  b(x, g + 1, z + 0.13, 2.4, 3.31, 1.63, gold, false).mark = 'catBody'
  for (const s of [-1, 1]) {
    b(x + s * 0.88, g + 0.99, z + 1.26, 0.96, 0.68, 1.72, gold, false).mark = 'catFoot'
    b(x + s * 0.88, g + 1.67, z + 1.08, 0.88, 2.17, 1, gold, false).mark = 'catLeg'
  }
  b(x, g + 3.84, z + 0.34, 2.95, 0.49, 2.29, night, false).mark = 'catCollar'
  b(x, g + 4.33, z + 0.34, 3.26, 2.39, 2.68, gold, false).mark = 'catHead'
  b(x, g + 4.664, z + 1.58, 1.36, 0.98, 0.711, light, false).mark = 'catNose'
  for (const s of [-1, 1]) {
    b(x + s * 1.22, g + 6.72, z + 0.22, 1.235, 0.994, 0.914, gold, false).mark = 'catEar'
    b(x + s * 1.43, g + 7.714, z + 0.22, 0.751, 0.838, 0.651, gold, false).mark = 'catTip'
    b(x + s * 0.84, g + 5.515, z + 1.462, 0.846, 0.543, 0.251, ink, false).mark = 'catEye'
  }
  k.module = null
  for (const [px, pz] of [
    [9.45, -4.25],
    [9.83, 0.84],
  ]) {
    for (let i = 0; i < 6; i++) b(px - 0.11 * i, g + i * 0.91, pz, 1.02, 0.91, 1.07, oak, false).mark = 'date'
    for (let i = 0; i < 7; i++) {
      const a = (TAU * i) / 7
      b(
        px - 0.55 + 1.29 * sin(a),
        g + 5.46,
        pz + 1.29 * cos(a),
        1.01,
        0.44,
        2.77,
        i % 2 ? green : 0x61b84e,
        false,
        a,
      ).mark = 'frond'
    }
  }
  b(1, g + 9.24, -1.24, 2.06, 1.14, 2.06, gold, false).mark = 'capstone'
}

const { cos, sin, PI } = Math,
  TAU = 2 * PI
function japan(k) {
  const b = k.part.bind(k),
    g = 1.23
  b(-0.21, g, 4.85, 21.88, 0.44, 6.96, teal)
  b(-0.56, g + 0.44, 4.58, 20.36, 0.18, 6.08, 0x42c7c7)
  for (let i = 0; i < 8; i++) {
    const x = -9.45 + i * 2.72
    b(x, g + 0.62, 7.12 + cos(i) * 0.26, 1.37, 0.22, 1.2, i % 2 ? green : mint, false).mark = 'lilypad'
    b(x + 0.057, g + 0.84, 7.12 + cos(i) * 0.26, 0.717, 0.41, 0.747, i % 3 ? 0xf78a84 : ivory, false).mark =
      'lotus'
  }
  const x = -4.53,
    z = -3.84
  b(x, g, z, 12.27, 0.67, 8.77, gray)
  b(x, g + 0.67, z, 11.67, 0.66, 8.26, oak)
  b(x, g + 1.33, z, 11.46, 0.21, 8.36, red)
  b(x, g + 1.54, z - 0.28, 8.4, 4.82, 5.72, red)
  for (let n = 0; n < 3; n++) {
    const i = x + (n - 1) * 2.48
    k.window(i, g + 2.11, -1.43, 1.9, 3.21, amber, oak)
    b(i, g + 3.69, -1.16, 2.09, 0.16, 0.29, oak)
  }
  for (const sign of [-1, 1])
    for (let n = 0; n < 5; n++) {
      const px = x + (n - 2) * 2.62
      b(px, g + 1.54, z + sign * 3.13, 0.77, 4.13, 0.76, red)
      b(px, g + 5.67, z + sign * 3.13, 1.12, 0.62, 1.17, gold, false).mark = 'lintel'
    }
  for (let l = 0; l < 5; l++) {
    const w = 13.18 - l * 0.94,
      d = 9.14 - l * 1.76
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const px = x + s * w * 0.25,
          pz = z + t * d * 0.25
        b(px, g + 6.29 + 0.59 * l, pz, w * 0.5, 0.59, d * 0.5, l % 2 ? ink : night, false).mark = 'slate'
      }
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        b(
          x + s * (w * 0.5 - 0.53),
          g + 6.88 + 0.59 * l,
          z + t * (d * 0.5 - 0.54),
          1.62,
          0.44,
          1.31,
          slate,
          false,
        ).mark = 'roofTip'
      }
  }
  for (const s of [-1, 1]) {
    b(x + 2.35 * s, g + 9.24, z, 4.7, 0.47, 1.19, ink, false).mark = 'ridge'
    b(x + 4.951 * s, g + 4.145, -0.038, 0.712, 1.54, 0.719, red, false).mark = 'chochin'
  }
  for (const [x, z, r] of [
    [-6.264, 4.748, 0.545],
    [-8.26, 5.919, -2.61],
    [8.572, 5.922, -0.789],
  ]) {
    b(x, g + 0.583, z, 0.671, 0.421, 1.73, ivory, false, r).mark = 'koi'
  }
  b(4.786, g + 0.017, -0.163, 4.952, 0.217, 3.206, cream, false).mark = 'garden'
  b(5.217, g + 0.193, -0.127, 1.36, 1.92, 1.33, slate, false).mark = 'crag'
  b(3.887, g + 0.238, 0.119, 1.204, 1.103, 0.936, gray, false).mark = 'crag'
  b(6.207, g + 0.201, 0.483, 0.851, 0.914, 0.739, slate, false).mark = 'crag'
  for (const [a, d] of [
    [10, -4.35],
    [10.78, -3.19],
    [10.079, -2.579],
  ])
    b(a, g, d, 0.512, 4.93 + sin(d), 0.523, green, false).mark = 'bamboo'
  for (let i = 0; i < 4; i++) b(x, g + 0.62 + 0.23 * i, 2.33 - 0.56 * i, 4.65, 0.23, 1.36, gray)
  k.tree(6.65, g, -4.628, [red, 0xff7a19, 0xf74320], 1.61)
  k.tree(9.43, g, 0.27, [wine, red, 0xff8234], 0.77)
  k.module = 'bridge'
  for (let i = 0; i < 9; i++) {
    const x = -2.79 + i * 1.19,
      y = g + 1.08 + 1.47 * sin((i * PI) / 8)
    b(x, y, 4.27, 1.18, 0.49, 3.8, red, false).mark = 'board'
    for (const s of [-1, 1]) {
      b(x, y + 0.48, 4.27 + s * 1.76, 0.39, 1, 0.42, wine, false).mark = 'upright'
      b(x, y + 1.48, 4.27 + s * 1.76, 1.2, 0.41, 0.47, red, false).mark = 'rail'
    }
    if (i % 2 === 0) b(x, g + 0.62, 4.27, 0.84, y - g - 0.61, 2.74, oak)
  }
  k.module = null
  k.lamp(-9.19, g + 0.62, 4.11, 1.65)
  k.lamp(9.06, g + 0.62, 4.69, 1.35)
  b(x, g + 9.71, z, 1.09, 0.82, 0.96, gold, false).mark = 'treasure'
}

function lapland(k) {
  const b = k.part.bind(k),
    g = 1.23
  const x = -2.09,
    z = -2.81
  b(x, g, z, 11.95, 0.65, 8.61, slate)
  for (let i = 0; i < 7; i++) {
    const w = 11.39 + (i % 2) * 0.34
    b(x, g + 0.65 + i * 0.73, z, w, 0.73, 8 + (i % 2) * 0.23, i % 2 ? wine : red)
  }
  for (const s of [-1, 1]) {
    const px = x + s * 3.66
    k.window(px, g + 2.11, 1.45, 2.1, 2.26, amber, ivory)
    b(px, g + 3.22, 1.68, 2.28, 0.19, 0.27, cream)
  }
  b(x, g + 0.65, 1.48, 2.64, 4.27, 0.37, green, false).mark = 'arch'
  b(x, g + 3.15, 1.68, 1.57, 1.51, 0.29, amber, false).mark = 'hatch'
  b(x - 0.8, g + 2.42, 1.75, 0.31, 0.32, 0.33, gold)
  for (let j = 0; j < 7; j++) {
    const w = 13.66 - j * 1.91
    b(x, g + 5.76 + j * 0.61, z, w, 0.61, 9.66, ivory)
    for (const side of [-1, 1]) {
      const e = (w - 1.25) * 0.5
      b(x + side * e * 0.5, g + 5.76 + j * 0.61, z + 4.88, e, 0.61, 0.26, red, false).mark = 'eaves'
      b(x + side * (w * 0.5 - 0.51), g + 5.76 + j * 0.61, z + 4.86, 0.951, 0.655, 0.671, ivory, false).mark =
        'icicle'
    }
  }
  b(x - 3.72, g + 8, z - 1.81, 1.49, 3.57, 1.63, wine)
  b(x - 3.72, g + 11.57, z - 1.81, 1.94, 0.37, 1.85, ivory, false).mark = 'rim'
  for (let j = 0; j < 8; j++) {
    const a = (TAU * j) / 8
    b(x + 1.06 * sin(a), g + 6.96 + 1.07 * cos(a), 2.52, 0.83, 0.78, 0.68, green, false).mark = 'wreath'
  }
  k.fir(7.87, g, -4.29, 1.66)
  k.fir(-9.45, g, -1.16, 1.02)
  for (const [a, s, v, c] of [
    [-5.46, 2.414, 1.18, green],
    [-6.962, 2.729, 1.368, red],
    [1.482, 3.339, 0.814, red],
    [3.58, 2.924, 1.437, green],
    [2.796, 3.763, 0.671, amber],
  ]) {
    b(a, g, s, v, v, v, c, false).mark = 'present'
  }
  k.fir(4.97, g, -5.52, 0.92)
  for (let i = 0; i < 13; i++) b(-10.7 + 1.78 * i, g, 6.07, 0.92, 0.16, 3, oak, false)
  for (const v of [-1, 1]) b(0.1, g + 0.16, 6.07 + v * 0.9, 22.38, 0.22, 0.22, ink, false)
  k.train(-2.39, g + 0.38, 6.07, false)
  k.lamp(-8.31, g, 4.37)
  // Wind-up reindeer, split antlers.
  k.module = 'deer'
  const a = 7.5
  for (const s of [-1, 1])
    for (const t of [-1, 1]) b(a + 0.67 * s, g, 0.035 + 0.99 * t, 0.61, 1.59, 0.66, oak, false).mark = 'hoof'
  b(a, g + 1.59, 0, 2.19, 1.69, 3.72, bronze, false).mark = 'flank'
  b(a, g + 3.28, 1.09, 1.56, 0.86, 1.49, red, false).mark = 'scarf'
  b(a, g + 4.14, 1.22, 2.34, 1.68, 2, bronze, false).mark = 'doe'
  b(a, g + 4.167, 2.223, 1.441, 0.976, 0.936, cream, false).mark = 'muzzle'
  b(a, g + 4.467, 2.68, 0.754, 0.648, 0.543, red, false).mark = 'rouge'
  for (const s of [-1, 1]) {
    b(a + s * 0.65, g + 5.015, 2.061, 0.412, 0.493, 0.344, night, false).mark = 'pupil'
    b(a + s * 0.85, g + 5.581, 0.99, 0.592, 1.902, 0.58, gold, false).mark = 'stem'
    b(a + s * 1.36, g + 6.59, 0.99, 1.35, 0.41, 0.45, gold, false).mark = 'rack'
    b(a + s * 1.94, g + 6.98, 0.99, 0.37, 0.67, 0.45, gold, false).mark = 'tine'
  }
  k.module = null
  b(x, g + 8.07, 2.86, 1.52, 0.67, 0.43, gold, false).mark = 'bow'
}
export const sets = SEASONS.map(({ id }) => {
  const model = new Kit(id)
  ;[riga, egypt, japan, lapland][id](model)
  return model.finish()
})
