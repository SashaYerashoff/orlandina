import { asset, TAU } from './craft.js'
import { patch, color, standard, sweep } from './shape.js'
import { plaque } from './placard.js'
import { foliage } from './pinewood.js'
import { gauge, wheelY, truck } from '../play/rail.js'
import {
  gold,
  berry,
  cream,
  steel,
  spruce,
  needle,
  garland,
  windowBox,
  blanket,
  stringStar,
} from './north.js'
import { randomSeed } from '../core/catalog.js'

const { PI, sin, cos, min, abs } = Math
const teal = 0x11615b,
  cherry = 0xa51523,
  black = 0x231f34,
  metal = 0xa96841

// The last 34 cm of the barrel roof curl down over the windows.
// Its walkable centre is level, apart from the thin rolled joints.
function roof(b, f) {
  const { w, d } = f
  const shape = asset('Lappish roof', () =>
    patch(
      40,
      5,
      (u, v) => {
        const t = 2 * u - 1
        const a = (PI * 0.5 * Math.max(0, abs(t) - 0.7)) / 0.3
        const x = (w / 2 - 0.353) * Math.min(abs(t) / 0.7, 1) + 0.353 * sin(a)
        const drift = 0.031 * cos(v * 5.313 + 12.318 * x)
        const base = color(0x25827a).lerp(color(0x0b2548), 0.079 + drift + 0.844 * (1 - cos(a)))
        return [Math.sign(t) * x, -0.313 * (1 - cos(a)), d * (v - 0.5), base]
      },
      true,
    ),
  )
  const mat = asset('panelled roof', () =>
    standard(0xffffff, { vertexColors: true, metalness: 0.181, roughness: 0.438 }),
  )
  b.put(shape, 0xffffff, 0, 0, 0, 1, 1, 1, 0, mat)
  b.box(needle, 0, -0.339, 0, w, 0.182, d + 0.051, 0, 'glaze')
  const rng = randomSeed(6275)
  const seam = asset('caboose join', () =>
    sweep(
      [
        [-2.814, -0.322, 0],
        [-2.784, -0.132, 0],
        [-2.699, -0.043, 0],
        [-2.521, -0.009, 0],
        [0, -0.009, 0],
        [2.521, -0.009, 0],
        [2.699, -0.043, 0],
        [2.784, -0.132, 0],
        [2.814, -0.322, 0],
      ],
      0.026,
      32,
      5,
    ),
  )
  for (let i = -5; i <= 5; i++) {
    const z = (i * (d - 0.093)) / 10
    b.put(seam, abs(i) === 5 ? gold : 0x113839, 0, 0, z, 1, 1, 1, 0, 'bronze')
  }
  for (const s of [-1, 1]) {
    b.put('pole', gold, s * (w / 2 - 0.218), 0.048, 0, 0.057, d - 0.336, 0.057, [PI * 0.5, 0, 0], 'foil')
    b.bar(0xfdce73, s * (w / 2 - 0.361), 0.003, 0, 0.039, 0.014, d - 0.087, 0, 'foil')
    b.bar(0x0a413c, s * (w / 2 - 0.41), 0.001, 0, 0.033, 0.014, d - 0.087, 0, 'glaze')
    for (let i = -4; i <= 4; i++) {
      const z = (i * (d - 0.42)) / 8
      const x = s * (w / 2 - 0.219)
      b.put('berry', gold, x, 0.048, z, 0.073, 0.093, 0.092, 0, 'foil')
      b.put('pole', metal, x, -0.036, z, 0.041, 0.134, 0.042, 0, 'bronze')
      if (i !== 0 && (i % 2 === 0 || rng() < 0.247)) {
        const len = 0.437 + rng() * 0.91
        blanket(
          b,
          x,
          -0.038,
          z,
          0.31 + rng() * 0.393,
          0.167 + rng() * 0.157,
          len,
          -0.18 + rng() * 0.36,
          0xeaf0ff,
          0.581,
        )
      }
    }
  }
  for (const side of [-1, 1]) {
    const panel = b.at(0, 0, side * (d / 2 - 0.024), side < 0 ? PI : 0)
    panel.bar(needle, 0, -0.186, 0, w - 0.537, 0.369, 0.086, 0, 'glaze')
    panel.bar(gold, 0, -0.319, 0.043, w - 0.311, 0.061, 0.084, 0, 'foil')
    const face = panel.at(0, -0.393, 0.014)
    garland(face, [-2.591, 0.021, 0.036], [-0.037, 0.023, 0.036], 0.272, 10)
    garland(face, [0.037, 0.023, 0.036], [2.591, 0.021, 0.036], 0.272, 10)
  }
}

function trim(b) {
  b.box(0x952035, 0, -1.634, 0, 4.963, 2.597, 8.314, 0, 'glaze')
  b.box(black, 0, -2.974, 0, 5.171, 0.261, 8.376, 0, 'bronze')
  b.box(0x39263a, 0, -3.302, 0, 2.626, 0.547, 8.016)
  for (const s of [-1, 1]) {
    const wall = b.at(s * 2.479, 0, 0, (s * PI) / 2)
    wall.bar(needle, 0, -0.456, 0.061, 8.423, 0.187, 0.246)
    for (const [y, h] of [
      [-0.527, 0.063],
      [-2.021, 0.067],
      [-2.767, 0.087],
      [-2.882, 0.03],
    ]) {
      wall.bar(gold, 0, y, 0.102, 8.424, h, 0.132, 0, 'foil')
    }
    for (let j = -2; j <= 2; j++) {
      const x = j * 1.654
      windowBox(wall, x, -1.267, 0.012, 0.928)
      const tile = wall.at(x, -2.393, 0.061)
      tile.bar(cherry, 0, 0, 0, 1.42, 0.528, 0.092, 0, 'glaze')
      tile.bar(metal, 0, 0, 0.036, 1.321, 0.437, 0.068, 0, 'foil')
      tile.bar(0x6a1428, 0, 0, 0.062, 1.258, 0.38, 0.052, 0, 'glaze')
      if (j === 0) plaque(tile, 'YÖJUNA', 0, 0, 0.09, 1.301, 0.411, 0, 'green')
      else if (abs(j) === 1) {
        for (let k = -1; k <= 1; k++) stringStar(tile, k * 0.348, 0, 0.101, k ? 0.157 : 0.274, 0xffc054)
      } else {
        tile.put('coin', gold, 0, 0, 0.098, 0.411, 0.052, 0.408, [PI / 2, 0, 0], 'foil')
        tile.put('coin', needle, 0, 0, 0.126, 0.352, 0.048, 0.352, [PI / 2, 0, 0], 'glaze')
        stringStar(tile, 0, 0, 0.157, 0.306)
      }
    }
    for (let j = 0; j <= 5; j++) {
      const x = (j - 2.5) * 1.654
      wall.bar(berry, x, -1.662, 0.046, 0.183, 2.32, 0.154, 0, 'glaze')
      wall.bar(gold, x, -1.68, 0.112, 0.049, 2.276, 0.084, 0, 'foil')
    }
    const end = b.at(0, 0, 4.144 * s, s < 0 ? PI : 0)
    end.bar(0x621022, 0, -1.674, 0.01, 4.757, 2.39, 0.097, 0, 'glaze')
    end.bar(teal, 0, -1.681, 0.086, 1.323, 2.42, 0.161, 0, 'glaze')
    for (const t of [-1, 1]) {
      end.bar(gold, t * 0.581, -1.723, 0.181, 0.076, 2.187, 0.088, 0, 'foil')
      end.bar(gold, 0, -1.726 + t * 1.063, 0.181, 1.164, 0.076, 0.083, 0, 'foil')
      windowBox(end, t * 1.472, -1.364, 0.078, 0.933)
      end.put('coin', gold, t * 2.093, -2.388, 0.136, 0.41, 0.153, 0.41, [PI / 2, 0, 0], 'foil')
      end.put('berry', 0xffda73, t * 2.093, -2.388, 0.237, 0.317, 0.318, 0.183, 0, 'text', false)
      end.put('pole', black, t * 1.724, -2.877, 0.147, 0.311, 0.364, 0.311, [PI / 2, 0, 0], 'bronze')
      end.put('coin', metal, t * 1.724, -2.877, 0.328, 0.429, 0.073, 0.428, [PI / 2, 0, 0], 'foil')
    }
    if (s > 0) foliage(end, 0, -1.327, 0.183, 0.967)
    end.put('berry', gold, 0.409, -1.941, 0.191, 0.177, 0.169, 0.243, 0, 'foil')
    for (let j = 0; j < 3; j++) end.bar(needle, 0, -2.517 + j * 0.17, 0.173, 0.888, 0.081, 0.099, 0, 'glaze')
    for (const z of truck) {
      b.put('pole', black, 0, wheelY, z, 0.182, gauge * 2, 0.183, [0, 0, PI / 2], 'bronze')
      b.bar(0x2d2338, s * 1.431, -3.321, z, 0.237, 0.649, 0.312, 0, 'bronze')
    }
  }
}
export function coachwork(b, f) {
  roof(b, f)
  trim(b)
}
