import * as T from 'three'
import { asset, Craft, halo, TAU, turned } from '../art/craft.js'
import { color, group, mesh, patch, standard, sweep, table, vec } from '../art/shape.js'
import { brass, glint } from '../art/props.js'
import { parcel, stream } from './drizzle.js'
import { eye, form, ink, ivory, line, lip, mint, pair, saffron } from './common.js'

const { sin, cos, PI } = Math
const teal = 0x277274,
  pleat = 0x612b62
const pal = [
  [0x9aabc5, 0x546789, 0x98a6bb, 0x3c465e, 0xd66f5a],
  [0xfff0da, 0x75849b, 0xb6c4ce, 0x36435b, 0xf89629],
  [0x353853, 0x1d2541, 0x544d81, 0x232335, 0x252031],
  [0x9ca6a6, 0x537078, 0x7e949b, 0x394550, 0x819293],
]
function birdWing(parent, s, palette) {
  const [body, top, plume, tip] = palette
  const b = new Craft(parent, s * 0.274, 0.64, -0.036)
  const side = asset('gull-wing-' + s, () =>
    patch(
      21,
      15,
      (u, v) => {
        const a = TAU * u,
          t = v
        const weight = sin(t * PI) ** 0.56
        return [
          s * (t * 0.742 - 0.092),
          0.25 * t - 0.231 * t * t + 0.117 * sin(a) * weight,
          -0.2 * t + 0.353 * cos(a) * weight - 0.195 * t * t,
        ]
      },
      s > 0,
      true,
    ),
  )
  b.put(side, top, 0, 0, 0, 1, 1, 1)
  for (let i = 0; i < 5; i++) {
    const t = i / 4
    const width = 0.771 + 0.16 * t
    const pitch = 0.88 - 0.81 * t
    b.ball(
      i === 0 ? top : tip,
      s * (0.528 + 0.362 * t),
      0.041 + 0.037 * t,
      -0.676 + 0.543 * t,
      width,
      0.089,
      0.184,
      [0.018, s * pitch, 0.061 * s],
    )
    b.ball(plume, s * (0.467 + 0.249 * t), 0.081 + 0.034 * t, -0.47 + 0.442 * t, width * 0.87, 0.098, 0.172, [
      0.018,
      s * pitch,
      0.061 * s,
    ])
  }
  return b.bake()
}
function bill(gull) {
  return form(
    gull ? 'hooked-beak' : 'sparrow-beak',
    gull
      ? [
          [-0.014, 0.046, 0.054],
          [0.023, 0.098, 0.068],
          [0.129, 0.103, 0.057],
          [0.254, 0.088, 0.054],
          [0.349, 0.058, 0.063, -0.018],
          [0.406, 0.01, 0.024, -0.063],
        ].map(([h, x, y, z = 0]) => [h, x, y, z])
      : [
          [0, 0.084, 0.052],
          [0.036, 0.106, 0.064],
          [0.128, 0.093, 0.041],
          [0.198, 0.066, 0.029],
          [0.237, 0.006, 0.003],
        ],
  )
}
export function bird(parent, kind) {
  const index = kind === 'gull' ? 1 : kind === 'crow' ? 2 : 0
  const pigeon = index === 0,
    gull = index === 1
  const shades = pal[index]
  const [chest, hue, back, dark, mouth] = shades
  const root = group(parent),
    torso = group(root)
  const b = new Craft(torso)
  const formBody = form('seabird', [
    [0.152, 0.005, 0.009, 0.05],
    [0.201, 0.192, 0.251, 0.021],
    [0.34, 0.29, 0.414, -0.039],
    [0.517, 0.37, 0.507, -0.046],
    [0.696, 0.337, 0.429, 0.027],
    [0.81, 0.259, 0.303, 0.12],
    [0.886, 0.188, 0.19, 0.211],
    [0.946, 0.003, 0.001, 0.198],
  ])
  b.put(formBody, chest, 0, 0, 0, pigeon ? 1.19 : 1, pigeon ? 1.053 : 1, 1)
  b.ball(hue, 0, 0.592, -0.225, 0.711, 0.523, 0.864, [-0.28, 0, 0])
  b.ball(pigeon ? teal : chest, 0, 0.716, 0.191, 0.581, 0.49, 0.59)
  if (pigeon) {
    b.ball(pleat, 0, 0.672, 0.26, 0.56, 0.306, 0.477)
    for (let i = -1; i <= 1; i++)
      b.ball(0x43949a, i * 0.119, 0.621, 0.471, 0.152, 0.168, 0.042, [0, 0, i * 0.351])
  }
  for (let i = -2; i <= 2; i++) {
    b.ball(i % 2 ? hue : dark, 0.083 * i, 0.513, -0.678, 0.14, 0.124, 0.601, [0.315, -i * 0.126, 0])
  }
  for (const s of [-1, 1]) {
    b.post(mouth, [s * 0.149, 0.083, 0.05], [s * 0.14, 0.38, 0.119], 0.056)
    for (let i = -1; i <= 1; i++) {
      b.ball(mouth, s * 0.144 + i * 0.039, 0.06, 0.147, 0.079, 0.053, 0.272, [0, 0.331 * i, 0])
    }
  }
  b.bake()
  const head = new Craft(torso, 0, 0.942, 0.224)
  const dome = form('bird head', [
    [-0.234, 0.01, 0.01],
    [-0.186, 0.191, 0.211],
    [-0.076, 0.311, 0.281],
    [0.073, 0.329, 0.32],
    [0.193, 0.276, 0.286],
    [0.271, 0.192, 0.202],
    [0.304, 0.008, 0.01],
  ])
  head.put(dome, pigeon ? 0x647690 : chest, 0, 0, 0, 1, 1, 1)
  pair(head, 0.152, 0.091, 0.26, 0.971, 0.867, pigeon ? 0xff822b : 0x9ecdec, dark)
  head.put(bill(gull), mouth, 0, 0.021, 0.251, 1, 1, 1, [PI / 2, 0, 0], 'glaze')
  head.ball(gull ? 0xfb7f24 : mouth, 0, -0.048, gull ? 0.413 : 0.358, 0.161, 0.053, gull ? 0.31 : 0.221)
  if (gull) head.ball(0xc72d22, 0, -0.058, 0.506, 0.082, 0.037, 0.103)
  for (let i = 0; i < 3; i++)
    head.ball(i === 0 ? back : hue, -0.043 + i * 0.078, 0.274 + 0.022 * i, -0.107, 0.11, 0.134, 0.277, [
      0.637,
      0,
      0.26 * i - 0.419,
    ])
  head.bake()
  const wings = [birdWing(torso, -1, shades), birdWing(torso, 1, shades)]
  const effects = parcel(parent, pigeon, index === 2)
  function pose(t, state) {
    const flying = !pigeon || !!(state.peck && state.peck.age > 0.371 && state.peck.age < state.peck.due)
    const loaded = !!state.cargo
    const beat = sin(t * (pigeon ? 22.37 : 13.173))
    const f = 1 - (state.flare ?? 0)
    const hop = (state.walking ?? 0) * sin(11 * t)
    torso.position.y = pigeon ? -0.018 + 0.017 * Math.abs(hop) : loaded ? 0 : 0.023 * beat
    const dip = pigeon ? Math.min(1, Math.max(0, (-(state.tilt ?? 0) - 0.101) * 2.5)) : 0
    torso.rotation.x = pigeon ? -0.31 * (state.tilt ?? 0) : loaded ? 0 : 0.094 + 0.065 * sin(t * 4.16)
    head.node.rotation.y = loaded ? 0 : sin(t * 3.93) * 0.268
    head.node.position.set(0, 0.942 - 0.32 * dip, 0.224 + 0.359 * dip)
    head.node.rotation.x = pigeon ? -(state.tilt ?? 0) * 0.886 + 0.669 * dip : 0
    head.node.rotation.z = flying ? 0.091 * sin(t * 3.82) * f : 0.051 * hop
    for (let j = 0; j < 2; j++) {
      const s = j === 0 ? -1 : 1
      wings[j].rotation.set(
        -0.102 * beat,
        s * (flying ? 0.018 : 0.921),
        s * (flying ? 0.264 + beat * 0.823 : -0.301),
      )
    }
  }
  return { root, pose, effects }
}

export function gargoyle(parent) {
  const root = group(parent)
  const b = new Craft(root)
  const stone = 0x8996a3,
    patina = 0x506273
  const mid = form('gargoyle', [
    [0.064, 0.02, 0.061],
    [0.117, 0.321, 0.31],
    [0.417, 0.256, 0.219],
    [0.632, 0.34, 0.291],
    [0.828, 0.289, 0.246],
    [0.902, 0.013, 0.008],
  ])
  b.put(mid, stone, 0, 0, 0, 1, 1, 1, 0, 'stone')
  b.ball(stone, 0, 0.954, 0.034, 0.828, 0.658, 0.693, 0, 'stone')
  b.ball(patina, 0, 0.739, 0.274, 0.571, 0.249, 0.29, 0, 'stone')
  b.ball(ink, 0, 0.739, 0.359, 0.353, 0.142, 0.171)
  b.put('ring', patina, 0, 0.737, 0.454, 0.249, 0.146, 0.436, 0, 'bronze')
  b.ball(0x243b51, 0, 0.732, 0.459, 0.203, 0.108, 0.059)
  const eyes = []
  for (const s of [-1, 1]) {
    eyes.push(halo(root, s * 0.171, 1.017, 0.431, 0xff682d, 0.316, 0.311))
    for (let i = 0; i < 5; i++) {
      const q = i / 4
      b.ball(
        i % 2 ? stone : patina,
        s * (0.291 + 0.171 * q),
        0.968 - 0.244 * q,
        0.221 - 0.053 * q,
        0.096,
        0.156,
        0.113,
        [0, 0, s * 0.381],
        'stone',
      )
    }
  }
  pair(b, 0.163, 0.995, 0.338, 1.138, 1.21, 0xff6421, patina)
  for (const s of [-1, 1]) {
    const horn = asset('gargoyle-horn-' + s, () =>
      sweep(
        [
          [0, 0, 0],
          [s * 0.146, 0.159, -0.059],
          [s * 0.158, 0.337, -0.126],
          [s * 0.139, 0.394, -0.104],
        ],
        (t) => 0.105 * (1 - t * t) + 0.002,
        13,
        9,
      ),
    )
    b.put(horn, patina, s * 0.243, 1.109, 0, 1, 1, 1, 0, 'stone')
    b.put('sprig', ivory, s * 0.114, 0.754, 0.422, 0.046, 0.109, 0.067, [PI, 0, 0])
    b.ball(patina, s * 0.128, 0.883, 0.33, 0.303, 0.201, 0.288)
    b.ball(0x172637, s * 0.091, 0.919, 0.454, 0.049, 0.037, 0.041)
    b.ball(stone, s * 0.287, 0.312, 0.127, 0.237, 0.524, 0.227, [0, 0, s * 0.128], 'stone')
    b.ball(patina, s * 0.289, 0.139, 0.22, 0.276, 0.194, 0.44, 0, 'stone')
    for (let i = -1; i < 2; i++) b.ball(stone, s * 0.292 + 0.066 * i, 0.087, 0.421, 0.074, 0.082, 0.126)
    const wing = b.at(s * 0.245, 0.617, -0.047, -s * 0.55)
    for (let i = 0; i < 4; i++)
      wing.ball(
        i % 2 ? stone : patina,
        s * (0.226 + 0.106 * i),
        0.074 + 0.128 * i,
        -0.18,
        0.836,
        0.091 + 0.058 * i,
        0.192,
        [0.16, 0, s * (0.172 + i * 0.191)],
        'stone',
      )
  }
  b.bake()
  return {
    root,
    effects: stream(parent),
    pose(t, e) {
      b.node.rotation.x = -(e.tilt ?? 0)
      for (const eye of eyes) eye.material.opacity = (e.sense ?? 0) * (0.381 + 0.126 * sin(t * 10))
    },
  }
}
