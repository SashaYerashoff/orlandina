import * as T from 'three'
import { asset, TAU } from './craft.js'
import { baltic } from './baltic.js'
import { color, patch, standard } from './shape.js'
import { relief, drum } from './faience.js'
import { platformBase, blossoms, amphora } from './nileBank.js'
import { brazier, cartouche, column, lotus, sundisk } from './temple.js'
import { sculpture } from './sculpture.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, PI, pow } = Math
const teal = 0x2d758a,
  blue = 0x253d71,
  gold = 0xe6a24d,
  rim = 0xf6c868,
  ochre = 0xc48547
const dyes = [0xa37238, 0x966840, 0xaa783c, 0xcc8d3e]
function seal() {
  const rng = randomSeed(300)
  const { coat, combine } = sculpture()
  // Fine, broken tesserae form a broad solar disk. Warm ground tones leave
  // the vermilion attack warning more legible than the decorative inlay.
  function ring(inner, outer, n, tints, h = 0.014) {
    for (let i = 0; i < n; i++) {
      const c = color(tints[i % tints.length]).multiplyScalar(0.869 + rng() * 0.184)
      const gap = (0.068 / (outer - inner)) * 0.014
      const lean = (rng() - 0.5) * 0.212
      coat(
        patch(
          3,
          1,
          (u, v) => {
            const a = ((i + 0.018 + u * 0.961 + v * lean) * TAU) / n
            const r = inner + (outer - inner) * (gap + v * (1 - 2 * gap))
            return [sin(a) * r, h, cos(a) * r, c]
          },
          true,
        ),
      )
    }
  }
  for (const [a, b, n, c] of [
    [0.617, 0.884, 24, dyes],
    [0.909, 1.008, 28, [teal, blue]],
    [1.045, 1.097, 32, [ochre]],
    [2.713, 2.774, 48, dyes],
    [2.811, 2.981, 48, [teal, blue, teal, ochre]],
    [3.007, 3.073, 48, dyes],
    [4.364, 4.418, 64, [gold]],
    [4.443, 4.587, 64, dyes],
    [4.613, 4.898, 96, [teal, blue, ochre, ochre]],
    [4.916, 4.978, 64, [ochre]],
  ])
    ring(a, b, n, c)
  function petal(k, n, spread, start, end, tint, lean = 0) {
    const b = (TAU * k) / n
    coat(
      patch(
        6,
        14,
        (u, v) => {
          const a = b + (TAU / n) * ((u - 0.5) * pow(sin(v * PI), 0.641) * spread + v * lean)
          const r = start + (end - start) * v
          return [r * sin(a), 0.017, r * cos(a), color(tint).multiplyScalar(0.819 + 0.198 * sin(u * PI))]
        },
        true,
      ),
    )
  }
  for (let i = 0; i < 16; i++) {
    petal(i, 16, 0.942, 1.19, i % 2 ? 2.16 : 2.656, i % 2 ? gold : ochre)
    petal(i, 16, 0.546, 1.364, i % 2 ? 1.986 : 2.441, i % 2 ? 0xdec697 : 0xe6b771)
    petal(i, 16, 0.436, 3.19, 4.27, i % 2 ? 0x9c6c40 : 0x528784)
    for (const s of [-1, 1]) petal(i, 16, 0.237, 3.27, 4.17, 0xde9140, s * 0.412)
  }
  return combine()
}
function niche(b, x, z, side) {
  platformBase(b, x, z, 2.071, 2.388)
  const g = b.at(x, 0.031, z, -side * 0.094)
  const lime = baltic('ochre')
  g.bar(0xdc9853, 0, 0.853, 0, 1.948, 1.66, 1.98, 0, lime)
  g.bar(0xe4b270, 0, 1.628, 0, 2.145, 0.261, 2.231, 0, lime)
  relief(g, 1, 0, 1.612, 1.127, 2.106, 0.266)
  g.bar(blue, 0, 1.393, 0, 2, 0.131, 2.118)
  relief(g, 4, 0, 0.799, 1.003, 1.713, 1.04)
  brazier(g, 0, 1.751, 0, 1.061)
  const shelf = g.at(-side * 1.351, 0, 0.523, side * 0.348)
  platformBase(shelf, 0, 0, 1.046, 1.133)
  amphora(shelf, 0, 0.012, 0, 1.114, 0, blue)
  blossoms(shelf, 0, 1.101, 0, 0.942, 377 + side)
}

export function court(b, f, upper) {
  const { w, d } = f
  const g = asset('Abydos paving seal', seal)
  const mat = asset('Abydos inlay', () =>
    standard(0xffffff, { vertexColors: true, side: T.DoubleSide, roughness: 0.722, metalness: 0.133 }),
  )
  b.put(g, 0xffffff, 0, 0, 0, 1, 1, 1, 0, mat, false)
  for (const s of [-1, 1]) {
    for (const [t, length] of [
      [b.at(0, 0, s * (d / 2 - 0.496), s > 0 ? 0 : PI), w - 1.024],
      [b.at(s * (w / 2 - 0.465), 0, 0, (s * PI) / 2), d - 0.536],
    ]) {
      relief(t, 0, 0, 0.019, 0, length, 0.491, [-PI / 2, 0, 0], 7)
      t.bar(gold, 0, 0.013, -0.27, length, 0.014, 0.028, 0, 'foil')
    }
    niche(upper, s * 5.165, -d / 2 - 1.387, s)
    for (let k = 0; k < 2; k++) {
      const x = s * (w / 2 + 1.228)
      const z = 0.059 + 3.038 * k
      platformBase(upper, x, z, 2.26, 2.397)
      if (k === 0) {
        const a = upper.at(x, 0, z, (-s * PI) / 2)
        a.bar(0xe3aa54, 0, 0.381, 0, 2.338, 0.774, 2.129, 0, baltic('fossil'))
        a.bar(blue, 0, 0.724, 0, 2.371, 0.147, 2.181)
        relief(a, 0, 0, 0.482, 1.072, 2.259, 0.438)
        brazier(a, 0, 0.805, 0, 0.897)
      } else {
        amphora(upper, x - 0.397 * s, 0, z, 1.446, s * 0.422, 0x35698a)
        blossoms(upper, x - 0.312 * s, 1.381, z, 1.77, 291 + s)
      }
    }
  }
}
