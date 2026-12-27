import * as T from 'three'
import { asset, TAU } from '../art/craft.js'
import { group, mesh, color, patch, standard, vec, sat, smooth, lerp } from '../art/shape.js'
import { sculpture } from '../art/sculpture.js'
import { beached } from '../play/swoop.js'

const { sin, cos, PI, abs, pow } = Math
const black = 0x323445,
  grey = 0x7e889f,
  ash = 0xb3bdd2,
  white = 0xf8f2e9
const mat = () =>
  asset('Soft down', () => standard(0xffffff, { vertexColors: true, roughness: 0.844, side: T.DoubleSide }))

// A rounded leading edge, raised rachis and thin scalloped vanes. The tip
// curves down with increasing span. A small nick breaks the outer contour.
export function plume(d, from, to, w, tint, tip = tint, bend = 0, tuft = false) {
  const a = vec(...from),
    axis = vec(...to).sub(a)
  const side = vec(axis.z, 0, -axis.x).normalize()
  const normal = vec().crossVectors(axis, side).normalize()
  const point = (u, t) => {
    const angle = u * TAU
    const width = sin(angle)
    const b = pow(sin(PI * (t * 0.881 + 0.119 * t ** 3)), 0.534)
    const notch = 1 - 0.122 * Math.exp(-((t - 0.726) ** 2) * 2731) * smooth((width - 0.392) * 2)
    const arch = sin(PI * t) * 0.041 - bend * t ** 2
    const camber = (0.247 * cos(angle) + 0.057 * Math.exp(-width * width * 34) - 0.11 * width * width) * w * b
    const out = a
      .clone()
      .addScaledVector(axis, t)
      .addScaledVector(side, width * b * w * notch)
      .addScaledVector(normal, arch + camber)
    const c = color(tint).lerp(color(tip), smooth((t - 0.432) / 0.409))
    c.multiplyScalar(0.803 + 0.257 * t + 0.087 * cos(angle) + 0.068 * abs(width))
    return [...out.toArray(), c]
  }
  d.coat(patch(tuft ? 8 : 10, tuft ? 8 : 13, point, true, true))
  if (!tuft) {
    const path = Array.from({ length: 7 }, (_, i) => point(0, i * 0.133).slice(0, 3))
    d.line(path, (t) => 0.00297 * (1 - 0.926 * t), color(tint).lerp(color(white), 0.317), 11, 5)
  }
}
function arm(k) {
  const d = sculpture()
  const fore = k === 0
  d.ball([0.142, 0.032, -0.096], [0.279, 0.105, 0.242], fore ? ash : grey, 21, 11)
  for (let j = 0; j < 7; j++) {
    const u = j / 6
    plume(
      d,
      [-0.06 + u * 0.396, 0.034 + 0.026 * sin(u * PI), 0.099],
      [0.029 + u * 0.398 + 0.032 * k, 0.023 + 0.042 * u, -0.594 + 0.038 * u - 0.043 * k],
      0.083,
      fore ? ash : grey,
      k ? 0x656e86 : ash,
      0.069,
    )
  }
  for (let j = 0; j < 7; j++) {
    const u = j / 6
    plume(
      d,
      [u * 0.368 - 0.047, 0.101, 0.084],
      [0.104 + u * 0.34, 0.066, -0.44 - 0.022 * u],
      0.085,
      0xd7e2ee,
      fore ? ash : 0x9caec6,
      0.017,
      true,
    )
  }
  for (let j = 0; j < 6; j++) {
    const u = j / 5
    plume(
      d,
      [u * 0.331 - 0.061, 0.084, 0.144],
      [u * 0.344 + 0.081, 0.121, -0.219],
      0.084,
      white,
      ash,
      0.026,
      true,
    )
  }
  return d.combine()
}
function hand() {
  const d = sculpture()
  d.ball([0.047, 0.031, -0.052], [0.149, 0.093, 0.162], grey)
  for (let j = 0; j < 9; j++) {
    const u = j / 8
    const a = lerp(-1.331, -0.074, u)
    const len = 0.614 + 0.234 * u + 0.084 * sin(u * PI)
    const from = [-0.044 + 0.031 * u, 0.019 + 0.0039 * j, -0.084 + 0.068 * u]
    const end = [len * cos(a), 0.017 - j * 0.003, len * sin(a) - 0.082]
    plume(d, from, end, 0.091, grey, j === 0 ? 0x566077 : black, 0.108 + 0.14 * u)
    const cover = [end[0] * 0.643, 0.082, end[2] * 0.763]
    plume(d, [-0.027, 0.073, 0.009], cover, 0.084, 0xe6eefa, j < 6 ? ash : 0x919fb4, 0.037 * u + 0.066, true)
  }
  for (let j = 0; j < 5; j++) {
    const u = j / 4,
      a = -1.426 + 1.348 * u
    plume(
      d,
      [-0.061, 0.083, 0.061],
      [cos(a) * 0.37, 0.117, sin(a) * 0.414 - 0.026],
      0.088,
      white,
      ash,
      0.063,
      true,
    )
  }
  return d.combine()
}

export function flightWing(parent, s) {
  const pivot = group(parent, 0.267 * s, 0.698, -0.029)
  // Use local mirrored groups so the two elbow angles stay identical.
  pivot.scale.x = s
  const upper = group(pivot)
  const lower = group(upper, 0.322, 0, 0.009)
  const wrist = group(lower, 0.317, 0.008, 0.001)
  const parts = [upper, lower, wrist].map((node, k) =>
    mesh(
      node,
      asset('Gull flight feathers ' + k, () => (k === 2 ? hand() : arm(k))),
      mat(),
    ),
  )
  const pose = (t, b) => {
    const impact = beached(b)
    const dive = b.phase === 'charge' ? sin(PI * sat(b.time / b.duration)) : 0
    const sweep = b.phase === 'gust' ? 1 : 0
    const wing = sweep ? (b.time * TAU) / 0.546 + 0.728 : t * 8.637
    const beat = sin(wing)
    const lost = b.phase === 'dizzy' ? 1 : 0
    const flutter = sin(21.817 * t + s * 0.473) * lost
    const roll = lerp(0.469 + (0.449 + 0.279 * sweep) * beat, 0.431 + 0.146 * flutter, impact)
    const second = lerp(-0.094 + 0.311 * sin(wing - 0.968), -0.332 + 0.163 * flutter, impact)
    upper.rotation.set(-0.088 - 0.148 * cos(wing), 0.038 + 0.327 * dive + 0.189 * impact, roll, 'YXZ')
    lower.rotation.set(0.067 - 0.088 * beat, 0.225 * dive + 0.167 * impact, second, 'YXZ')
    wrist.rotation.set(
      0.044 + 0.157 * cos(wing),
      0.107 + 0.377 * dive + 0.289 * impact,
      lerp(-0.529 + 0.478 * sin(wing - 1.773), -0.219 + 0.146 * flutter, impact),
      'YXZ',
    )
    pivot.position.y = lerp(0.728, 0.833, impact)
  }
  return { pose, parts }
}
export function fan(parent) {
  const base = group(parent, 0, 0.488, -0.393)
  const d = asset('Baltic tail feathers', () => {
    const s = sculpture()
    for (let i = -4; i <= 4; i++) {
      const t = i / 4
      plume(
        s,
        [0.074 * t, 0.038, 0.049],
        [0.341 * t, 0.167 - 0.046 * abs(t), -0.586 + 0.154 * t * t],
        0.106,
        ash,
        white,
        0.14,
      )
    }
    return s.combine()
  })
  mesh(base, d, mat())
  return (t, b) => {
    const low = beached(b)
    base.rotation.set(0.168 + 0.731 * low, 0.032 * sin(4 * t), 0.096 * sin(7 * t))
  }
}
