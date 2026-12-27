import * as T from 'three'
import { asset, Craft, halo, TAU } from '../art/craft.js'
import { color, group, lerp, mesh, patch, sat, smooth, standard, sweep, vec } from '../art/shape.js'
import { cloud } from '../world/press.js'
import { impactTime } from '../play/press.js'
import { form, line } from './common.js'
import { linen, winding, swathe, liveStrip, wrappings } from './linen.js'
import { nemes, treasures } from './regalia.js'
const { sin, cos, abs, PI, max, min, pow } = Math
const black = 0x1d172b,
  gold = 0xffb636,
  bright = 0xffdc7a,
  glass = 0x0fbfc4,
  shadow = 0xd4ac84
const axis = vec(0, 0, 1)

function stare(parent, s) {
  const obj = group(parent, 0.148 * s, 0.074, 0.331)
  obj.rotation.y = s * 0.357
  const g = asset('Luminous kheper eyes ' + s, () =>
    patch(
      22,
      9,
      (u, v) => {
        const height = sin(u * PI)
        const x = (u - 0.5) * 0.216
        const c = color(0x71fff2).lerp(color(0xd0ffff), v * 0.579)
        return [
          s * x,
          (v - 0.874) * 0.089 * height ** 0.584,
          0.017 * sin(v * PI) * height - 0.016 * (u - 0.5) ** 2,
          c,
        ]
      },
      s < 0,
    ),
  )
  const eye = mesh(
    obj,
    g,
    asset('Teal fire', () => new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })),
  )
  eye.castShadow = eye.receiveShadow = false
  const lamp = halo(obj, 0, -0.013, 0.028, 0x14efde, 0.266, 0.534)
  return (t, weak, attack) => {
    const blink = smooth(1 - abs((t % 3.961) - 1.947) * 9.41)
    obj.rotation.z = s * (0.223 + attack * 0.14 - weak * 0.454)
    obj.scale.y = max(0.034, (1 - blink) * (1 + 0.451 * weak))
    lamp.material.opacity = 0.583 + 0.163 * attack
  }
}

function crown(parent) {
  const head = group(parent, 0, 1.396, 0.023)
  const b = new Craft(head)
  b.ball(black, 0, 0.03, 0, 0.813, 0.731, 0.686, 0, 'velvet')
  b.ball(0x293461, 0, 0.106, -0.083, 0.912, 0.712, 0.759)
  for (let j = 0; j < 7; j++) {
    const a = (j - 3) * 0.361
    const path = Array.from({ length: 15 }, (_, k) => {
      const u = k / 14,
        t = u * 1.194 - 0.328
      return [
        0.373 * sin(a) * (1 - 0.447 * u),
        0.284 - 0.813 * u + 0.071 * abs(sin(a)),
        -0.134 - 0.376 * cos(a * 0.811) * cos(t),
      ]
    })
    line(b, 'Nemes fold ' + j, j % 2 ? 0x284089 : gold, path, (v) => 0.079 - 0.04 * v, 'foil', 18)
  }
  b.put('pole', gold, 0, -0.479, -0.373, 0.443, 0.071, 0.148, 0, 'foil')
  b.bake()
  nemes(head)
  const eyes = [stare(head, -1), stare(head, 1)]
  // Bent layers leave a deep recess in which only the eyes are visible.
  winding(head, 46, (u, v) => {
    const a = TAU * v
    const k = sin(u * PI) * 0.012
    return [(0.409 + k) * sin(a), 0.111 + 0.158 * u + 0.041 * sin(a) ** 2, (0.362 + k) * cos(a) + 0.002]
  })
  swathe(head, 0, -0.156, 0.009, 0.392, 0.311, 0.346, 3.713, 0.034, 1.414)
  for (const s of [-1, 1]) {
    winding(head, 39, (u, v) => {
      const a = (v - 0.5) * 3.613
      const width = 0.343 + 0.012 * sin(PI * u)
      const h = -0.119 - 0.098 * u + 0.096 * cos(a - 0.653 * s)
      return [s * 0.392 * sin(a), h, width * cos(a) + 0.046 + (s === 1 ? 0.018 : 0)]
    })
  }
  return (t, b, open, pose) => {
    const idle = sin(t * 3.23)
    const weak = Number(b.weak)
    const shake = sin(21 * t) * Number(b.phase === 'unwind')
    head.rotation.set(
      0.021 + 0.075 * open - 0.171 * pose + 0.064 * idle + 0.084 * shake,
      0.038 * idle,
      0.031 * idle - 0.076 * weak + 0.041 * shake,
      'YXZ',
    )
    head.position.y = 1.414 + 0.012 * idle + 0.037 * pose - 0.034 * weak
    for (const eye of eyes) eye(t, weak, open)
  }
}

function arm(parent, s) {
  const shoulder = group(parent, s * 0.406, 1.015, 0.026)
  const elbow = group(parent)
  const upLen = 0.379,
    lowLen = 0.445
  const upper = new Craft(shoulder)
  upper.ball(shadow, 0, 0, 0, 0.316, 0.311, 0.319)
  upper.ball(shadow, 0, 0, 0.176, 0.283, 0.277, 0.488)
  const fore = new Craft(elbow)
  fore.ball(shadow, 0, 0, 0, 0.266, 0.267, 0.265)
  fore.ball(shadow, 0, 0, 0.184, 0.259, 0.246, 0.561)
  upper.bake()
  const band = (p, r, len, turns) =>
    winding(p, 76, (u, v) => {
      const a = v * turns * TAU
      const f = r + 0.009 * sin(u * PI) - 0.019 * v
      return [
        f * sin(a),
        f * cos(a),
        len * (v - 0.5) + (u - 0.5) * 0.144 + (p === elbow ? 0.131 : 0.177) + 0.012 * cos(a + 0.221),
      ]
    })
  band(shoulder, 0.161, upLen, 3.457)
  band(elbow, 0.15, lowLen * 0.81, 3.673)
  for (const [z, r] of [
    [0.301, 0.318],
    [0.384, 0.297],
    [0.313, 0.329],
    [0.369, 0.32],
  ]) {
    fore.put(
      'coin',
      z < 0.308 ? 0xcc7422 : gold,
      0,
      0,
      z,
      r,
      z === 0.301 ? 0.155 : 0.018,
      r,
      [PI / 2, 0, 0],
      'foil',
    )
  }
  fore.ball(bright, 0, 0.153, 0.34, 0.101, 0.038, 0.112, 0, 'foil')
  fore.ball(glass, 0, 0.173, 0.34, 0.068, 0.038, 0.081, 0, 'glaze')
  fore.ball(0xe4c597, 0, 0, 0.493, 0.228, 0.209, 0.262)
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 0.067
    const z = 0.572 + 0.026 * sin(j * PI * 0.5)
    fore.ball(linen, x, -0.021, z, 0.081, 0.099, 0.149, [0.163, s * 0.071, 0])
    fore.ball(0xd5a97d, x, -0.058, z + 0.031, 0.069, 0.061, 0.084)
  }
  fore.ball(linen, -s * 0.104, 0.074, 0.521, 0.092, 0.1, 0.152, [0.32, s * 0.142, 0.082])
  fore.bake()
  const hi = vec(),
    lo = vec(),
    target = vec()
  return (t, open, wind, weak, release) => {
    const drift = 0.062 * sin(3.616 * t + s)
    hi.set(s * 0.214, -0.592 + drift, 0.92)
      .normalize()
      .lerp(target.set(0.489 * s, -0.476 + wind * 0.728 + drift, 0.843), open)
      .lerp(target.set(0.559 * s, -0.816, 0.219), weak)
      .lerp(target.set(s, 0.144 + drift, 0.235), release)
      .normalize()
    shoulder.quaternion.setFromUnitVectors(axis, hi)
    elbow.position.copy(shoulder.position).addScaledVector(hi, upLen)
    lo.set(-s, 0.27 + 0.128 * s + drift, 0.36)
      .normalize()
      .lerp(target.set(-s * 0.219, 0.223 + wind * 0.652 + drift, 0.946), open)
      .lerp(target.set(-0.217 * s, -0.82, 0.357), weak)
      .lerp(target.set(s, 0.286 + drift, 0.416), release)
      .normalize()
    elbow.quaternion.setFromUnitVectors(axis, lo)
  }
}

function foot(parent, s) {
  const leg = group(parent, s * 0.194, 0.472, -0.028)
  const b = new Craft(leg)
  b.ball(shadow, 0, -0.174, 0, 0.301, 0.538, 0.314)
  swathe(leg, 0, -0.183, 0, 0.153, 0.391, 0.163, 4.87, 0.031, s * 1.181)
  b.put('coin', gold, 0, -0.289, 0, 0.321, 0.068, 0.339, 0, 'foil')
  b.put('coin', bright, 0, -0.27, 0, 0.33, 0.017, 0.347, 0, 'foil')
  b.ball(shadow, 0, -0.377, 0.08, 0.314, 0.184, 0.508, 0, 'velvet')
  b.ball(linen, 0, -0.392, 0.163, 0.327, 0.153, 0.379, [0, 0.15 * s, 0], 'velvet')
  winding(leg, 93, (u, v) => {
    const a = TAU * 3.1 * v
    const f = 0.16 + 0.008 * sin(u * PI) - 0.063 * v ** 4
    return [
      0.011 * s + f * sin(a),
      -0.374 + 0.527 * f * cos(a),
      0.021 + 0.269 * v + 0.118 * (u - v) + 0.015 * s * sin(a),
    ]
  })
  b.bake()
  return (t, charge, strain) => {
    const high = charge * 0.32 + strain * 0.38
    leg.rotation.set(-high * s, 0.181 * s, s * (0.098 + strain * 0.266), 'YXZ')
    leg.position.y = 0.472 + 0.011 * high
  }
}
export function pharaoh(scene) {
  const root = group(scene)
  const pillar = group(root)
  const body = new Craft(pillar)
  const ribs = form('Pharaoh alabaster', [
    [0.348, 0.149, 0.136],
    [0.539, 0.319, 0.254],
    [0.777, 0.359, 0.291],
    [1, 0.347, 0.274],
    [1.188, 0.264, 0.17],
    [1.276, 0.091, 0.119],
  ])
  body.put(ribs, 0x201e41, 0, 0, 0, 1, 1, 1)
  body.bake()
  const reveal = treasures(pillar)
  const coat = wrappings(pillar)
  const face = crown(pillar)
  const shoulders = [arm(pillar, 1), arm(pillar, -1)]
  const legs = [foot(root, 1), foot(root, -1)]
  const tail = liveStrip(scene, pillar)
  const dust = group(scene)
  const beat = cloud(dust)
  const effects = (b, t, p, cat) => {
    tail.update(b, t, p, cat)
    dust.visible = b.weak && b.time < 1.081 && !b.rope?.held
    if (dust.visible) {
      dust.position.set(b.x, b.base, b.z)
      beat(impactTime + b.time)
    }
  }
  function pose(t, b) {
    const u = b.time / b.duration
    const warn = b.phase === 'warn',
      charge = b.phase === 'charge'
    const open = warn ? smooth(u / 0.524) : charge ? 1 : b.weak ? 1 - smooth(b.time / 0.388) : 0
    const cast = warn ? smooth((u - 0.268) / 0.636) : charge ? 1 - smooth(u / 0.957) : 0
    const weak = b.weak ? smooth(b.time / 0.332) : b.phase === 'unwind' ? 1 - smooth(u / 0.187) : 0
    const lift = b.phase === 'unwind' ? smooth(u / 0.31) * (1 - smooth((u - 0.693) / 0.307)) : 0
    const sink = warn ? 0.096 * sin(u * PI) : charge ? -0.022 * sin(PI * u) : 0.037 * weak
    pillar.position.y = 0.014 * sin(t * 3.23) - sink
    pillar.rotation.x = 0.021 * sin(t * 2.176) + 0.073 * open - 0.031 * lift
    reveal(b)
    face(t, b, open, cast)
    coat(b)
    for (const f of shoulders) f(t, open, cast, weak, lift)
    for (const f of legs) f(t, charge ? sin(u * PI) : 0, lift)
  }
  return { root, pose, effects, tail }
}
