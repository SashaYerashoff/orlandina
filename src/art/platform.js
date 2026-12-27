import { asset, Craft } from './craft.js'
import { sweep, vec } from './shape.js'
import { plaque } from './placard.js'
import { lantern } from './embers.js'
import { timetable } from './timetable.js'
import { baltic } from './baltic.js'
import { planks, foliage } from './pinewood.js'
import {
  gold,
  spruce,
  needle,
  cream,
  steel,
  log,
  berry,
  snow,
  garland,
  blanket,
  stringStar,
  parcel,
} from './north.js'
import { powder } from './frost.js'

const { PI, min, max, sin, cos } = Math
const black = 0x241e29,
  brass = 0xbf732a,
  wood = 0x823c2f
function footbridge(b, f) {
  const { w, d } = f
  const l = min(-3.147, f.x - w * 0.5 - 0.056) - f.x
  const r = max(3.147, f.x + w * 0.5 + 0.056) - f.x
  const width = r - l + 0.371,
    x = 0.5 * (l + r)
  planks(b, f)
  b.bar(steel, x, -0.217, 0, width, 0.181, d)
  for (const dir of [-1, 1]) {
    const z = dir * (d / 2 - 0.157)
    b.bar(black, x, -0.279, z, width + 0.039, 0.118, 0.433, 0, 'bronze')
    b.bar(berry, x, -0.203, z + 0.204 * dir, width + 0.074, 0.271, 0.213, 0, 'glaze')
    b.bar(gold, x, -0.159, z + 0.303 * dir, width + 0.138, 0.059, 0.059, 0, 'foil')
    for (const s of [-1, 1]) {
      const u = s > 0 ? r : l
      // Keep both supports outside of the swept locomotive envelope.
      b.post(log, [u, -8, z], [u, -0.069, z], 0.41, 'oak', true)
      b.post(wood, [u, -2.576, z], [u, -0.44, z - dir * 1.98], 0.277, 'oak', true)
      b.post(wood, [u, -5.514, z], [u, -2.537, -z], 0.196, 'oak', true)
      for (const y of [-0.582, -2.642, -5.369]) {
        b.box(needle, u, y, z, 0.481, 0.327, 0.489, 0, 'bronze')
        b.put('berry', brass, u + 0.232 * s, y, z, 0.128, 0.116, 0.127, 0, 'foil')
      }
      b.bar(black, u, -0.647, 0, 0.291, 0.716, d - 0.173)
      const end = b.at(s * (w * 0.5 - 0.474), 0, z)
      for (let i = 0; i < 3; i++)
        end.bar(0xffbf57, -s * i * 0.266, 0.004, 0, 0.161, 0.008, 0.204, [0, 0.33 * s, 0], 'glaze')
    }
  }
  for (const s of [-1, 1]) {
    const u = s * (w / 2 + 0.033)
    const v = s > 0 ? r : l
    const width = max(0.353, Math.abs(v - u) + 0.375)
    b.bar(needle, 0.5 * (u + v), -0.111, 0, width, 0.211, d - 0.093)
    blanket(b, 0.5 * (u + v), 0.017, 0, width - 0.026, 0.171, d * 0.983, 0.008, snow, 0.347)
  }
}
function light(b, x, y, z) {
  const a = b.at(x, y, z)
  a.put('pot', needle, 0, 0.019, 0, 0.321, 0.189, 0.321, 0, 'bronze')
  a.put('pot', gold, 0, 0.153, 0, 0.429, 0.106, 0.424, 0, 'foil')
  a.put('pot', 0xffdc83, 0, 0.453, 0, 0.433, 0.571, 0.436, 0, 'text', false)
  for (let j = 0; j < 6; j++) {
    const t = (j * PI) / 3
    a.post(
      steel,
      [0.183 * cos(t), 0.203, 0.183 * sin(t)],
      [0.227 * cos(t), 0.748, 0.227 * sin(t)],
      0.031,
      'bronze',
    )
  }
  a.put('pole', needle, 0, 0.729, 0, 0.603, 0.077, 0.599, 0, 'bronze')
  a.put('sprig', needle, 0, 0.852, 0, 0.674, 0.266, 0.661)
  a.put('sprig', snow, 0, 0.904, 0, 0.647, 0.257, 0.638, 0, 'snow')
  a.put('berry', gold, 0, 1.049, 0, 0.14, 0.164, 0.14, 0, 'foil')
}
function fence(a, f, s) {
  const { w, d } = f
  const x = s * (w / 2 + 0.092)
  const len = d - 0.521
  const paint = s > 0 ? needle : spruce
  const pine = baltic('pine')
  for (const y of [0.177, 0.911]) a.bar(paint, x, y, 0, 0.192, 0.183, d, 0, 'glaze')
  for (let j = 0; j <= 4; j++) {
    const z = ((j - 2) * len) / 4
    a.bar(paint, x, 0.557, z, 0.242, 1.163, 0.243, 0, 'glaze')
    a.bar(gold, x, 1.041, z, 0.253, 0.061, 0.257, 0, 'foil')
    if (j !== 0 && j !== 2) {
      a.put('berry', gold, x, 1.232, z, 0.193, 0.196, 0.192, 0, 'foil')
    }
    if (j === 4) {
      light(a, x, 1.113, z)
      lantern(a.node, vec(x - s * 0.177, 1.506, z), {
        tint: 0xff9d41,
        power: 3.638,
        range: 4.091,
        flicker: 0.171,
      })
    }
    if (j > 0) {
      const mid = z - len / 8
      for (let n = -2; n <= 2; n++) {
        const u = mid + (n * len) / 24
        a.bar(n % 2 ? 0x155451 : paint, x, 0.56, u, 0.166, 0.727, 0.214, 0, 'glaze')
        a.put('berry', brass, x - s * 0.081, 0.314, u, 0.056, 0.049, 0.051, 0, 'foil')
      }
      if (!(s < 0 && j <= 2)) foliage(a, x - s * 0.134, 0.627, mid, 0.527, (-s * PI) / 2)
      a.bar(wood, x, 1.016, mid, len / 4 + 0.026, 0.09, 0.283, PI / 2, pine)
      a.box(snow, x, 1.083, mid, 0.342, 0.109, len / 4 + 0.061, 0, powder(), 'cushion')
    }
  }
  const z = -len / 2 + 0.079
  a.bar(paint, x, 2.038, z, 0.329, 4.413, 0.328, 0, 'glaze')
  for (const h of [0.134, 1.297, 3.126, 3.841]) {
    a.bar(brass, x, h, z, 0.391, 0.189, 0.391, 0, 'bronze')
    a.bar(gold, x, h + 0.078, z, 0.418, 0.051, 0.418, 0, 'foil')
  }
  a.post(paint, [x, 3.143, z], [x - s * 1.133, 4.257, z], 0.197, 'glaze', true)
  const curve = asset('station arch ' + s, () =>
    sweep(
      [
        [0, 0, 0],
        [-s * 0.107, 0.583, 0],
        [-s * 0.378, 0.948, 0],
        [-s * 0.671, 1.167, 0],
        [-s * 1.338, 1.289, 0],
      ],
      0.069,
      16,
      6,
    ),
  )
  a.put(curve, gold, x, 2.84, z + 0.191, 1, 1, 1, 0, 'foil')
  a.bar(needle, x, 3.901, z + 0.937, 0.23, 0.297, 2.176, 0, 'glaze')
  a.bar(brass, x, 3.797, z + 1, 0.276, 0.084, 2.192, 0, 'foil')
  a.post(needle, [x, 2.924, z + 0.169], [x, 3.863, z + 0.966], 0.138, 'glaze', true)
  light(a, x, 4.226, z)
}
function destination(upper, f) {
  const { w, d } = f
  const z = -d / 2 + 0.308
  const gate = new Craft(upper.node, 0, 0, z)
  const a = gate.at(0, 0, -z)
  const name = f.index === 12 ? 'NAPAPIIRI' : 'KORVATUNTURI'
  const width = f.index === 12 ? 3.113 : 3.888
  gate.node.userData.eaves = 'gate'
  upper.bar(needle, 0, 4.263, z, w + 0.97, 0.313, 0.511, 0, 'glaze')
  upper.bar(gold, 0, 4.144, z, w + 1.031, 0.066, 0.544, 0, 'foil')
  upper.box(snow, 0, 4.451, z, w + 1.093, 0.165, 0.671, 0, powder(), 'cushion')
  for (const s of [-1, 1]) {
    const x = s * (w * 0.5 + 0.013)
    upper.put('berry', gold, x, 4.216, z + 0.257, 0.211, 0.204, 0.172, 0, 'foil')
    a.post(
      brass,
      [s * width * 0.368, 4.196, z + 0.144],
      [s * width * 0.368, 3.881, z + 0.144],
      0.062,
      'bronze',
    )
    garland(a, [s * (width * 0.5 - 0.579), 4.101, z], [x, 4.069, z], 0.529, 9)
    upper.bar(wood, x, 3.962, z + 0.937, 0.37, 0.056, 2.131)
    upper.box(snow, x, 4.061, z + 1.126, 0.434, 0.156, 2.324, 0, powder(), 'cushion')
  }
  const sign = a.at(0, 3.637, z + 0.147)
  sign.box(steel, 0, 0, 0, width + 0.197, 0.831, 0.177, 0, 'bronze')
  sign.box(gold, 0, 0, 0.096, width + 0.136, 0.727, 0.097, 0, 'foil')
  plaque(sign, name, 0, 0, 0.151, width, 0.667, 0, 'green')
  for (const s of [-1, 1]) {
    sign.put('berry', brass, s * (width * 0.5 + 0.108), 0, 0, 0.193, 0.234, 0.246, 0, 'foil')
    sign.put('berry', cream, s * (width * 0.5 + 0.089), 0, 0.124, 0.084, 0.082, 0.084, 0, 'foil')
  }
  const clock = timetable(upper.node, w * 0.5 + 0.116, z + 1.658)
  upper.bar(brass, w * 0.5 + 0.116, 3.893, z + 1.654, 0.111, 0.227, 0.098, 0, 'foil')
  gate.bake()
  return clock
}
export function station(b, f, upper) {
  footbridge(b, f)
  for (const s of [-1, 1]) fence(upper, f, s)
  const z = -f.d * 0.238
  // The north platform projects over the locomotive. Luggage left in
  // the enclosed bay keeps the extra width outside the walkable deck.
  if (f.index === 14) {
    const x = -f.w * 0.5 - 0.853
    parcel(b, x, 0.109, z - 1.11, 1.113, spruce, cream, 0.141)
    parcel(b, x, 0.061, z + 1.461, 1.357, berry, gold, -0.226)
    parcel(b, x, 1.21, z + 1.463, 0.72, spruce, gold, 0.254)
    parcel(b, x, 0.086, z + 2.613, 0.943, 0x854873, gold, 0.228)
  }
  return destination(upper, f)
}
