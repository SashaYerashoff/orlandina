import * as T from 'three'
import { Craft, asset, softSpot, TAU } from './craft.js'
import { vec, patch, standard, sweep } from './shape.js'
import { baltic } from './baltic.js'
import { cream, steel, berry, log, gold, spruce, needle, lacquer } from './north.js'
import { sprig } from './taiga.js'
import { downhillGrade, seat, boardingPoint } from '../play/downhill.js'
import { restOn } from '../play/contour.js'

const { PI, sin, cos, abs, min, max } = Math

function runner() {
  return asset('curved runner', () => {
    // Arc-length parametrisation makes the bands of polished brass
    // wrap tightly over the nose and flatten under each footrest.
    const path = new T.CatmullRomCurve3([
      vec(0, 0.154, -0.978),
      vec(0, 0.177, -1.167),
      vec(0, 0.04, -1.293),
      vec(0, -0.153, -1.212),
      vec(0, -0.239, -1.034),
      vec(0, -0.264, -0.767),
      vec(0, -0.264, 0.694),
      vec(0, -0.251, 0.932),
      vec(0, -0.216, 1.076),
    ])
    const profile = [
      [-0.041, -0.064],
      [0.041, -0.064],
      [0.059, -0.046],
      [0.059, 0.028],
      [0.038, 0.052],
      [-0.038, 0.052],
      [-0.059, 0.028],
      [-0.059, -0.046],
    ]
    return patch(
      8,
      63,
      (u, v) => {
        const [side, lift] = profile[Math.round(u * 8) % 8]
        const p = path.getPointAt(v)
        const t = path.getTangentAt(v)
        const k = v < 0.07 ? 0.71 + v * 4.143 : 1
        return [side * k, p.y + lift * t.z * k, p.z - lift * t.y * k]
      },
      false,
      true,
    )
  })
}

function frame(b) {
  const pine = baltic('pine')
  const strap = asset('toboggan rail', () =>
    sweep(
      [
        [0, 0.163, -1.101],
        [0, 0.061, -0.814],
        [0, -0.155, -0.589],
        [0, -0.206, -0.374],
        [0, -0.206, 0.348],
        [0, -0.151, 0.606],
        [0, 0.009, 0.934],
      ],
      0.043,
      28,
      8,
    ),
  )
  const lashing = asset('tow cord', () =>
    sweep(
      [
        [-0.454, 0.144, -1.106],
        [-0.601, 0.073, -1.14],
        [-0.668, -0.128, -0.878],
        [-0.662, -0.157, -0.489],
        [-0.606, -0.019, -0.279],
        [-0.514, 0.089, -0.438],
        [-0.578, 0.016, -0.639],
        [-0.678, -0.128, -0.469],
        [-0.621, -0.139, -0.223],
        [-0.486, -0.011, -0.084],
      ],
      0.023,
      48,
      7,
    ),
  )
  b.put(lashing, 0xf5c580, 0, 0, 0, 1, 1, 1, 0, 'velvet')
  for (const s of [-1, 1]) {
    const x = s * 0.431
    b.put(runner(), 0xb58338, x, 0, 0, 1, 1, 1, 0, 'bronze')
    b.put(strap, berry, x, 0.01, 0, 1, 1, 1, 0, 'glaze')
    b.put('berry', gold, x, 0.15, -0.989, 0.141, 0.129, 0.138, 0, 'foil')
    b.put('berry', steel, x, -0.216, 1.076, 0.119, 0.099, 0.057, [0.439, 0, 0], 'bronze')
    b.bar(0x541e19, x, -0.074, 0.039, 1.907, 0.127, 0.097, PI / 2, pine)
    b.bar(gold, x + s * 0.043, -0.055, 0, 1.914, 0.033, 0.021, PI / 2, 'foil')
    for (const dir of [-1, 1]) {
      b.bar(lacquer, x, -0.174, dir * 0.653, 0.121, 0.147, 0.187, 0, 'glaze')
      b.put('berry', gold, s * 0.494, -0.172, dir * 0.653, 0.059, 0.059, 0.063, 0, 'foil')
    }
    b.bar(berry, 0, -0.101, s * 0.656, 1.039, 0.094, 0.127, 0, 'glaze')
    b.bar(0xc05926, 0, -0.066, s * 0.951, 1.061, 0.082, 0.096, 0, pine)
    for (let i = 0; i < 2; i++)
      sprig(b, i ? 3 : 0, s * 0.394, 0.159, -1.131, 0.292, 0.166, 0.273, [
        -0.214,
        PI - s * (0.811 - 0.311 * i),
        0,
      ])
    b.put('berry', 0xbf101e, s * 0.42, 0.198, -1.141, 0.089, 0.092, 0.089, 0, 'glaze')
  }
  b.put('pole', gold, 0, 0.151, -1.089, 0.091, 0.914, 0.096, [0, 0, PI / 2], 'foil')
  b.put('pole', berry, 0, 0.151, -1.089, 0.098, 0.467, 0.105, [0, 0, PI / 2], 'glaze')
  // Tops of all five planks are exactly zero in the local sled frame.
  for (let j = -2; j <= 2; j++) {
    const x = j * 0.201
    b.bar(j === 0 ? 0xc22515 : j % 2 ? 0xc46829 : 0x9b281c, x, -0.036, 0, 1.886, 0.072, 0.196, PI / 2, pine)
    for (const s of [-1, 1]) b.put('berry', brass, x, -0.003, s * 0.779, 0.051, 0.009, 0.052, 0, 'foil')
  }
}
const brass = 0xb47d39

export function sledge(node, m) {
  const f = m.f,
    b = new Craft(node),
    ready = boardingPoint(f)
  frame(b)
  b.bake()
  softSpot(node, 1.911, 3.717, 0, -seat + 0.031, 0.047, 0.623)
  softSpot(node, 0.967, 2.171, 0, 0.004, 0, 0.517)
  return (t, p) => {
    const moving = f.toboggan ?? ready
    const { x, y, z, yaw } = moving
    const slope = downhillGrade(f, z)
    node.position.set(x, y, z)
    restOn(node.rotation, 0, slope, yaw)
    node.visible = z < p.z + 6.114 && z > p.z - 36
    node.children.at(-1).visible = !!moving?.active
  }
}
