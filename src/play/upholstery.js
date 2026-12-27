import { where } from './display.js'
import { clamp, saturate } from '../cat/kinematics.js'
const { cos, sin, abs, max, min, exp, PI, atan2 } = Math
export const chairTilt = 0.382
const c = cos(chairTilt),
  s = sin(chairTilt)
const local = (x, z) => [x * c - z * s, x * s + z * c]

export function edges(chair) {
  chair.padded = true
  // Angled back and two separate rolled arms. Keep the centre of the base
  // as the anchor for the sculpted armchair and its occupant.
  chair.w = 2.282
  chair.d = 2.541
  function pad(kind, index, x, y, z, w, d) {
    return { ...chair, kind, index, x: chair.x + x * c + z * s, z: chair.z - x * s + z * c, y, w, d }
  }
  return [
    pad('arm', 7, 1.45, 1.885, 0.034, 0.619, 2.411),
    pad('arm', 8, -1.45, 1.885, 0.034, 0.619, 2.411),
    pad('tuft', 9, 0, 3.126, -1.04, 3.121, 0.666),
  ]
}
export function padded(f, x, z, extra = 0) {
  const [u, v] = local(x - f.x, z - f.z)
  return abs(u) <= f.w * 0.5 + extra && abs(v) <= f.d * 0.5 + extra
}

function clear(p, f, x, z, w, d) {
  const [u, v] = local(x - f.x, z - f.z)
  const a = w - abs(u),
    b = d - abs(v)
  if (a <= 0 || b <= 0) return
  const side = a < b
  const sign = (side ? u : v) >= 0 ? 1 : -1
  const nx = sign * (side ? c : s),
    nz = sign * (side ? -s : c)
  const depth = side ? a : b
  p.x += nx * depth
  p.z += nz * depth
  const stop = min(0, nx * p.vx + nz * p.vz)
  p.vx -= stop * nx
  p.vz -= stop * nz
}

// Use a second contact at the nose while walking around the base.
// Retract that probe on takeoff, so an ordinary jump still clears the arm.
export function beside(p, level) {
  const { chair: f } = level
  const cabinet = where.x - 1.446
  if (p.z > where.z - 2.606 && p.x > cabinet) {
    if (p.z < where.z - 2.352 && p.x > cabinet + 0.176) {
      p.z = where.z - 2.606
      p.vz = min(p.vz, 0)
    } else {
      p.x = cabinet
      p.vx = min(p.vx, 0)
    }
  }
  if (abs(p.x - f.x) > 3.091 || abs(p.z - f.z) > 2.881) return
  if (p.y < f.y - 0.162) {
    const lens = 0.681 * saturate(1 - p.y / 0.624)
    clear(p, f, p.x, p.z, 1.954, 1.457)
    clear(p, f, p.x - lens * sin(p.yaw), p.z - lens * cos(p.yaw), 1.988, 1.478)
  } else if (p.y < 2.988) {
    const [right, left, back] = level.edges
    if (p.y < 1.722) for (const arm of [right, left]) clear(p, arm, p.x, p.z, 0.397, 1.227)
    clear(p, back, p.x, p.z, 1.626, 0.457)
  }
  p.x = clamp(p.x, level.bounds.minX, level.bounds.maxX)
  p.z = clamp(p.z, level.bounds.minZ, level.bounds.maxZ)
}

export function settleArm(p, dt) {
  const f = p.floor
  const [x, z] = local(p.x - f.x, p.z - f.z)
  const u = 1 - exp(-dt * 11.428)
  const a = -x * u
  const b = (clamp(z, -0.141, 0.674) - z) * u
  p.x += a * c + b * s
  p.z += -a * s + b * c
  // Choose the open end if both are close. Facing stays put when she
  // hears Maz. A short sequence of sidesteps takes up the remaining yaw.
  const yaw = (p.perchYaw ??= chairTilt + (cos(p.yaw - chairTilt) < 0.84 ? PI : 0))
  const change = clamp(atan2(sin(yaw - p.yaw), cos(yaw - p.yaw)) * u, -dt * 5.96, dt * 5.96)
  p.yaw += change
  p.armStep = (p.armStep || 0) * exp(-21 * dt) + (abs(change) / dt) * (1 - exp(-21 * dt))
  p.armPhase = ((p.armPhase || 0) + abs(change) * 0.634) % 1
}

export const rollSides = 48
const curve = new Float64Array(257)
for (let i = 0; i < curve.length; i++) {
  const a = (PI * 2) / rollSides,
    x = (0.314 * i) / 256
  const j = min(rollSides / 4 - 1, Math.floor(Math.asin(x / 0.315) / a))
  const t = (x / 0.315 - sin(j * a)) / (sin((j + 1) * a) - sin(j * a))
  curve[i] = 0.315 * (cos(j * a) * (1 - t) + cos((j + 1) * a) * t) + 1.596 - 1.885
}
export function armSurface(dx, dz) {
  const k = min(255.999, abs(dx * c - dz * s) * (256 / 0.314))
  const i = k | 0
  return curve[i] + (curve[i + 1] - curve[i]) * (k - i)
}
