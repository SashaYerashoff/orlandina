import { sortingSide } from '../play/districts.js'
import { baltic } from './baltic.js'
import { fallen } from './momiji.js'
import { parcel, garland, stringStar } from './north.js'
import { relief } from './faience.js'
import { amphora, blossoms } from './nileBank.js'
import { plaque } from './placard.js'
import { randomSeed } from '../core/catalog.js'

const { PI, sin, cos } = Math
const gold = 0xffbb39,
  cream = 0xffebbc,
  wood = 0x78442e,
  iron = 0x253647
const scarlet = 0xcb3024,
  pine = 0x127769,
  indigo = 0x22447e
const band = [pine, indigo, scarlet, 0x007e73]
const rim = [0xffd860, 0xffbd37, 0xffc36c, 0xff3756]
const ends = [-1, 1]
const horizontal = [PI / 2, 0, 0]

// Tapered hull above the waterline. The decks move, their wake stays on the channel.
function deck(b, f, id) {
  const { w, d, kind } = f
  const side = band[id]
  const top =
    id === 1
      ? [0xd48b46, 0xd99047, 0xe29d4f]
      : id === 2
        ? [0xab5232, 0xb35e38, 0xc26c40]
        : id === 3
          ? [0xab5732, 0xbb6a3d, 0xbc6131]
          : [0xc58453, 0xd58b4b, 0xcb7945]
  b.bar(wood, 0, -0.23, 0, w, 0.27, d)
  const count = Math.ceil(d / 0.43)
  for (let n = 0; n < count; n++) {
    const z = ((n + 0.5) / count - 0.5) * d
    b.bar(top[(n + f.index) % 3], 0, -0.076, z, w - 0.19, 0.151, d / count - 0.012, 0, baltic('pine'))
    for (const s of ends) b.put('berry', iron, (w / 2 - 0.224) * s, 0.001, z, 0.043, 0.012, 0.043)
  }
  for (const s of ends) {
    b.bar(side, (w / 2 - 0.074) * s, -0.191, 0, 0.148, 0.401, d)
    b.bar(rim[id], (w / 2 - 0.146) * s, 0.009, 0, 0.063, 0.029, d)
    b.bar(side, 0, -0.218, (d / 2 - 0.098) * s, w, 0.42, 0.201)
    b.bar(gold, 0, -0.287, (d / 2 + 0.011) * s, w, 0.057, 0.032)
  }
  if (kind === 'boat' || kind === 'freight' || f.lane) return
  for (const s of ends)
    for (const e of ends) {
      const x = (w / 2 - 0.34) * s,
        z = (d / 2 - 0.298) * e
      b.bar(wood, x, -5, z, 0.367, 9.521, 0.39)
      b.post(side, [x, -2.16, z], [x - 1.228 * s, -0.371, z], 0.234, 'oak', true)
      for (const y of [-0.56, -1.91]) b.bar(iron, x, y, z, 0.408, 0.166, 0.429)
    }
}

export function chochin(b, x, y, z, scale = 1, tint = scarlet) {
  const a = b.at(x, y, z, 0, scale)
  a.put('berry', tint, 0, 0, 0, 0.518, 0.751, 0.518, 0, 'bulb')
  for (const s of ends) a.put('pole', iron, 0, s * 0.341, 0, 0.269, 0.09, 0.269)
  for (let j = -3; j <= 3; j++) {
    const d = 0.528 * Math.sqrt(1 - (j * 0.217) ** 2)
    a.put('pole', j ? 0x96281c : 0x6f221e, 0, j * 0.079, 0, d, j ? 0.014 : 0.046, d)
  }
  a.post(gold, [0, -0.34, 0], [0, -0.55, 0], 0.035)
  a.put('sprig', scarlet, 0, -0.571, 0, 0.092, 0.17, 0.092)
}

function hull(b, upper, f, id) {
  const { w, d } = f,
    tint = band[id]
  for (let j = 0; j < 5; j++) {
    const scale = 1 - j * j * 0.018
    b.bar(
      j === 0 ? cream : j === 1 ? tint : j === 2 ? gold : wood,
      0,
      -0.438 - 0.193 * j,
      0,
      w * scale,
      0.214,
      d * scale,
    )
  }
  for (const s of ends) {
    const t = b.at(0, 0, (d / 2) * s, s === 1 ? 0 : PI)
    t.bar(tint, 0, -0.418, 0.112, w - 0.12, 0.281, 0.274)
    for (const u of ends) {
      t.bar(gold, u * (w / 2 - 0.21), -0.229, 0, 0.122, 0.543, 0.272)
      t.put('pole', iron, u * (w / 2 - 0.21), 0.09, 0, 0.148, 0.177, 0.153)
      t.put('pole', gold, u * (w / 2 - 0.21), 0.202, 0, 0.229, 0.057, 0.23)
    }
    const a = upper.at(s * (w / 2 - 0.05), 0, 0, (s * PI) / 2)
    if (id === 0) {
      for (const h of [-0.24, 0.39])
        a.put('hoop', 0xff6435, h * d, -0.287, 0.193, 0.696, 0.695, 0.765, 0, 'glaze')
      // Short red port light keeps the winding key clear in silhouette.
      const lamp = s === -1 ? 0.236 : 1.203
      a.post(iron, [-0.39 * d, -0.08, 0.111], [-0.39 * d, lamp, 0.111], 0.078)
      a.put(
        'berry',
        s === -1 ? 0xff4229 : cream,
        -0.39 * d,
        lamp,
        0.111,
        0.269,
        s === -1 ? 0.191 : 0.373,
        0.271,
        0,
        'bulb',
      )
    }
    if (id === 1) {
      for (let j = -1; j <= 1; j++) {
        const x = d * (0.346 + j * 0.036)
        a.post(0xebaf39, [x, -0.561, 0], [x + 0.414, 0.334 - 0.07 * j, 0], 0.181)
        a.post(tint, [x + 0.414, 0.334 - 0.07 * j, 0], [x + 0.313, 0.61 - 0.07 * j, 0], 0.137)
      }
      a.bar(cream, -0.29 * d, 0.122, -0.103, 0.76, 0.244, 0.44)
      amphora(a, -0.307 * d, 0.236, -0.116, 0.481, 0.21)
    }
    if (id === 2) {
      a.post(iron, [-0.37 * d, -0.24, 0], [-0.37 * d, 1.69, 0], 0.067)
      a.bar(wood, -0.37 * d, 1.62, 0, 0.184, 0.128, 0.81)
      chochin(a, -0.37 * d, 1.128, 0.301, 1.16, s < 0 ? 0xff5940 : 0xffbe49)
      for (let j = 0; j < 6; j++)
        fallen(b, s * (0.33 * w - 0.07 * j), 0.031, 0.15 * d + 0.262 * sin(j * 4), 0.15, j * 1.715, j)
    }
  }
}

// Loads under a flight path sit on extending hoists. The higher
// suspended crates stay near the beginning of each crossing.
function hoist(b, f, id) {
  const { w, d } = f
  const body = id === 0 ? pine : scarlet
  b.box(body, 0, -0.637, 0, w - 0.239, 0.64, d - 0.341, 0, 'glaze')
  for (const s of ends) {
    const deck = b.at(0, 0, s * (d / 2 - 0.138), s === 1 ? 0 : PI)
    deck.bar(gold, 0, -0.671, 0, w - 0.25, 0.479, 0.106, 0, 'foil')
    for (let n = -3; n <= 3; n++)
      deck.bar(iron, n * 0.422, -0.671, 0.053, 0.169, 0.487, 0.052, [0, 0, -0.415], 'paint')
    for (let k = 0; k < 4; k++) {
      const y = -0.964 - 2.418 * k
      for (const h of ends) {
        const x = (w / 2 - 0.46) * h
        const z = h * 0.103 - 0.194
        deck.post(h > 0 ? body : iron, [x, y, z], [-x, y - 2.418, z], 0.234, 'paint', true)
        deck.put('coin', iron, x, y, 0.048, 0.383, 0.172, 0.383, [PI / 2, 0, 0])
        deck.put('coin', gold, x, y, 0.137, 0.224, 0.042, 0.224, [PI / 2, 0, 0], 'foil')
      }
      deck.put('coin', gold, 0, y - 1.209, 0.033, 0.398, 0.147, 0.398, [PI / 2, 0, 0], 'foil')
    }
  }
  b.put('pole', iron, 0, -7.11, 0, 1.457, 12.41, 1.457, 0, 'bronze')
}

function winch(b, upper, f, id) {
  const { w, d } = f
  const frame = id === 0 ? 0x087670 : 0xb8122c
  const cross = id === 0 ? 0xffb52f : 0x16b18b
  // Keep the entire flight and the tracking camera clear of the gantry.
  const up = id === 3 ? 1.273 : 2.467
  b.box(frame, 0, -0.552, 0, w - 0.087, 0.683, d - 0.043, 0, 'glaze')
  for (const s of ends) {
    b.bar(cross, 0, -0.55, (d / 2 - 0.006) * s, 0.382, 0.668, 0.058)
    for (const e of ends) {
      const x = (w / 2 - 0.127) * s,
        z = (d / 2 - 0.148) * e
      b.bar(gold, x, -0.469, z, 0.23, 0.961, 0.26)
      upper.post(iron, [x, 0.04, z], [x, 6.17 + up, z], 0.04)
      upper.put('pole', gold, x, 0.123, z, 0.146, 0.297, 0.146, 0, 'foil')
      upper.put('pole', frame, x, 5.92 + up, z, 0.27, 0.374, 0.27)
    }
    upper.bar(frame, 0, 6.217 + up, s * (d / 2 - 0.15), w + 0.18, 0.22, 0.337)
  }
  b.bar(cross, 0, 0.015, 0, 0.37, 0.036, d)
  b.bar(cross, 0, 0.019, 0, w, 0.042, 0.376)
  upper.bar(iron, 0, 6.326 + up, 0, 0.427, 0.213, d - 0.283)
  upper.put('hoop', gold, 0, 6.448 + up, 0, 0.569, 0.707, 0.63)
  upper.post(iron, [0, 6.64 + up, 0], [0, 13, 0], 0.086)
}

// Canopy runs parallel to the route. The inside half stays clear for jumps.
function kiosk(parent, w, d, s, id, rng) {
  const shop = parent.at(s * (w / 2 + 0.102), 0, -d * 0.044, (-s * PI) / 2)
  const japan = id === 2
  const shade = japan ? 0xc52c26 : s < 0 ? 0x139689 : 0xe44532
  const base = japan ? 0x652639 : 0x26485a
  const wide = d * 0.874
  shop.bar(base, 0, -0.183, -0.59, wide, 0.374, 1.321)
  for (const sign of ends) {
    shop.bar(wood, sign * (wide / 2 - 0.078), 1.348, -0.603, 0.15, 2.77, 0.144)
    shop.post(
      wood,
      [sign * (wide / 2 - 0.078), 1.59, -0.613],
      [sign * (wide / 2 - 0.078), 2.238, 0.44],
      0.121,
    )
  }
  shop.bar(base, 0, 0.47, -0.37, wide - 0.087, 0.97, 0.72)
  shop.bar(cream, 0, 0.897, -0.302, wide + 0.036, 0.096, 0.856)
  shop.bar(gold, 0, 0.68, 0.007, wide - 0.136, 0.041, 0.039)
  shop.bar(base, 0, 2.55, -0.603, wide + 0.24, 0.281, 0.26)
  const stripes = Math.ceil(wide / 0.413) * 2 - 1
  const strip = (wide + 0.21) / stripes
  for (let i = 0; i < stripes; i++) {
    const x = (i - (stripes - 1) / 2) * strip
    const dye = japan ? (i % 3 === 0 ? 0x304364 : 0x263552) : i % 2 ? cream : shade
    shop.bar(dye, x, 2.48, -0.258, strip + 0.017, 0.136, 1.997, [0.292, 0, 0], 'velvet')
    shop.put('berry', japan ? 0xff512d : dye, x, 2.123, 0.665, strip * 1.29, 0.311, 0.148)
  }
  if (japan) {
    for (let i = 0; i < 5; i++) {
      const x = ((i - 2) * wide) / 5.33
      chochin(shop, x, 1.774, 0.13, 1.02, i % 2 ? 0xff5947 : 0xffbf55)
      shop.put('pot', i % 2 ? indigo : cream, x, 1.028, -0.268, 0.461, 0.165, 0.46, 0, 'glaze')
      for (let j = 0; j < 4; j++)
        shop.put(
          'berry',
          j === 3 ? 0xffa157 : 0xffe6d3,
          x + sin(7 * j) * 0.109,
          1.12 + (j === 3 ? 0.101 : 0),
          -0.27 + cos(7 * j) * 0.109,
          0.192,
          0.142,
          0.191,
        )
    }
  } else {
    for (let j = 0; j < 5; j++) {
      const x = ((j - 2) * wide) / 5.12
      const crate = shop.at(x, 0.961, -0.211)
      crate.box(0xd79c5b, 0, 0.083, -0.093, wide / 5.52, 0.213, 0.654)
      for (let k = 0; k < 8; k++) {
        const colour = [0xe74332, 0xfb9724, 0xaec636, 0x772863, 0xffd24f][j]
        const u = ((k % 3) - 1) * 0.233,
          v = Math.floor(k / 3) * 0.153 - 0.224
        crate.put('berry', colour, u, 0.213 + 0.036 * rng(), v, 0.246, 0.235, 0.252)
        crate.put('leaf', 0x489447, u, 0.345, v, 0.115, 0.189, 0.13, [0.424, k * 3.1, 0.39])
      }
    }
    shop.bar(base, 0, 2.936, -0.342, wide * 0.84, 0.617, 0.116)
    plaque(shop, s === 1 ? 'RĪGAS TIRGUS' : 'ĀBOLI', 0, 2.939, -0.278, wide * 0.81, 0.559, 0, 'green')
  }
}

function pier(upper, f) {
  const { w, d, leg } = f
  for (const s of ends) {
    for (const z of [-1, 1]) {
      const x = s * (w / 2 - 0.13)
      upper.put('pole', wood, x, 0.18, z * (d / 2 - 0.327), 0.309, 0.596, 0.307)
      upper.put('pole', cream, x, 0.378, z * (d / 2 - 0.327), 0.313, 0.07, 0.313)
    }
    if ((f.tags.includes('save') && s === -1) || s === f.fork?.dir) continue
    const lamp = upper.at(s * (w / 2 - 0.048), 0, -d * 0.287)
    lamp.put('pole', iron, 0, 1.211, 0, 0.12, 2.434, 0.12)
    lamp.put('pot', iron, 0, 0.166, 0, 0.391, 0.356, 0.396, [PI, 0, 0])
    lamp.put('pot', cream, 0, 2.723, 0, 0.511, 0.691, 0.513, 0, 'text')
    lamp.put('sprig', pine, 0, 3.187, 0, 0.783, 0.411, 0.78, 0, 'bronze')
    lamp.ball(gold, 0, 3.407, 0, 0.127)
    if (leg !== 8) {
      upper.put('hoop', 0xff5934, s * (w / 2 + 0.08), 0.079, 0.56, 0.81, 0.81, 0.81, [0, PI / 2, 0])
      upper.bar(cream, s * (w / 2 + 0.091), 0.391, 0.55, 0.09, 0.171, 0.132)
    }
  }
}

function taiko(b, f) {
  const { w, d } = f
  b.put('coin', 0x8e1d23, 0, -1.34, 0, w - 0.048, 2.39, d - 0.048, 0, baltic('lacquer'))
  for (const y of [-0.241, -2.496]) b.put('coin', 0x3f1b18, 0, y, 0, w + 0.09, 0.236, d + 0.09)
  b.put('coin', 0xffda9b, 0, -0.08, 0, w, 0.16, d, 0, 'velvet')
  for (const r of [0.829, 0.893]) b.put('ring', 0xa13d28, 0, 0.009, 0, w * r, d * r, 0.142, horizontal)
  for (let k = 0; k < 30; k++) {
    const a = (2 * PI * k) / 30,
      t = b.at(0, 0, 0, a)
    t.put('berry', gold, 0, -0.229, w / 2 + 0.031, 0.133, 0.119, 0.146)
    t.post(cream, [0, -0.358, w / 2], [(sin(0.20944) * w) / 2, -2.436, (cos(0.20944) * w) / 2], 0.062)
    t.post(cream, [0, -0.358, w / 2], [(-sin(0.20944) * w) / 2, -2.436, (cos(0.20944) * w) / 2], 0.062)
  }
  for (const s of ends) {
    b.post(wood, [s * 1.62, -7.77, 0], [-s * 1.26, -2.39, 0], 0.352, 'oak', true)
    for (const j of ends) b.bar(wood, s * 1.37, -5.205, j * 1.32, 0.293, 5.32, 0.297)
  }
  // Tomoe emblem cut into the leather.
  for (let k = 0; k < 3; k++) {
    const q = b.at(0, 0.015, 0, (k * 2 * PI) / 3)
    q.put('coin', scarlet, 0, 0, 0.692, 0.761, 0.012, 0.761)
    for (let n = 0; n < 12; n++) {
      const r = 1 - n / 11.9,
        a = n * 0.081
      q.put(
        'coin',
        scarlet,
        sin(a) * (0.692 + 0.421 * a),
        0.00042 * n,
        cos(a) * (0.692 + 0.421 * a),
        r * 0.744,
        0.012,
        r * 0.731,
      )
    }
  }
}

function packing(upper, f) {
  const { w, d } = f
  const s = sortingSide(f)
  const a = upper.at(s * (w / 2 + 0.419), 0, 0, (-s * PI) / 2)
  a.bar(0x812532, 0, -0.29, 0, d * 0.831, 0.611, 1.273)
  const slot = a.at(0, 0, -0.037)
  slot.box(0x08605d, 0, -0.011, 0, 1.21, 0.069, 1.12, 0, 'glaze')
  slot.put('coin', gold, 0, 0.021, 0, 0.959, 0.012, 0.959, 0, 'foil')
  slot.put('coin', 0x119189, 0, 0.028, 0, 0.837, 0.009, 0.837, 0, 'glaze')
  for (let j = -2; j <= 2; j++) {
    if (!j) continue
    const q = 0.73 + 0.138 * cos(j * 1.13 + f.index)
    parcel(a, j * d * 0.158, 0, 0.058, q, j % 2 ? pine : scarlet, gold, j * 0.17)
    if (Math.abs(j) === 1) parcel(a, j * d * 0.158, 0.733 * q, 0.051, q * 0.797, indigo, cream, j * 0.29)
  }
  for (const e of ends) a.bar(wood, d * 0.39 * e, 1.54, -0.54, 0.18, 3.11, 0.18)
  garland(a, [-d * 0.392, 2.92, -0.54], [d * 0.392, 2.92, -0.54], 0.604, 12)
  stringStar(a, 0, 2.446, -0.41, 0.627)
}

const localDecks = new Set(['market', 'boat', 'pier', 'freight', 'landing', 'yatai', 'drum', 'sorting'])
export function crossing(b, f, upper, id, render, quality) {
  if (!localDecks.has(f.kind)) return render(b, f, quality, upper)
  if (f.kind === 'drum') return taiko(b, f)
  deck(b, f, id)
  const rng = randomSeed(f.index * 41 + id)
  const stand = f.fork ? -f.fork.dir : f.leg === 1 || f.leg === 15 ? -1 : 1
  switch (f.kind) {
    case 'boat':
      return hull(b, upper, f, id)
    case 'market':
    case 'yatai':
      kiosk(upper, f.w, f.d, stand, id, rng)
      if (!f.tags.includes('save') && f.leg !== 1 && f.leg !== 8 && f.leg !== 15)
        kiosk(upper, f.w, f.d, -stand, id, rng)
      break
    case 'pier':
      return pier(upper, f)
    case 'freight':
      return (f.leg - 1) % 7 >= 3 ? hoist(b, f, id) : winch(b, upper, f, id)
    case 'landing': {
      relief(b, 2, 0, -0.218, f.d * 0.5 + 0.022, f.w, 0.34, 0, 4)
      for (const s of ends) {
        const edge = s * (f.w / 2 - 0.058)
        const z = s > 0 ? -f.d * 0.36 : f.d * 0.22
        if ((s < 0 && (f.tags.includes('save') || f.leg === 8)) || s === f.fork?.dir) continue
        amphora(upper, edge, 0, z, 1.018, rng(), s < 0 ? pine : indigo)
        blossoms(upper, edge, 0.024, z + 0.607, 0.852, 294 + f.index)
      }
      break
    }
    case 'sorting':
      return packing(upper, f)
  }
}
