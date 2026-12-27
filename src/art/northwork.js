import { asset, turned } from './craft.js'
import { vec, sweep } from './shape.js'
import { baltic } from './baltic.js'
import { plaque } from './placard.js'
import { planks, foliage } from './pinewood.js'
import { lantern } from './embers.js'
import { paper, starGlass, rug, gift } from './joulu.js'
import { gold, berry, log, needle, cream, snow, garland, stringStar, christmasTree } from './north.js'
import { powder } from './frost.js'

const { PI, sin, cos } = Math
const black = 0x291e34,
  brass = 0xb06a36,
  honey = 0xdb8340
const walnut = 0x70311d,
  elm = 0x914127,
  ox = 0x8e2228

export function rose(b, x, y, z, w = 4.2, square = false) {
  const a = b.at(x, y, z, 0, w / 4.2)
  const h = square ? 4.141 : 4.744
  const pane = paper(starGlass)
  a.bar(black, 0, 0, 0, 4.412, h + 0.376, 0.274)
  a.bar(brass, 0, 0, 0.136, 4.247, h + 0.219, 0.221, 0, 'foil')
  a.bar(needle, 0, 0, 0.247, 4.124, h + 0.114, 0.143, 0, 'glaze')
  a.put('paper', 0xffffff, 0, 0, 0.327, 3.988, h, 1, 0, pane, false)
  for (const s of [-1, 1]) {
    a.bar(honey, s * 2.08, 0, 0.359, 0.116, h + 0.288, 0.141, 0, 'glaze')
    a.bar(gold, s * 2.014, 0, 0.401, 0.044, h + 0.14, 0.077, 0, 'foil')
    a.bar(honey, 0, s * (h / 2 + 0.116), 0.366, 4.417, 0.197, 0.191)
    a.bar(gold, 0, s * (h / 2 + 0.018), 0.392, 4.181, 0.053, 0.106, 0, 'foil')
  }
  a.bar(needle, 0, -h / 2 - 0.117, 0.436, 4.792, 0.221, 0.622, 0, 'glaze')
  a.bar(gold, 0, -h / 2 - 0.132, 0.728, 4.861, 0.054, 0.072, 0, 'foil')
  // Gilded scrolls curl around the shoulders of the glass.
  for (const s of [-1, 1]) {
    const curl = asset('bay flourish ' + s, () =>
      sweep(
        [
          [s * 1.847, 0, 0],
          [s * 1.613, 0.134, 0],
          [s * 0.947, 0.26, 0],
          [s * 0.731, 0.431, 0],
          [s * 0.987, 0.609, 0],
          [s * 1.227, 0.524, 0],
          [s * 1.17, 0.392, 0],
        ],
        0.046,
        18,
        6,
      ),
    )
    a.put(curl, gold, 0, h / 2 + 0.196, 0.334, 1, 1, 1, 0, 'foil')
    a.put('berry', brass, s * 1.171, h / 2 + 0.588, 0.335, 0.16, 0.152, 0.147, 0, 'foil')
    a.put('berry', brass, s * 2.11, h / 2 + 0.114, 0.452, 0.183, 0.182, 0.087, 0, 'foil')
  }
  stringStar(a, 0, h / 2 + 0.473, 0.277, 0.468)
}

export function winchColumn(b, x, h = 8.5) {
  const a = b.at(x, 0, 0)
  const pine = baltic('pine')
  a.bar(walnut, 0, h / 2 - 2, 0, h + 4, 0.641, 0.731, [0, 0, PI / 2], pine)
  a.bar(elm, 0, h / 2 - 1, 0.251, h + 2, 0.517, 0.414, [0, 0, PI / 2], pine)
  for (const y of [-0.886, 2.218, h - 1.947, h - 0.341]) {
    a.bar(needle, 0, y, 0.048, 0.826, 0.271, 1.043, 0, 'glaze')
    a.bar(gold, 0, y - 0.084, 0.051, 0.867, 0.056, 1.083, 0, 'foil')
    for (const s of [-1, 1])
      a.put('berry', brass, s * 0.224, y + 0.011, 0.572, 0.087, 0.089, 0.082, 0, 'foil')
  }
  for (const s of [-1, 1]) {
    a.post(honey, [s * 0.101, h - 1.68, 0.041], [s * 1.811, h + 0.046, 0.041], 0.317, 'oak', true)
    a.bar(brass, s * 0.196, h / 2 - 0.957, 0.469, 0.056, h + 1.861, 0.074, 0, 'foil')
  }
}

export function shade(b, x, y, z, size = 1) {
  const a = b.at(x, y, z, 0, size)
  const outer = asset('copper bell', () =>
    turned(
      [
        [0.411, -0.156],
        [0.491, -0.18],
        [0.501, -0.137],
        [0.458, -0.096],
        [0.357, -0.066],
        [0.249, 0.121],
        [0.134, 0.179],
        [0.089, 0.227],
        [0, 0.227],
      ],
      18,
    ),
  )
  a.put(outer, needle, 0, 0, 0, 1, 1, 1, 0, 'glaze')
  a.put('hoop', gold, 0, -0.157, 0, 1.023, 1.023, 0.686, [PI / 2, 0, 0], 'foil')
  a.put('pole', brass, 0, 0.186, 0, 0.214, 0.187, 0.212, 0, 'foil')
  a.put('ball', 0xffd17a, 0, -0.218, 0, 0.657, 0.511, 0.659, 0, 'text', false)
  a.put('berry', 0xfff6cf, 0, -0.384, 0, 0.383, 0.226, 0.389, 0, 'text', false)
  a.put('pot', gold, 0, -0.461, 0, 0.221, 0.111, 0.216, 0, 'foil')
}

export function signboard(b) {
  // Beams around the open entrance. Each wing is one moveable bay.
  for (const s of [-1, 1]) {
    const wing = b.at(s * 8.599, 0, 0)
    wing.bar(walnut, 0, 1.978, 0, 5.123, 13.417, 0.816)
    for (let j = 0; j < 20; j++)
      wing.bar(j % 2 ? ox : 0x9d2820, 0, j * 0.593 - 3.41, 0.331, 5.306, 0.589, 0.441)
    winchColumn(wing, -s * 2.596, 8.376)
    winchColumn(wing, s * 2.417, 8.376)
    rose(wing, 0, 4.087, 0.604, 3.273)
    wing.bar(needle, 0, 1.637, 0.471, 5.416, 0.339, 1.284)
    wing.box(snow, 0, 1.901, 0.491, 5.767, 0.361, 1.422, 0, powder(), 'cushion')
    for (const t of [-1, 1]) {
      const x = t * 1.427
      wing.bar(log, x, 0.046, 0.576, 0.271, 3.182, 0.271)
      wing.bar(needle, x, 1.237, 0.651, 0.406, 0.619, 0.438)
    }
    const a = wing.at(-s * 2.596, 0, 1.174)
    a.bar(black, 0, 5.164, 0, 0.527, 0.114, 1.462, 0, 'bronze')
    a.put('pole', brass, 0, 4.934, 0.512, 0.076, 0.516, 0.076, 0, 'foil')
    shade(a, 0, 4.483, 0.512, 1.217)
    foliage(a, 0, 2.288, -0.514, 1.46)
    b.post(needle, [s * 5.844, 5.424, 0.003], [s * 3.667, 7.677, 0.003], 0.55, 'glaze', true)
    b.post(brass, [s * 5.844, 5.424, 0.302], [s * 3.667, 7.677, 0.302], 0.104, 'foil', true)
  }
  b.bar(needle, 0, 8.111, 0, 22.184, 1.388, 0.941, 0, 'glaze')
  b.bar(wood, 0, 7.436, 0, 22.477, 0.229, 1.137)
  b.bar(gold, 0, 7.277, 0.112, 22.797, 0.101, 1.191, 0, 'foil')
  b.bar(berry, 0, 8.716, 0, 22.271, 0.31, 1.446, 0, 'glaze')
  b.box(snow, 0, 8.943, 0, 22.651, 0.253, 1.46, 0, powder(), 'cushion')
  b.box(black, 0, 7.416, 0.811, 7.159, 1.684, 0.293, 0, 'glaze')
  b.box(gold, 0, 7.416, 0.953, 7.017, 1.526, 0.184, 0, 'foil')
  plaque(b, 'JOULUPAJA', 0, 7.419, 1.059, 6.837, 1.377, 0, 'red')
  for (const s of [-1, 1]) {
    foliage(b, 4.239 * s, 7.719, 0.647, 1.441)
    garland(b, [s * 0.177, 7.116, 0.733], [s * 5.739, 7.111, 0.731], 0.929, 15)
    garland(b, [s * 5.947, 7.331, 0.716], [s * 10.763, 7.334, 0.716], 0.616, 10)
    lantern(b.node, vec(s * 4.701, 4.392, 1.166), {
      tint: 0xffaf3c,
      power: 7.669,
      range: 6.784,
      flicker: 0.03,
    })
  }
}
const wood = 0x9f4b2b

export function treeCourt(b, f, upper) {
  const { w, d } = f
  const a = b.at(0, -0.013, 0)
  a.bar(black, 0, -0.681, 0, w + 3.355, 1.066, d + 0.039)
  planks(a, f)
  a.bar(berry, 0, -0.261, 0, w + 3.116, 0.226, d + 0.141)
  for (const s of [-1, 1]) {
    a.bar(log, 0, -0.472, s * (d / 2 - 0.063), w + 3.737, 0.482, 0.416)
    a.bar(gold, 0, -0.249, s * (d / 2 + 0.144), w + 3.969, 0.082, 0.099, 0, 'foil')
    a.bar(needle, 0, -0.777, s * (d / 2 + 0.046), w + 3.816, 0.19, 0.382)
  }
  const carpet = paper(rug)
  a.bar(berry, 0, 0.005, 0, w - 0.416, 0.011, d - 0.343, 0, 'velvet')
  a.put('paper', 0xffffff, 0, 0.013, 0, w - 0.438, d - 0.365, 1, [-PI / 2, 0, 0], carpet, false)
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.921)
    const side = upper.at(x, 0, 0)
    side.bar(needle, 0, -0.116, 0, 2.032, 0.231, d + 0.146, 0, 'velvet')
    side.bar(gold, -s * 0.924, 0.007, 0, 0.064, 0.036, d - 0.031, 0, 'foil')
    christmasTree(side, 0, -0.034, -d * 0.322, 1.143, 16 + s, true)
    for (let j = 0; j < 7; j++) {
      if (j === 3) continue
      const scale = 1.167 - 0.254 * sin(j * 6.782 + 10 * s)
      gift(
        side,
        0.227 * cos(j * 5.19 + s),
        0.014,
        -3.117 + 1.289 * j,
        scale,
        j % 2,
        j % 2 ? gold : cream,
        0.297 * j,
      )
    }
  }
}
