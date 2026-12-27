import * as T from 'three'
import { asset, Craft, TAU, halo } from './craft.js'
import { glassFound, starFound } from '../play/inlay.js'

const { sin, cos, PI } = Math
const white = 0xffefb8,
  rim = 0xe6a43b,
  dark = 0x203645
const forward = [PI / 2, 0, 0]
export const panes = [
  [0x11858f, 0x70fbec, 0xffd973, 0xf5784b],
  [0x154590, 0x3db0df, 0xffd55b, 0xff722c],
  [0xc53537, 0xff9d79, 0xffdc83, 0x97497a],
  [0x35467a, 0x7affda, 0xa0e7ff, 0x9489fc],
]

const shape = (name, draw) =>
  asset('vitreous-' + name, () => {
    const path = new T.Shape()
    draw(path)
    return new T.ExtrudeGeometry(path, { depth: 0.038, curveSegments: 5, bevelEnabled: false })
  })
const starShape = () =>
  shape('star', (p) => {
    for (let i = 0; i < 10; i++) {
      const a = (TAU * i) / 10,
        r = i % 2 ? 0.245 : 0.501
      p[i ? 'lineTo' : 'moveTo'](r * sin(a), r * cos(a))
    }
    p.closePath()
  })
export function star(b, x, y, z, s, lit = true) {
  b.put(starShape(), lit ? 0xd37416 : dark, x, y, z, s, s, s * 2.71, 0, 'foil')
  b.put(
    starShape(),
    lit ? 0xffde51 : 0x355167,
    x,
    y,
    z + 0.092 * s,
    0.764 * s,
    0.764 * s,
    0.57 * s,
    0,
    lit ? 'bulb' : 'paint',
    false,
  )
}

// Petals formed from two lancet arches, bordered by a copper lattice.
export function rose(b, id, awake = true, adorn = false) {
  const [trim, sea, sun, fruit] = awake ? panes[id] : [0x243849, 0x4c6978, 0x587584, 0x384c54]
  const lead = awake ? rim : 0x9f8461
  const enamel = awake ? 'bulb' : 'paint'
  const pane = shape('lancet', (p) => {
    p.moveTo(0, 0.153)
    p.bezierCurveTo(-0.26, 0.381, -0.154, 0.704, 0, 0.772)
    p.bezierCurveTo(0.154, 0.704, 0.26, 0.381, 0, 0.153)
    p.closePath()
  })
  b.put('coin', dark, 0, 0, 0, 2, 0.157, 2, forward)
  b.put('coin', trim, 0, 0, 0.077, 1.874, 0.048, 1.874, forward, enamel)
  for (const [d, c] of [
    [2.093, lead],
    [1.928, dark],
    [1.697, lead],
  ]) {
    b.put('ring', c, 0, 0, 0.122, d, d, d * 0.97, 0, 'foil')
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    b.put(pane, dark, 0, 0, 0.106, 0.931, 1.047, 1, [0, 0, -a], 'paint', false)
    b.put(
      pane,
      i % 2 ? sea : i % 4 ? fruit : sun,
      0,
      0.018 * cos(a),
      0.149,
      0.793,
      0.942,
      0.67,
      [0, 0, -a],
      enamel,
      false,
    )
    b.put('berry', white, 0.872 * sin(a), 0.872 * cos(a), 0.166, 0.077, 0.077, 0.083, 0, enamel, false)
    b.put(
      'berry',
      lead,
      0.647 * sin(a),
      0.647 * cos(a),
      0.181,
      0.065,
      0.092,
      0.063,
      [0, 0, -a],
      'foil',
      false,
    )
  }
  b.put('coin', lead, 0, 0, 0.194, 0.613, 0.061, 0.613, forward, 'foil')
  b.put('coin', dark, 0, 0, 0.23, 0.493, 0.033, 0.493, forward)
  if (adorn) star(b, 0, 0, 0.261, 0.456, true)
  else {
    b.ball(sun, 0, -0.077, 0.267, 0.233, 0.173, 0.102, 0, enamel)
    for (let i = 0; i < 4; i++) {
      const angle = (i - 1.5) * 0.775
      b.ball(
        sun,
        0.171 * sin(angle),
        -0.007 + 0.161 * cos(angle),
        0.259,
        0.071,
        0.11,
        0.08,
        [0, 0, -angle * 0.61],
        enamel,
      )
    }
  }
}

export function giltDoor(b, id, done = false, special = false) {
  const plinth = panes[id]
  const outer = b.at(0, 0, -0.891)
  for (const x of [-1, 1]) {
    outer.put('pole', dark, x * 1.317, 0.733, 0, 0.229, 1.565, 0.229)
    outer.put('coin', rim, x * 1.317, 0.201, 0, 0.387, 0.374, 0.387, 0, 'foil')
    outer.ball(white, x * 1.317, 1.521, 0, 0.311, 0.311, 0.311, 0, 'bulb')
    outer.post(rim, [x * 1.317, 1.31, 0], [x * 0.741, 2.38, 0], 0.126, 'foil')
  }
  outer.bar(dark, 0, 0.137, 0, 2.71, 0.271, 1.17)
  outer.bar(rim, 0, 0.334, -0.112, 2.44, 0.14, 0.735, 0, 'foil')
  const core = outer.at(0, 1.546, 0, 0, 1.212)
  rose(core, id, true, done || special)
  const flare = halo(b.node, 0, 1.573, -0.49, plinth[1], 3.54, 0.257)
  const flecks = new Craft(b.node, 0, 1.54, -0.728)
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.382) * TAU) / 12
    const h = i % 3 ? 0.13 : 0.24
    flecks.put(
      'slab',
      i % 3 ? plinth[2] : plinth[1],
      1.479 * sin(a),
      1.479 * cos(a),
      0.067,
      h * 0.663,
      h,
      0.084,
      [0, 0, -a + 0.763],
      'bulb',
      false,
    )
  }
  const fan = flecks.bake()
  return (t) => {
    fan.rotation.z = 0.297 * t
    flare.material.opacity = 0.152 + 0.168 * (1 + sin(2.46 * t))
  }
}
export function sideFrame(b, f, stage) {
  const id = stage.id
  const { w, d } = f
  const tint = panes[id]
  b.box(dark, 0, -0.442, 0, w, 0.66, d)
  b.box(tint[0], 0, -0.13, 0, w, 0.253, d)
  for (const s of [-1, 1]) {
    b.bar(rim, s * (w / 2 - 0.078), -0.076, 0, 0.157, 0.182, d, 0, 'foil')
    b.bar(rim, 0, -0.076, s * (d / 2 - 0.074), w, 0.182, 0.148, 0, 'foil')
    for (let i = 0; i < 7; i++)
      b.put(
        'slab',
        i % 2 ? tint[1] : tint[2],
        0.425 * (i - 3),
        -0.441,
        (s * d) / 2,
        0.281,
        0.281,
        0.054,
        [0, 0, 0.785],
        'bulb',
        false,
      )
  }
  b.put('ring', rim, 0, 0.004, 0.813, 1.619, 1.619, 0.369, forward, 'foil')
  return giltDoor(b, id, glassFound(stage.w), starFound(stage.w))
}

// Set each glass pane into its own frame, opposite the little bell.
export function cutGlass(parent, portals, profile) {
  const b = new Craft(parent)
  for (const [i, w] of profile.data.worlds.entries()) {
    if (!glassFound(w)) continue
    const x = portals[i].x - 1.161
    b.post(rim, [x, 3.396, -6.5], [x, 3.396, -6.116], 0.091, 'foil')
    rose(b.at(x, 3.411, -6.176, 0, 0.364), i, true, starFound(w))
  }
  b.bake()
}
