import * as T from 'three'
import { Craft, asset, geometry, halo, softSpot, TAU } from './craft.js'
import { group, mesh, color, vec, sweep } from './shape.js'
import { cream, steel, gold, needle, berry } from './north.js'
const { sin, cos, PI, max, exp, abs } = Math
const black = 0x19142a,
  enamel = 0x11a3a5,
  edge = 0x11615f,
  red = 0xe42932,
  lamp = 0x59fbff
const cross = [0, 0, PI / 2],
  flat = [PI / 2, 0, 0]
const chime = 0xffb929,
  bronze = 0xad5424

function shell(b) {
  const a = b.at(0, 0, 0)
  // A hinged tin with a brass catch, folding leather handles and louvres.
  a.box(edge, 0, 0.022, 0, 0.749, 0.151, 0.647, 0, 'glaze', 'cushion')
  a.box(gold, 0, 0.081, 0, 0.793, 0.054, 0.678, 0, 'foil')
  a.box(enamel, 0, 0.312, 0, 0.757, 0.471, 0.631, 0, 'glaze', 'cushion')
  a.bar(cream, 0, 0.349, 0, 0.766, 0.132, 0.634, 0, 'glaze')
  a.box(black, 0, 0.453, 0, 0.778, 0.131, 0.654, 0, 'glaze', 'cushion')
  a.box(cream, 0, 0.547, 0, 0.782, 0.167, 0.671, 0, 'glaze', 'cushion')
  a.box(berry, 0, 0.572, 0, 0.797, 0.066, 0.684, 0, 'glaze', 'cushion')
  a.box(gold, 0, 0.634, 0, 0.269, 0.047, 0.224, 0, 'foil')
  a.box(bronze, 0, 0.663, 0, 0.091, 0.022, 0.104, 0, 'bronze')
  a.box(black, 0, 0.316, 0.329, 0.691, 0.332, 0.163, 0, 'glaze', 'cushion')
  a.box(0x235269, 0, 0.336, 0.36, 0.621, 0.293, 0.123, 0, 'glaze', 'cushion')
  a.box(black, 0, 0.326, 0.383, 0.592, 0.256, 0.099, 0, 'glaze', 'cushion')
  a.put('pole', gold, 0, 0.098, 0.354, 0.096, 0.033, 0.096, flat, 'foil')
  // Two earmuffs swivel with the case.
  for (const s of [-1, 1]) {
    a.put('coin', black, 0.396 * s, 0.333, 0, 0.327, 0.143, 0.327, cross, 'bronze')
    a.put('coin', chime, 0.437 * s, 0.333, 0, 0.281, 0.119, 0.282, cross, 'foil')
    a.put('coin', red, 0.472 * s, 0.333, 0, 0.243, 0.071, 0.241, cross, 'glaze')
    a.put('coin', gold, 0.507 * s, 0.333, 0, 0.089, 0.021, 0.089, cross, 'foil')
    const handle = asset('toy handle ' + s, () =>
      sweep(
        [
          [0, 0, 0],
          [0.041 * s, 0.037, 0],
          [0.037 * s, 0.152, -0.027],
          [0.013 * s, 0.21, -0.19],
          [-0.021 * s, 0.191, -0.262],
        ],
        0.019,
        15,
        7,
      ),
    )
    a.put(handle, steel, 0.361 * s, 0.392, 0.177, 1, 1, 1, 0, 'bronze')
    a.bar(gold, s * 0.279, 0.512, 0.316, 0.061, 0.14, 0.086, 0, 'foil')
    a.put('berry', bronze, s * 0.278, 0.463, 0.368, 0.036, 0.035, 0.025, 0, 'bronze')
    a.bar(cream, s * 0.237, 0.286, -0.309, 0.067, 0.37, 0.056, 0, 'glaze')
    a.put('coin', gold, s * 0.237, 0.376, -0.354, 0.051, 0.041, 0.051, flat, 'foil')
    a.put('pot', gold, s * 0.216, 0.073, -0.254, 0.111, 0.169, 0.133, 0, 'bronze')
    a.bar(gold, s * 0.212, 0.127, 0.319, 0.161, 0.033, 0.049, 0, 'foil')
  }
  for (let i = 0; i < 4; i++)
    a.bar(black, 0, 0.166 + i * 0.059, -0.319, 0.329, 0.034, 0.051, [-0.344, 0, 0], 'bronze')
  for (let j = 0; j < 3; j++)
    a.bar([red, gold, lamp][j], 0.361, 0.187, 0.116 + j * 0.063, 0.046, 0.057, 0.032, 0, 'text')
}

function brassKey(parent) {
  const key = new Craft(parent, 0, 0.662, 0)
  key.put('pole', bronze, 0, 0.072, 0, 0.061, 0.159, 0.059, 0, 'foil')
  key.put('pole', gold, 0, 0.116, 0, 0.089, 0.086, 0.091, 0, 'foil')
  for (const s of [-1, 1]) {
    key.put('hoop', gold, 0.087 * s, 0.19, 0, 0.183, 0.194, 0.287, 0, 'foil')
    key.put('hoop', chime, 0.087 * s, 0.19, 0, 0.147, 0.162, 0.209, 0, 'foil')
  }
  return key.bake()
}
function feet(parent, side) {
  const mount = group(parent, 0.217 * side, 0, 0)
  const leg = new Craft(mount)
  leg.put('pole', black, 0, 0.123, 0, 0.11, 0.249, 0.114, 0, 'bronze')
  leg.put('pole', gold, 0, 0.174, 0, 0.168, 0.091, 0.171, 0, 'foil')
  const spring = asset('porter coil', () =>
    sweep(
      Array.from({ length: 48 }, (_, j) => {
        const a = (3.54 * TAU * j) / 47
        return [0.081 * sin(a), (0.247 * j) / 47, 0.081 * cos(a)]
      }),
      0.018,
      38,
      6,
    ),
  )
  leg.put(spring, bronze, 0, 0, 0, 1, 1, 1, 0, 'foil')
  const shaft = leg.bake()
  const foot = new Craft(mount)
  foot.box(black, 0, 0.039, 0.037, 0.309, 0.077, 0.421, 0, 'glaze', 'cushion')
  foot.box(red, 0, 0.112, 0.04, 0.299, 0.156, 0.414, 0, 'glaze', 'cushion')
  foot.bar(cream, 0, 0.133, 0.122, 0.304, 0.056, 0.056, 0, 'glaze')
  foot.put('pole', needle, 0, 0.182, 0, 0.234, 0.071, 0.237, 0, 'glaze')
  for (let i = 0; i < 3; i++) foot.bar(gold, 0, 0.059, i * 0.114 - 0.076, 0.314, 0.043, 0.046, 0, 'foil')
  foot.bake()
  shaft.position.y = 0.158
  return (top, b) => {
    const stride = b.step * max(0, sin(b.spin * 3.23) * side)
    mount.position.y = 0.093 * stride + 0.117 * b.jet
    mount.position.z = 0.071 * stride + 0.096 * side * b.jet
    shaft.scale.y = max(0.146, (top - mount.position.y - 0.124) / 0.247)
    mount.rotation.x = 0.248 * b.jet * side
  }
}

function eyes(parent) {
  const eyes = new Craft(parent, 0, 0.339, 0.432)
  for (const s of [-1, 1]) {
    eyes.box(lamp, 0.137 * s, 0, 0, 0.122, 0.172, 0.022, 0, 'text', 'cushion')
    eyes.box(black, 0.137 * s, 0.006, 0.014, 0.072, 0.118, 0.026, 0, 'glaze', 'cushion')
    eyes.ball(0xffffff, s * 0.137 - 0.016, 0.028, 0.029, 0.042, 0.049, 0.018, 0, 'text')
  }
  const dot = eyes.bake()
  const grin = new Craft(parent, 0, 0.267, 0.441)
  for (const s of [-1, 1]) grin.bar(lamp, s * 0.023, 0, 0, 0.062, 0.015, 0.013, [0, 0, s * 0.532], 'text')
  const arc = grin.bake()
  const light = halo(parent, 0, 0.33, 0.502, lamp, 0.741, 0.103)
  return (t, b) => {
    const v = b.lift
    const blink = 1 - 0.961 * exp(-139 * sin(t * 1.231 + 0.26) ** 2)
    arc.visible = v > 0.754
    dot.scale.y = 0.106 + 0.894 * v * blink
    dot.position.y = 0.311 + 0.023 * v
    dot.position.x = 0.019 * sin(2.21 * t) * v
    dot.rotation.z = 0.098 * sin(2.871 * t) * v
    light.material.opacity = b.ready ? 0.077 + 0.061 * v + 0.037 * sin(t * 6.782) : 0.027
    light.material.color.set(b.ready ? lamp : chime)
  }
}
function flash(node) {
  const light = mesh(
    node,
    geometry('pole'),
    new T.MeshBasicMaterial({
      color: 0x96fff4,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  light.castShadow = light.receiveShadow = false
  const origin = vec(),
    target = vec(),
    up = vec(0, 1, 0),
    path = vec()
  return (t, b) => {
    const pulse = b.pulse
    light.visible = !!pulse && t - pulse.time < 0.33
    if (!light.visible) return
    origin.set(b.x, b.y + 0.719, b.z)
    target.set(pulse.x, pulse.y, pulse.z)
    path.subVectors(target, origin)
    light.position.lerpVectors(origin, target, 0.5)
    light.scale.set(0.12, path.length(), 0.12)
    light.quaternion.setFromUnitVectors(up, path.normalize())
    light.material.opacity = max(0.012, 1 - (t - pulse.time) * 3.11)
  }
}
export function porter(scene, m, vapour) {
  const node = group(scene)
  const model = group(node)
  const chassis = new Craft(model)
  shell(chassis)
  const body = chassis.bake()
  const key = brassKey(body)
  const see = eyes(body)
  const legs = [feet(model, -1), feet(model, 1)]
  const spot = softSpot(scene, 1.411, 1.327, 0, 0, 0, 0.628)
  const boost = halo(model, 0, 0.147, 0, 0xff9637, 1.654, 0.74)
  const zap = flash(scene)
  const source = vec(),
    drift = vec(),
    mist = color(0xffcc75)
  let last = -3
  return (t, p) => {
    const b = m.bot
    const inside = !!b && abs(b.z - p.z) < 28
    node.visible = inside
    spot.visible = inside && !b.air
    if (!inside) return
    node.position.set(b.x, b.y, b.z)
    spot.position.set(b.x, b.y + 0.017, b.z)
    model.rotation.y = b.yaw
    const wobble = b.step * sin(b.spin * 3.23)
    const top = 0.211 + 0.132 * b.lift - 0.087 * sin(PI * b.startle) + 0.037 * abs(wobble) + 0.127 * b.jet
    body.position.y = top
    body.rotation.set(
      0.176 * (1 - b.lift) + 0.057 * sin(t * 4.391) - 0.389 * b.jet,
      0,
      -0.099 * wobble + 0.206 * b.jet,
    )
    key.rotation.y = b.spin + 0.201
    see(t, b)
    for (const leg of legs) leg(top, b)
    boost.material.opacity = b.jet * 0.816
    if (b.jet > 0.22 && t - last > 0.024) {
      last = t
      source.set(b.x, b.y + 0.09, b.z)
      drift.set(0.3 * sin(t * 17), -2.861 * b.jet, 0.47 * cos(t * 16.36))
      vapour.puff(t, source, drift, {
        life: 0.562,
        size: 0.897,
        rise: -0.398,
        at: 0.247,
        tint: mist,
        alpha: 0.676,
      })
    }
    zap(t, b)
  }
}
