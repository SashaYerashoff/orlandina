import { asset, Craft, TAU } from '../art/craft.js'
import { group, sweep } from '../art/shape.js'
import { cream, berry, spruce, needle, gold, steel, stringStar } from '../art/north.js'
import { form, line, pair, windingKey } from './common.js'
import { toyScale } from '../play/parade.js'
import { orders, hinges } from './drill.js'

const { sin, cos, PI } = Math
const green = 0x248067

export function misfit(parent, isElf) {
  const anchor = group(parent),
    wheel = group(anchor, 0, 0.787, 0)
  const root = group(wheel, 0, -0.787, 0),
    body = new Craft(root)
  const skin = isElf ? 0xf9ae76 : 0xefbc7c,
    hair = isElf ? 0xdb7428 : 0x532638
  const coat = isElf ? spruce : berry
  const bodywork = form('tinsoldier', [
    [0.232, 0.026, 0.031],
    [0.263, 0.29, 0.269],
    [0.317, 0.315, 0.269],
    [0.492, 0.272, 0.213],
    [0.744, 0.213, 0.226],
    [0.79, 0.029, 0.031],
  ])
  body.put(bodywork, coat, 0, 0, 0, 1.131, 1, 1, isElf ? 1 : 0, isElf ? 'velvet' : 'glaze')
  body.put('coin', steel, 0, 0.417, 0, 0.662, 0.102, 0.492)
  body.box(gold, 0, 0.422, 0.259, 0.138, 0.093, 0.052, 0, 'foil')
  for (let j = 0; j < 3; j++)
    body.put('berry', gold, 0, 0.532 + j * 0.077, 0.213, 0.048, 0.057, 0.052, 0, 'foil')
  body.put('hoop', isElf ? berry : cream, 0, 0.753, 0, 0.584, 0.559, 0.796, [PI / 2, 0, 0])
  for (const d of [-1, 1]) {
    body.put('pot', gold, 0.273 * d, 0.711, 0.024, 0.249, 0.073, 0.193, 0, 'foil')
    if (isElf) {
      for (let j = 0; j < 3; j++) {
        const a = 0.667 * j + 0.308
        body.put(
          'sprig',
          berry,
          d * 0.216 * sin(a),
          0.705,
          0.196 * cos(a),
          0.196,
          0.204,
          0.188,
          [-0.513, a * d, PI],
          'velvet',
        )
        body.put('berry', gold, d * 0.266 * sin(a), 0.639, 0.248 * cos(a), 0.066, 0.072, 0.062, 0, 'foil')
      }
    } else {
      for (let j = 0; j < 3; j++) {
        const y = 0.526 + 0.079 * j
        line(
          body,
          'braid ' + d + j,
          gold,
          [
            [0.036 * d, y, 0.219],
            [0.112 * d, y - 0.02, 0.217],
            [0.191 * d, y + 0.021, 0.172],
          ],
          0.012,
          'foil',
        )
      }
      for (let j = 0; j < 5; j++)
        body.put('pole', cream, 0.364 * d, 0.686, 0.043 * (j - 2.5), 0.027, 0.102, 0.029, [
          0.044 * j,
          0,
          0.261 * d,
        ])
    }
  }
  body.bake()
  const h = new Craft(root, 0, 0.791, 0)
  h.ball(skin, 0, 0.211, 0.024, 0.72, 0.554, 0.611)
  h.ball(hair, 0, 0.273, -0.039, 0.769, 0.567, 0.618)
  for (const dir of [-1, 1]) {
    if (isElf) {
      h.put('sprig', skin, dir * 0.423, 0.197, 0.014, 0.209, 0.391, 0.132, [0.141, 0, -dir * 0.881])
      h.put('sprig', 0xef8352, dir * 0.421, 0.195, 0.054, 0.148, 0.294, 0.092, [0.141, 0, -dir * 0.881])
      h.ball(gold, dir * 0.438, 0.093, 0.027, 0.077, 0.081, 0.082, 0, 'foil')
      for (let j = 0; j < 4; j++)
        h.put(
          'berry',
          0xb64c22,
          dir * (0.117 + 0.029 * j),
          0.126 + 0.018 * sin(j * 4.8),
          0.303,
          0.017,
          0.026,
          0.016,
        )
    }
    h.ball(hair, dir * 0.32, 0.211, 0.101, 0.138, 0.31, 0.169)
    h.ball(0xeb684e, dir * 0.182, 0.109, 0.281, 0.151, 0.093, 0.061)
    if (!isElf) {
      h.ball(hair, dir * 0.093, 0.117, 0.343, 0.239, 0.083, 0.061, [0, 0, -dir * 0.277])
      h.ball(hair, dir * 0.186, 0.144, 0.352, 0.091, 0.11, 0.056, [0, 0, -dir * 0.188])
    }
  }
  pair(h, 0.131, 0.228, 0.292, 0.819, 1.327, isElf ? 0x25a467 : 0x6bb2ef, hair)
  h.ball(skin, 0, 0.169, 0.341, 0.106, 0.106, 0.107)
  if (isElf) {
    line(
      h,
      'elf grin',
      0x692219,
      [
        [-0.093, 0.083, 0.301],
        [0.054, 0.067, 0.312],
        [0.139, 0.093, 0.299],
      ],
      0.014,
    )
    const cap = asset('tallhat', () =>
      sweep(
        [
          [0, 0.408, 0.011],
          [0, 0.633, 0.041],
          [0.123, 0.797, -0.029],
          [0.341, 0.812, 0.025],
          [0.417, 0.714, 0.039],
        ],
        (t) => 0.373 * (1 - t) ** 1.346 + 0.011,
        24,
        17,
      ),
    )
    h.put(cap, green, 0, 0, 0, 1, 1, 1, 0, 'velvet')
    h.put('hoop', berry, 0, 0.412, 0.016, 0.831, 0.742, 1.321, [PI / 2, 0, 0.091], 'velvet')
    h.ball(gold, 0.431, 0.702, 0.041, 0.163, 0.166, 0.162, 0, 'foil')
    for (let j = 0; j < 8; j++) {
      const a = (j * TAU) / 8
      h.put(
        'sprig',
        berry,
        0.314 * sin(a),
        0.489,
        0.294 * cos(a),
        0.261,
        0.219,
        0.157,
        [0.457, a, 0],
        'velvet',
      )
    }
  } else {
    h.put('pot', needle, 0, 0.623, 0.014, 0.702, 0.528, 0.621)
    h.put('coin', steel, 0, 0.417, 0.089, 0.784, 0.074, 0.671, [0.095, 0, 0], 'glaze')
    h.put('coin', gold, 0, 0.512, 0, 0.681, 0.083, 0.638, 0, 'foil')
    h.put('coin', gold, 0, 0.874, 0, 0.743, 0.076, 0.679, 0, 'foil')
    stringStar(h, 0, 0.711, 0.336, 0.226)
    for (const s of [-1, 1]) {
      line(
        h,
        'chin strap ' + s,
        gold,
        [
          [s * 0.298, 0.239, 0.167],
          [s * 0.337, 0.441, 0.136],
          [s * 0.239, 0.572, 0.224],
          [s * 0.111, 0.681, 0.322],
        ],
        0.019,
        'foil',
      )
      h.ball(gold, s * 0.323, 0.388, 0.162, 0.109, 0.106, 0.08, 0, 'foil')
    }
    h.put('berry', berry, 0, 0.981, 0, 0.216, 0.317, 0.217)
  }
  h.bake()
  const move = hinges(root, isElf)
  const key = !isElf ? windingKey(body.node, gold) : null
  if (key) key.position.set(0, 0.492, -0.203)
  return {
    root: anchor,
    effects: orders(parent, isElf),
    pose(t, e) {
      anchor.scale.multiplyScalar(toyScale / 1.04)
      move(t, e)
      if (isElf) {
        wheel.rotation.x = e.flip
        h.node.position.y = 0.791 - 0.132 * e.bend
        h.node.rotation.z = 0.122 * cos(t * 6.341) - 0.256 * e.bend
        h.node.rotation.x = 0.215 * e.bend - 0.164 * e.heel
        body.node.position.y = -0.125 * e.bend
      } else {
        h.node.rotation.z = -0.318 * e.focus + 0.121 * sin(TAU * e.phaseStep) * e.march
        h.node.rotation.x = 0.206 * e.focus + 0.089 * cos(t * 5.81)
        key.rotation.z = t * 4.64 + e.wind * TAU
      }
    },
  }
}
