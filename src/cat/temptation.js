import { mix, saturate } from './kinematics.js'
import { smooth, table } from '../art/shape.js'

const { cos, sin, PI } = Math
const span = (t, a, b) => smooth((t - a) / (b - a))
const windowed = (t, a, b, c, d) => span(t, a, b) * (1 - span(t, c, d))
const wave = (t, a, b) => sin(PI * saturate((t - a) / (b - a))) ** 2
const hook = [
  [0, 0.38],
  [0.115, 0.99],
  [0.245, 1.64],
  [0.401, 1.88],
  [0.56, 1.51],
  [0.65, 0.83],
  [0.716, 0.711],
  [0.798, 1.949],
  [0.888, 3.535],
  [1, 5.417],
]
export const TABLE_ANGLE = 2.081
export const TABLE_EDGE = -1.108
const a = TABLE_ANGLE,
  c = cos(a),
  s = sin(a)
const floor = 0.09092
const size = 0.157
const base = 0.002
export const RIM = size * (1.16 * 0.993 + 0.163 * 1.51) + base

// The near paw presses a stud. Resolve the tilted toy back into
// local rig space until it passes the shelf, then let gravity take over.
export function temptation(time) {
  const u = (time + 2.486) % 10.2
  const t = time
  const contact = span(u, 0.784, 1.652) * (1 - span(u, 6.073, 6.814))
  const load = windowed(u, 0.57, 1.39, 6.08, 6.93)
  const lift = windowed(u, 0.619, 1.228, 1.31, 1.648)
  const higher = wave(u, 4.748, 5.653)
  const back = wave(u, 5.947, 6.811)
  const tap = span(u, 1.74, 2.533)
  const flick = span(u, 5.659, 5.954)
  const waiting = windowed(u, 2.077, 2.707, 4.384, 5.59)
  const watch = windowed(u, 6.192, 6.752, 7.833, 8.654)
  const smug = windowed(u, 8.065, 8.536, 9.151, 9.558)
  const x = -0.756 - 0.182 * tap - 0.184 * flick,
    z = 0.628 + 0.071 * tap + 0.036 * flick
  const angle = -0.218 + 0.211 * tap - 0.162 * flick
  const away = Math.max(0, u - 5.944)
  const grow = span(u, 0, 0.393)
  const toy = {
    x: x - away * 0.91,
    y: base + size * 0.58 + 0.039 * (1 - grow) + away * (0.071 - 6.1 * away),
    z: z + away * 0.308,
    yaw: angle + 4.475 * away,
    twist: 8.31 * away,
    tilt: -4.27 * away,
    size: grow * size,
    visible: u < 6.89,
  }
  const pawX = x - sin(angle) * 0.0785
  const pawZ = z - cos(angle) * 0.0785
  const padX = pawX * c - pawZ * s
  const padZ = pawX * s + pawZ * c + 0.111
  const ground = windowed(u, 0.718, 1.217, 6.267, 6.812)
  const feet = [
    { x: 0.193, y: floor, z: -0.407, flex: -0.048 },
    {
      x: mix(-0.158, padX, contact),
      z: mix(-0.443, padZ, contact) + 0.117 * higher - 0.051 * wave(u, 5.977, 6.315),
      y: floor + RIM * ground + 0.151 * lift + 0.165 * higher + 0.178 * back,
      flex: -0.083 * contact - 0.257 * lift - 0.345 * higher - 0.265 * back,
      toe: -0.21 * lift - 0.266 * higher + 0.224 * back,
    },
    { x: 0.162, y: floor, z: 0.393 },
    { x: -0.191, y: floor, z: 0.751 },
  ]
  const blink = Math.max(
    0.31 * wave(u, 0.423, 0.671),
    wave(u, 1.785, 1.946),
    wave(u, 4.216, 4.418),
    wave(u, 5.363, 5.568),
    smug,
  )
  return {
    toy,
    u,
    touch: (u >= 1.652 && u <= 4.748) || (u >= 5.653 && u < 5.944),
    pose: {
      t,
      feet,
      paw: -load,
      swing: 0.293 * load + 0.19 * watch,
      bodyTurn: -0.12 * load + 0.119 * waiting,
      look: 0.58 + 0.351 * waiting - 0.198 * watch - 0.16 * higher + 0.132 * smug + 0.047 * sin(t * 2.7),
      pitch: -0.236 + 0.317 * waiting - 0.319 * watch + 0.207 * smug + 0.147 * (1 - load),
      gaze: -0.64 + 0.713 * waiting + 0.26 * (1 - load),
      aimX: -0.18 + 0.36 * waiting + 0.31 * watch,
      crouch: 0.042 + 0.097 * load + 0.132 * higher + 0.24 * watch,
      bank: 0.292 * load - 0.068 * waiting,
      blink,
      alert: 0.337 + 0.38 * watch - 0.176 * waiting + 0.209 * higher,
      earBack: 0.261 * higher + 0.133 * waiting,
      pleasure: 0.86 * wave(u, 8.31, 8.981),
      tailPose(v, angle, yaw, roll) {
        return [
          table(hook, v, 1) + 0.09 * sin(2.28 * t - 5 * v) + 0.14 * higher,
          -0.112 + 0.123 * cos(1.47 * t - 2 * v) + v * 0.15 * watch,
          roll,
        ]
      },
    },
  }
}
