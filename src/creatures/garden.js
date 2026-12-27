import * as T from 'three'
import { asset, Craft, geometry, halo, TAU, turned } from '../art/craft.js'
import { color, group, mesh, patch, standard, sweep, table, vec } from '../art/shape.js'
import { lights, springWind, masquerade } from './festival.js'
import { paper, panels, hoops } from '../play/parasol.js'
import { mapleLeaf } from '../art/momiji.js'
import { brass, glint } from '../art/props.js'
import { eye, form, ink, ivory, line, lip, mint, pair, saffron, pulse } from './common.js'

const { sin, cos, PI } = Math

export function tanuki(parent, decoy = false) {
  const root = group(parent)
  const b = new Craft(root)
  const tan = 0xa6643f,
    dark = 0x49303a,
    sand = 0xe6b07d
  const cheeks = form('tanuki-head', [
    [0.672, 0.002, 0.001],
    [0.747, 0.272, 0.252],
    [0.894, 0.491, 0.361],
    [1.052, 0.453, 0.374],
    [1.227, 0.307, 0.251],
    [1.302, 0.008, 0.003],
  ])
  const body = form('tanuki', [
    [0.076, 0.004, 0.002],
    [0.117, 0.321, 0.3],
    [0.322, 0.419, 0.371],
    [0.551, 0.375, 0.327],
    [0.741, 0.291, 0.258],
    [0.839, 0.038, 0.028],
  ])
  b.put(body, tan, 0, 0, 0, 1, 1, 1, 0, 'velvet')
  b.ball(sand, 0, 0.427, 0.212, 0.612, 0.621, 0.356, 0, 'velvet')
  b.put(cheeks, tan, 0, 0, 0, 1, 1, 1, 0, 'velvet')
  b.ball(ivory, 0, 0.898, 0.241, 0.834, 0.321, 0.281, 0, 'velvet')
  const legs = []
  for (const s of [-1, 1]) {
    b.ball(dark, 0.321 * s, 1.204, -0.061, 0.309, 0.327, 0.218, [0, 0, -s * 0.511], 'velvet')
    b.ball(sand, 0.324 * s, 1.215, 0.024, 0.185, 0.193, 0.083)
    b.ball(dark, 0.196 * s, 0.996, 0.305, 0.425, 0.221, 0.162, [0, 0, s * 0.14], 'velvet')
    eye(b, 0.181 * s, 0.993, 0.384, 0.811, s, -0.861, mint, dark)
    b.ball(dark, 0.352 * s, 0.467, 0.157, 0.188, 0.439, 0.206, [-0.213, 0, s * 0.281], 'velvet')
    const foot = new Craft(root, 0.184 * s, 0.249, 0.037)
    foot.ball(dark, 0, -0.116, 0.01, 0.217, 0.279, 0.243)
    foot.ball(ink, 0, -0.186, 0.097, 0.192, 0.127, 0.267)
    legs.push(foot.bake())
  }
  b.ball(sand, 0, 0.909, 0.362, 0.312, 0.194, 0.182)
  b.ball(ink, 0, 0.933, 0.441, 0.136, 0.096, 0.073, 0, 'glaze')
  b.ball(ink, 0, 0.801, 0.387, 0.112, 0.127, 0.064)
  b.ball(0xeb6652, 0, 0.783, 0.434, 0.108, 0.073, 0.034)
  b.put('hoop', lip, 0, 0.733, 0.045, 0.838, 0.773, 0.911, [1.382, 0, 0], 'velvet')
  b.ball(saffron, 0, 0.622, 0.373, 0.163, 0.161, 0.147, 0, 'foil')
  b.bake()
  const hat = new Craft(root, 0, 1.275, 0)
  const straw = asset('straw-hat', () =>
    turned(
      [
        [0.001, -0.077],
        [0.648, -0.068],
        [0.642, -0.033],
        [0.153, 0.173],
        [0.093, 0.218],
        [0.001, 0.223],
      ],
      28,
    ),
  )
  hat.put(straw, 0xd4a048, 0, 0, 0, 1, 1, 1, 0, 'velvet')
  for (let j = 0; j < 4; j++)
    hat.put(
      'ring',
      j === 3 ? 0x467433 : 0xffcb6d,
      0,
      j * 0.061 - 0.053,
      0,
      1.284 - 0.281 * j,
      1.286 - 0.281 * j,
      0.291,
      [PI / 2, 0, 0],
    )
  const folded = asset('twin leaf', () =>
    standard(0xffffff, { vertexColors: true, side: T.DoubleSide, roughness: 0.822 }),
  )
  hat.put(
    mapleLeaf(),
    decoy ? 0xff3222 : 0x5ea926,
    -0.161,
    0.151,
    0.239,
    0.629,
    0.621,
    0.619,
    [0.329, -0.71, -0.09],
    folded,
  )
  hat.ball(saffron, 0, 0.233, 0, 0.155, 0.095, 0.154, 0, 'foil')
  hat.bake()
  const tail = new Craft(root, 0.142, 0.332, -0.234)
  for (let j = 0; j < 5; j++)
    tail.ball(
      j % 2 ? tan : dark,
      0.147 * j,
      0.131 * j + 0.026 * j * j,
      -0.113 * j,
      0.337,
      0.421,
      0.512,
      [0.279, 0.471, -0.417],
      'velvet',
    )
  tail.bake()
  tail.node.visible = !decoy
  const effects = decoy ? null : masquerade(parent, tanuki(parent, true))
  return {
    root,
    effects,
    pose(t, e) {
      const stride = (e.walk ?? 0) * sin(t * 9.163)
      const lift = e.raise ?? 0
      tail.node.rotation.x = 0.124 + 0.183 * cos(t * 4.11)
      tail.node.rotation.y = -0.419 + 0.236 * cos(t * 4.81)
      tail.node.rotation.z = -0.233 + 0.078 * sin(t * 5.037)
      hat.node.rotation.set(-0.11, 0.07, 0.133 + 0.066 * sin(t * 4.781) + lift * 0.716)
      legs.forEach((f, i) => (f.rotation.x = 0.694 * stride * (i ? 1 : -1)))
      b.node.position.y = 0.039 * Math.abs(stride)
      const crouch = Math.min(0, lift)
      b.node.scale.y = 1 + 0.746 * crouch
      hat.node.position.y = 1.275 + lift + b.node.position.y
    },
  }
}

export function tsukumogami(parent, umbrella) {
  const root = group(parent)
  const b = new Craft(root)
  const indigo = 0x433069,
    red = 0xb52135
  if (umbrella) {
    const canopy = asset('umbrella-dome', () => patch(panels, hoops, paper, false, true))
    const mat = asset('umbrella-linen', () => standard(red, { side: T.DoubleSide, roughness: 0.792 }))
    b.put(canopy, 0xffffff, 0, 0, 0, 1, 1, 1, 0, mat)
    b.put('pole', indigo, 0, 0.738, 0, 0.123, 1.328, 0.123)
    b.ball(saffron, 0, 1.264, 0, 0.183, 0.091, 0.183, 0, 'foil')
    for (let j = 0; j < 12; j++) {
      const points = []
      for (let k = hoops; k >= 0; k -= 2) {
        const [x, y, z] = paper(j / 12, k / hoops)
        points.push([x, y - 0.009, z])
      }
      line(b, 'spoke-' + j, j % 2 ? indigo : saffron, points, 0.014)
      b.ball(saffron, ...points[0], 0.073, 0.121, 0.073, 0, 'foil')
    }
    line(
      b,
      'brolly-grip',
      indigo,
      [
        [0, 0.312, 0],
        [0, 0.076, 0],
        [0.148, -0.037, 0],
        [0.296, 0.087, 0.033],
        [0.248, 0.146, 0.114],
      ],
      0.056,
    )
    eye(b, 0, 0.933, 0.665, 1.807, 0, 0.81, mint, ink)
    b.ball(ink, 0, 0.618, 0.749, 0.416, 0.252, 0.113)
    b.ball(0xff6a69, 0.09, 0.499, 0.818, 0.211, 0.436, 0.115, [-0.414, 0.489, 0.342])
  } else {
    const paper = asset('yokai-lantern', () =>
      turned(
        [
          [0.001, 0.17],
          [0.227, 0.178],
          [0.376, 0.289],
          [0.453, 0.582],
          [0.447, 0.806],
          [0.373, 1.043],
          [0.233, 1.16],
          [0.001, 1.171],
        ],
        28,
      ),
    )
    const ember = asset('lantern-fabric', () =>
      standard(0xff5417, { emissive: 0xff651a, emissiveIntensity: 0.71, roughness: 0.697 }),
    )
    b.put(paper, 0xffffff, 0, 0, 0, 1, 1, 1, 0, ember)
    for (let i = 0; i < 11; i++) {
      const d = 0.638 + 0.273 * sin((PI * i) / 10) ** 0.63
      b.put('coin', red, 0, 0.246 + i * 0.083, 0, d, 0.034, d)
    }
    for (const h of [0.176, 1.176]) b.put('pole', indigo, 0, h, 0, 0.521, 0.141, 0.523)
    b.put('hoop', brass, 0, 1.344, 0, 0.292, 0.292, 0.363, 0, 'foil')
    b.put('pot', lip, 0, 0.022, 0, 0.157, 0.329, 0.146)
    pair(b, 0.201, 0.834, 0.394, 1.174, 1.069, 0xffbb24)
    b.ball(ink, 0, 0.521, 0.404, 0.459, 0.262, 0.111)
    for (let j = -1; j < 2; j++)
      b.put('sprig', ivory, j * 0.134, 0.552, 0.473, 0.108, 0.131, 0.109, [PI, 0, 0])
    halo(root, 0, 0.643, 0.003, 0xff5729, 2.638, 0.571)
  }
  b.bake()
  const effects = umbrella ? springWind(parent) : lights(parent)
  return {
    root,
    effects,
    pose(t, e) {
      if (umbrella) {
        const spread = e.open ?? 0.86
        b.node.scale.set(spread, e.squash ?? 1, spread)
        const a = e.spring == null ? 1 - (e.watch ?? 0) : 0
        b.node.rotation.set(0.126 * a * sin(t * 3.26), 0.072 * a * cos(t * 3.12), 0.148 * a * sin(t * 4.733))
      } else {
        const a = e.wisps ? Math.max(0, 1 - e.wisps.age * 2.813) : 1
        b.node.rotation.set(0.103 * a * sin(t * 3.926), 0.193 * a * cos(t * 3.12), 0.131 * a * sin(t * 6.264))
        b.node.position.y = 0.083 * a * sin(t * 4.773)
      }
    },
  }
}

export { maneki } from './maneki.js'
