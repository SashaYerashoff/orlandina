import * as T from 'three'
import { asset, Craft } from '../art/craft.js'
import { color, patch, smooth, standard, sweep, table } from '../art/shape.js'
import { bind } from './kinematics.js'

const { PI, sin, cos, abs } = Math
const gold = 0xffc241,
  lapis = 0x1432a6,
  turquoise = 0x00b8a9,
  ruby = 0xf32627

// Cross sections through the nape in the same frame used by shapeNeck.
// Height along the neck, half width, and front/back of the enamel.
const sections = [
  [0.254, 0.158, -0.133, 0.271],
  [0.3, 0.163, -0.132, 0.254],
  [0.364, 0.182, -0.135, 0.262],
  [0.411, 0.213, -0.143, 0.292],
  [0.451, 0.253, -0.162, 0.329],
  [0.527, 0.297, -0.196, 0.391],
  [0.587, 0.318, -0.239, 0.461],
  [0.69, 0.323, -0.271, 0.497],
  [0.765, 0.315, -0.267, 0.511],
]
function necklace() {
  const indices = [],
    weights = []
  const rows = [
    [0, 0.066, gold],
    [0.066, 0.196, lapis],
    [0.196, 0.238, gold],
    [0.238, 0.528, turquoise],
    [0.528, 0.611, gold],
    [0.611, 0.931, lapis],
    [0.931, 1, gold],
  ]
  const many = 32
  const g = patch(
    many * 6,
    48,
    (u, v) => {
      const a = 2 * PI * u,
        s = sin(a),
        c = cos(a)
      const n = Math.floor(u * many + 0.5)
      const tile = abs(u * many - n) * 2
      const [lo, hi, base] = rows.find(([, max]) => v <= max)
      const arc = sin(((v - lo) / (hi - lo)) * PI)
      const rim = base === gold || tile > 0.867
      const tint = rim ? gold : base === turquoise && n % 4 === 0 ? ruby : base
      const gem = arc * (rim ? 1 : cos(tile * PI * 0.5))
      const depth = 0.005 + gem * 0.008
      const h = 0.282 + 0.017 * c + v * (0.206 + 0.116 * c + 0.048 * c * c)
      const w = table(sections, h, 1)
      const z = 0.064 - c * ((c > 0 ? 0.064 - table(sections, h, 2) : table(sections, h, 3) - 0.064) + depth)
      const shoulder = smooth((h - 0.337) / 0.153) * s * s * 0.965
      const neck = (1 - shoulder) * (1 - smooth((h - 0.344) / 0.174))
      indices.push(3, 2, s > 0 ? 5 : 9, 0)
      weights.push(neck, 1 - neck - shoulder, shoulder, 0)
      const shade = color(tint).multiplyScalar(0.671 + 0.46 * gem)
      return [
        (w + depth) * s,
        bind.head[1] - 0.899 * h + 0.438 * z,
        bind.head[2] + 0.438 * h + 0.899 * z,
        shade,
      ]
    },
    false,
    true,
  )
  g.setAttribute('skinIndex', new T.Uint8BufferAttribute(indices, 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  return g
}

// The separate tiara follows the skull while the collar flexes with the
// shoulders. Leave the sides of the head bare for the rotating ears.
function circlet(parent) {
  const b = new Craft(parent)
  for (const [dy, w, c] of [
    [0, 0.053, lapis],
    [-0.022, 0.013, gold],
    [0.022, 0.013, gold],
  ]) {
    const strand = asset('nile-band' + dy, () => {
      const path = Array.from({ length: 29 }, (_, i) => {
        const t = i / 14 - 1
        return [0.297 * t, 0.268 + dy + 0.031 * t * t, -0.294 + dy * 0.611 + 0.173 * t * t]
      })
      return sweep(path, w / 2, 36, 8)
    })
    b.put(strand, c, 0, 0, 0, 1, 1, 1, 0, 'foil')
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = 0.1 + 0.049 * i
      b.ball(
        i === 0 ? ruby : turquoise,
        s * x,
        0.275 + i * 0.006,
        -0.31 + 1.79 * x * x,
        0.039,
        0.028,
        0.037,
        0,
        'glaze',
      )
    }
    b.ball(gold, 0.081 * s, 0.324, -0.265, 0.061, 0.174, 0.051, [0.52, 0, -0.574 * s], 'foil')
  }
  const disk = b.at(0, 0.326, -0.279).tilt(0.519)
  disk.put('hoop', gold, 0, 0, 0, 0.197, 0.197, 0.237, 0, 'foil')
  disk.ball(ruby, 0, 0, 0, 0.165, 0.165, 0.063, 0, 'glaze')
  disk.ball(gold, 0, -0.091, -0.047, 0.084, 0.113, 0.056, 0, 'foil')
  disk.ball(turquoise, 0, -0.091, -0.068, 0.055, 0.079, 0.047, 0, 'glaze')
  return { root: b.bake() }
}

export function faience(cat) {
  const mat = asset('nile-glass', () =>
    standard(0xffffff, { vertexColors: true, metalness: 0.254, roughness: 0.306, side: T.DoubleSide }),
  )
  const root = new T.SkinnedMesh(asset('nile-necklace', necklace), mat)
  root.frustumCulled = false
  root.bind(cat.skeleton, cat.skin.bindMatrix)
  cat.root.add(root)
  root.castShadow = root.receiveShadow = true
  return [{ root }, circlet(cat.head)]
}
