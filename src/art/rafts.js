import * as T from 'three'
import { asset, Craft, TAU, turned } from './craft.js'
import { patch, sweep, color, standard, vec } from './shape.js'
import { cordLength, pondLevel } from '../play/contour.js'
import { baltic } from './baltic.js'
import { clearView } from './cutaway.js'
import { harvested } from './bamboo.js'
import { mossStone, lantern } from './lanterns.js'
import { fallen } from './momiji.js'
import { randomSeed } from '../core/catalog.js'

const { PI, sin, cos } = Math
const black = 0x291e34,
  red = 0xc12918,
  wine = 0x781b19,
  honey = 0xd99251,
  gold = 0xf5bd4a
const small = 0.397

function braid() {
  return asset('tsuna-twist', () => {
    const mat = standard(0xffffff, { roughness: 0.851 })
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec2 fibre;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          #include <project_vertex>
          fibre=vec2(uv.x*3.,uv.y*length(instanceMatrix[1].xyz)*15.036);
       `,
        )
      shader.fragmentShader =
        'varying vec2 fibre;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          float phase=6.2832*(fibre.x+fibre.y);
          float detail=1.-smoothstep(.214,1.,fwidth(fibre.y));
          float twine=sin(phase)+.424*cos(phase*2.)+.118*sin(phase*12.);
          diffuseColor.rgb*=1.+.236*twine*detail;
       `,
        )
    }
    return mat
  })
}

// Bind the ends of the deck to the crosspieces with rope and put the
// red knot on the exposed side of each hitch, clear of the landing area.
function lashings(b, f) {
  const { w, d } = f
  const cedar = baltic('screen')
  const knot = asset('raft knot', () =>
    sweep(
      [
        [0, -0.331, 0.009],
        [0.092, -0.304, 0.113],
        [0.059, -0.233, 0.176],
        [-0.087, -0.167, 0.147],
        [-0.098, -0.244, 0.079],
        [0, -0.231, 0.131],
        [0.116, -0.329, 0.112],
        [0.046, -0.481, 0.211],
      ],
      0.028,
      20,
      6,
    ),
  )
  const coil = asset('raft coil', () => {
    const ring = Array.from({ length: 25 }, (_, j) => {
      const a = (TAU * j) / 25
      return [0.151 * cos(a), 0.268 * sin(a), 0.021 * cos(a)]
    })
    return sweep(ring, 0.039, 23, 6, true)
  })
  const lash = braid()
  for (const s of [-1, 1]) {
    const z = s * (d / 2 - small)
    b.bar(0x683221, 0, -0.366, z, w + 0.309, 0.227, 0.294, 0, cedar)
    b.bar(wine, 0, -0.437, z + s * 0.147, w + 0.328, 0.082, 0.041)
    b.bar(0xf4bc6c, 0, -0.399, z + s * 0.171, w + 0.328, 0.018, 0.023, 0, 'foil')
    for (const dir of [-1, 1]) {
      const x = dir * (w * 0.5 + 0.108)
      b.bar(wine, x, -0.347, z, 0.231, 0.311, 0.379, 0, baltic('lacquer'))
      b.put('pole', gold, x, -0.347, z + s * 0.196, 0.131, 0.034, 0.131, [PI * 0.5, 0, 0], 'foil')
      for (let j = 0; j < 3; j++) {
        b.put(
          coil,
          j === 1 ? 0xb34426 : honey,
          x - dir * 0.236,
          -0.232,
          z + 0.063 * (j - 1),
          1.1,
          1,
          1,
          [0.097, 0.161 * dir, 0],
          lash,
        )
      }
      b.put(knot, 0xdf381a, x, -0.04, z, 1, 1, 1, s > 0 ? 0 : PI, lash)
      const mid = dir * (w * 0.5 - 0.115)
      b.bar(0x9c261d, mid, -0.075, 0, 0.136, 0.174, d - 0.089, 0, baltic('lacquer'))
      b.bar(gold, mid, -0.013, 0, 0.144, 0.035, d - 0.171, 0, 'foil')
    }
    const laces = asset('raft double lash', () => {
      const p = []
      for (let j = 0; j <= 32; j++) {
        const a = (j * TAU) / 32
        p.push([-0.104 + (0.211 * j) / 32, 0.264 * cos(2 * a), 0.233 * sin(2 * a)])
      }
      return sweep(p, 0.026, 31, 5)
    })
    for (let n = -2; n <= 2; n++) b.put(laces, honey, n * w * 0.152, -0.243, z, 0.793, 1, 1, 0, lash)
  }
  const rng = randomSeed(f.index * 171)
  for (let j = 0; j < 9; j++) {
    const s = j % 2 ? 1 : -1
    fallen(
      b,
      s * w * (0.327 + 0.098 * rng()),
      0.014,
      (rng() - 0.5) * (d - 0.634),
      0.101 + 0.127 * rng(),
      rng() * TAU,
      j + 3,
    )
  }
}

function foothold(b, side, x, f, span, top) {
  const y = pondLevel - f.origin.y,
    h = top - y
  const timber = baltic('lacquer'),
    base = turnedPost()
  const node = b.at(x, 0, 0)
  const z = span
  const d = 0.32
  for (const sign of [-1, 1]) {
    const v = z * sign
    node.put('pole', red, 0, top - h / 2 - 0.224, v, d, h + 0.551, d, 0, timber)
    node.put(base, black, 0, y - 0.017, v, 1, 1, 1, 0, 'glaze')
    node.put('pole', gold, 0, y + 0.444, v, d + 0.072, 0.082, d + 0.072, 0, 'foil')
    node.put('pole', gold, 0, top - 0.187, v, d + 0.074, 0.098, d + 0.074, 0, 'foil')
    node.put('pole', black, 0, top - 0.046, v, d + 0.084, 0.136, d + 0.084)
    if (side) {
      mossStone(node, side * 0.123, y - 0.127, v, 0.926, 0.826, 0.76, z, 0x9390a4, false)
    }
  }
  node.bar(wine, 0, top - 0.41, 0, 0.231, 0.219, span * 2 + 0.674, 0, timber)
  node.bar(gold, 0, top - 0.542, 0, 0.191, 0.056, span * 2 + 0.693, 0, 'foil')
}
const turnedPost = () =>
  asset('water/post', () =>
    turned(
      [
        [0.226, -0.819],
        [0.214, 0.109],
        [0.242, 0.119],
        [0.257, 0.174],
        [0.22, 0.216],
        [0.189, 0.251],
        [0.179, 0.413],
        [0.141, 0.433],
      ],
      10,
    ),
  )

// The gantry is a sibling of the bamboo deck in local coordinates.
// The inverse of the platform offset keeps the stone feet in the water.
// All four pivots have the same angle and a fixed distance to their knot.
function suspension(root, f) {
  const cage = new Craft(root)
  const { w, d } = f
  const span = d / 2 - small
  const pegY = cordLength - 0.307
  const axle = w / 2 + 0.116
  const offset = axle + 1.896
  const cedar = baltic('screen'),
    redwood = baltic('lacquer'),
    jute = braid()
  const pegs = []
  for (const dir of [-1, 1]) {
    const x = dir * offset
    foothold(cage, dir, x, f, span, pegY)
    for (const s of [-1, 1]) {
      const z = span * s
      const edge = cage.at(x, pegY, z)
      edge.bar(red, -dir * 0.873, 0.084, 0, 3.239, 0.267, 0.417, 0, redwood)
      edge.bar(black, -dir * 0.913, 0.281, 0, 3.436, 0.164, 0.614)
      edge.bar(gold, -dir * 0.911, 0.19, 0, 3.388, 0.062, 0.64, 0, 'foil')
      edge.post(wine, [0, -1.34, 0], [-dir * 1.24, 0, 0], 0.246, redwood, true)
      edge.bar(0x582e2c, -dir * 0.406, -0.382, 0, 1.227, 0.189, 0.384, 0, cedar)
      edge.put('ball', gold, 0, 0.579, 0, 0.373, 0.442, 0.371, 0, 'foil')
      edge.put('pole', black, 0, 0.384, 0, 0.533, 0.137, 0.53)
      edge.put('pole', gold, -dir * 1.896, 0, 0, 0.332, 0.534, 0.338, [PI * 0.5, 0, 0], 'foil')
      if (s === 1) {
        lantern(edge, dir * 0.037, -1.894, 0.59, 0.873)
        edge.post(black, [dir * 0.037, -1.512, 0.591], [0, -0.146, 0.52], 0.049)
        edge.bar(black, 0, -0.127, 0.254, 0.123, 0.119, 0.926)
      }
      const cord = new Craft(cage.node, dir * axle, pegY, z)
      cord.put('pole', honey, 0, -cordLength * 0.5, 0, 0.056, cordLength, 0.056, 0, jute)
      cord.put('pole', red, 0, -cordLength + 0.289, 0, 0.108, 0.397, 0.108, 0, jute)
      for (const y of [0.118, 0.473, 0.583]) {
        cord.put('pole', gold, 0, -cordLength + y, 0, 0.134, 0.061, 0.134, 0, 'foil')
      }
      cord.put('berry', wine, 0, -cordLength + 0.696, 0, 0.123, 0.213, 0.132, 0, 'glaze')
      pegs.push(cord.bake())
    }
    cage.bar(0x681b12, x, pegY + 0.084, 0, 0.347, 0.223, 2 * span + 0.38, 0, redwood)
  }
  const node = cage.bake()
  clearView(node)
  return (t, p) => {
    node.visible = p.z > f.z - f.d * 0.5 - 1.42
    node.position.set(f.origin.x - f.x, f.origin.y - f.y, 0)
    for (const line of pegs) line.rotation.z = f.swingAngle ?? 0
  }
}

export function raft(b, f) {
  harvested(b, f)
  lashings(b, f)
  if (f.tags.includes('moveX')) return suspension(b.node, f)
  for (const dir of [-1, 1]) foothold(b, 0, dir * f.w * 0.382, f, f.d / 2 - small, -0.361)
}
