import * as T from 'three'
import { asset, Craft, geometry, halo, TAU } from '../art/craft.js'
import { group, mesh } from '../art/shape.js'
import { cream, berry, lacquer, gold, steel } from '../art/north.js'
import { form, ink, line, pair, windingKey } from './common.js'
import { shoes, stepShoes, drive } from './hooves.js'

const { sin, cos, PI } = Math
const teal = 0x5de6ef,
  red = 0xe9181e,
  green = 0x248067,
  bronze = 0xad5a27
const copper = 0xd9752a,
  rim = 0xffce68,
  white = 0xffedc4

function harness(b) {
  const jacket = b.at(0, 0.162, -0.061)
  for (let i = 0; i < 2; i++) {
    const z = -0.196 + 0.296 * i
    b.put('hoop', gold, 0, 0.016, z, 0.586, 0.703, 0.581, 0, 'foil')
    b.put('hoop', green, 0, 0.016, z + 0.034, 0.583, 0.709, 0.717, 0, 'glaze')
  }
  jacket.ball(green, 0, 0.126, 0.024, 0.422, 0.142, 0.348, 0, 'glaze')
  jacket.ball(gold, 0, 0.152, -0.019, 0.374, 0.114, 0.331, 0, 'foil')
  jacket.ball(lacquer, 0, 0.173, -0.019, 0.351, 0.119, 0.312, 0, 'glaze')
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const t = i * 0.161 + 0.761
      b.put(
        'berry',
        white,
        s * 0.211 * sin(t),
        0.262 * cos(t) + 0.048,
        0.309 - i * 0.026,
        0.057,
        0.058,
        0.068,
      )
      b.put('berry', rim, s * 0.231 * sin(t), 0.304 * cos(t) + 0.017, -0.266, 0.034, 0.033, 0.031, 0, 'foil')
    }
    b.ball(cream, s * 0.123, -0.008, -0.44, 0.169, 0.261, 0.183, [-0.39, 0, s * 0.14], 'glaze')
  }
}

function skull(neck) {
  const head = new Craft(neck, 0, 0.477, 0.132)
  head.ball(copper, 0, 0.011, 0.013, 0.591, 0.566, 0.558, 0, 'glaze')
  head.ball(cream, 0, -0.093, 0.204, 0.443, 0.319, 0.386, 0, 'glaze')
  for (const s of [-1, 1]) {
    head.ball(copper, s * 0.273, 0.143, 0.001, 0.369, 0.171, 0.133, [-0.131, 0, s * 0.461], 'glaze')
    head.ball(0xeb7762, s * 0.304, 0.151, 0.049, 0.223, 0.101, 0.091, [0.111, 0, s * 0.443], 'glaze')
    head.ball(white, s * 0.135, 0.074, 0.213, 0.231, 0.251, 0.13, [0.07, s * 0.138, 0], 'glaze')
    head.ball(0xf4795a, s * 0.211, -0.037, 0.195, 0.117, 0.075, 0.068, [0, s * 0.513, 0])
    head.put('berry', white, s * 0.053, 0.204, 0.198, 0.061, 0.041, 0.068, [0, 0, s * 0.671])
    line(
      head,
      'brass antler/' + s,
      gold,
      [
        [0.128 * s, 0.184, 0],
        [0.176 * s, 0.349, -0.036],
        [0.339 * s, 0.432, -0.084],
        [0.454 * s, 0.604, -0.014],
        [s * 0.431, 0.706, 0.031],
      ],
      (t) => 0.064 - 0.043 * t,
      'foil',
      22,
    )
    line(
      head,
      'lower prong/' + s,
      gold,
      [
        [s * 0.302, 0.411, -0.073],
        [s * 0.251, 0.551, -0.086],
        [s * 0.312, 0.631, -0.117],
      ],
      (t) => 0.043 - 0.024 * t,
      'foil',
    )
    line(
      head,
      'top prong/' + s,
      gold,
      [
        [s * 0.409, 0.52, -0.054],
        [s * 0.536, 0.554, -0.071],
        [s * 0.597, 0.624, -0.057],
      ],
      (t) => 0.038 - 0.022 * t,
      'foil',
    )
    for (const [x, y, z] of [
      [0.431, 0.706, 0.031],
      [0.312, 0.631, -0.117],
      [0.597, 0.624, -0.057],
    ]) {
      head.put('berry', rim, s * x, y, z, 0.061, 0.066, 0.059, 0, 'foil')
    }
    for (let j = 0; j < 3; j++) {
      head.put(
        'berry',
        ink,
        s * (0.063 + 0.041 * j),
        -0.079 - 0.013 * (j % 2),
        0.384 - 0.021 * j,
        0.014,
        0.017,
        0.024,
      )
    }
  }
  head.ball(cream, 0, 0.207, 0.158, 0.061, 0.097, 0.117)
  pair(head, 0.131, 0.079, 0.257, 0.773, 0.731, teal, 0x522232)
  head.ball(0x67172d, 0, -0.043, 0.392, 0.236, 0.192, 0.171, 0, 'foil')
  head.ball(red, 0, -0.041, 0.411, 0.226, 0.173, 0.172, 0, 'glaze')
  head.ball(0xffaf9f, -0.044, -0.001, 0.475, 0.06, 0.036, 0.034, 0, 'bulb')
  line(
    head,
    'deer grin',
    ink,
    [
      [-0.093, -0.159, 0.36],
      [0, -0.184, 0.359],
      [0.09, -0.151, 0.36],
    ],
    0.01,
  )
  const glow = halo(head.node, 0, -0.038, 0.534, 0xff3d1a, 0.657, 0.67)
  return { head: head.bake(), glow }
}

function dashMarks(parent) {
  const g = group(parent)
  const r = new T.MeshBasicMaterial({
    color: 0xfd2423,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    toneMapped: false,
  })
  const glow = mesh(g, geometry('paper'), r, 0, 0, 0.5)
  glow.scale.set(0.921, 1, 1)
  glow.rotation.x = -PI / 2
  const b = new Craft(g)
  for (let i = 0; i < 4; i++) {
    for (const d of [-1, 1])
      b.bar(0xffec94, 0.137 * d, 0, 0.133 + i * 0.221, 0.274, 0.007, 0.023, [0, d * 0.237, 0], 'bulb')
  }
  b.bake()
  return (time, e, on) => {
    const q = e.lane
    g.visible = !!(on && !e.dead && q?.rush && q.age < q.warn)
    if (!g.visible) return
    g.position.set(e.x, e.y + 0.056, e.z)
    g.rotation.y = q.yaw
    g.scale.z = q.length
    r.opacity = 0.331 + 0.172 * sin(time * 31.194) + (0.191 * q.age) / q.warn
    b.node.position.z = 0.07 * sin(q.age * 19.42)
  }
}

export function reindeer(parent) {
  const root = group(parent),
    body = group(root)
  const b = new Craft(body)
  const shell = form('deer', [
    [-0.461, 0.008, 0.01],
    [-0.377, 0.204, 0.239],
    [-0.089, 0.247, 0.25],
    [0.114, 0.219, 0.227],
    [0.313, 0.214, 0.248],
    [0.39, 0.187, 0.134],
    [0.46, 0.01, 0.006],
  ])
  b.put(shell, bronze, 0, 0, 0, 1.076, 1.282, 1.318, [PI / 2, 0, 0], 'glaze')
  b.put('berry', cream, 0, 0.202, -0.532, 0.18, 0.166, 0.286, [0.496, 0, 0])
  b.ball(bronze, 0, 0.033, 0.305, 0.459, 0.591, 0.301, 0.188, 'glaze')
  harness(b)
  b.bake()
  const neck = new Craft(body, 0, 0.133, 0.322)
  neck.put('pot', bronze, 0, 0.173, 0.027, 0.296, 0.533, 0.281, [0.214, 0, PI], 'bronze')
  neck.put('pole', lacquer, 0, 0.282, 0.066, 0.358, 0.122, 0.346, [0.216, 0, 0], 'velvet')
  for (const d of [-1, 1])
    neck.put(
      'hoop',
      gold,
      0,
      0.282 + d * 0.051,
      0.06 + d * 0.015,
      0.368,
      0.344,
      0.563,
      [PI * 0.5 + 0.216, 0, 0],
      'foil',
    )
  neck.ball(gold, 0, 0.211, 0.242, 0.161, 0.173, 0.172, 0, 'foil')
  neck.put('berry', ink, 0, 0.193, 0.324, 0.056, 0.046, 0.017)
  neck.bake()
  const { head, glow } = skull(neck.node)
  const legs = shoes(root)
  const gearTrain = drive(body)
  const key = windingKey(body, gold)
  key.position.set(0.079, 0.193, -0.127)
  key.rotation.set(0.216, -PI / 2, 0, 'YXZ')
  return {
    root,
    effects: dashMarks(parent),
    pose(t, e) {
      root.scale.multiplyScalar(0.954)
      const phase = (e.distance / 0.819) * TAU
      const bob = 0.019 * e.gallop * cos(phase * 2) - 0.058 * e.brace + 0.027 * e.brake
      const height = (body.position.y = 0.534 + bob)
      key.rotation.z = t * 0.747 + phase - 0.57 * e.brace + 3.46 * e.scrape
      gearTrain(key.rotation.z)
      neck.node.rotation.x =
        0.066 * sin(t * 4.2) + 0.793 * e.brace - 0.36 * e.brake + 0.062 * e.gallop * sin(phase * 2)
      head.rotation.x = 0.034 * sin(8 * t) - 0.471 * e.brace
      head.rotation.z = 0.137 * cos(t * 4.56) - 0.139 * e.brace
      head.rotation.y = 0.172 * sin(t * 2.293) * (1 - e.brace)
      glow.material.opacity = 0.193 + 0.591 * e.brace + 0.117 * cos(6.11 * t)
      stepShoes(legs, e, height)
    },
  }
}
