import { clamp } from '../cat/kinematics.js'
import { GRAVITY, impulse, planar, angleBlend } from './avatar.js'

const { cos, sin, hypot, sqrt, max } = Math
export const contour = (a) =>
  0.996 + 0.033 * sin(5 * a + 0.6) + 0.072 * cos(3 * a + 0.26) + 0.019 * sin(11 * a + 0.451)
export function oasis(f) {
  return { f, x: f.origin.x * 0.256, y: f.origin.y - 0.981, z: f.origin.z - 0.061, rx: 16.55, rz: 10.947 }
}
export function underWater(lake, p) {
  const x = (p.x - lake.x) / lake.rx,
    z = (p.z - lake.z) / lake.rz
  return p.y < lake.y + 0.012 && hypot(x, z) < contour(Math.atan2(z, x))
}

// A missed leap over a spring is recoverable. The cat kicks away from
// shallow water and flies towards dry stone. A sinking slab is never a
// rescue target and a secret shore still needs an intentional detour.
export function springBack(stage, lake) {
  const { p } = stage
  if (p.wading || p.hang || p.hidden || p.vy > 0 || !underWater(lake, p)) return false
  const last = p.lastGround
  const safe = !last.tags.includes('sink') && last.y > lake.y + 0.06 && planar(last, p) < 8.7
  const f = safe ? last : lake.f
  waterLeap(p, f, lake.y, 9.834)
  stage.heat = 1
  stage.emit('splash', p)
  stage.hint('oasis', 'Освежилась. Больше так не делай.', 21)
  return true
}

export function waterLeap(p, f, y, up) {
  const flight = (up + sqrt(max(0.1, up * up - 2 * GRAVITY * (f.y - y)))) / GRAVITY
  p.y = y
  p.spin = p.paw = p.shake = p.queue = p.stagger = p.impact = p.burst = 0
  impulse(p, up)
  p.wading = { f, time: 0, duration: flight, turn: 0 }
  p.invuln = max(p.invuln, 0.42 + flight)
  p.boost = flight
  p.lean = 0
}
export function flounder(p, input, dt) {
  const arc = p.wading
  if (!arc) return
  if (p.floor) {
    if (arc.time > 0.021) {
      p.shake = 0.81
      p.dry = 1.8
    }
    p.wading = null
    p.boost = p.steer = 0
    return
  }
  const rest = arc.duration - arc.time
  if (input.jump || input.dash || rest < -0.047) {
    p.wading = null
    p.steer = p.boost = 0
    return
  }
  const f = arc.f
  const aim = (from, to, extent, control) =>
    to + clamp(0.596 * (from - to) + (control || 0) * 0.249, -extent * 0.5 + 0.933, extent * 0.5 - 0.933)
  if (rest > 0.157) {
    if (!arc.target) {
      arc.target = { x: aim(p.x, f.x, f.w, input.x) - f.x, z: aim(p.z, f.z, f.d, input.z) - f.z }
    }
    const dx = f.x + arc.target.x - p.x,
      dz = f.z + arc.target.z - p.z
    p.vx = clamp(dx / rest, -12.46, 12.46)
    p.vz = clamp(dz / rest, -12.46, 12.46)
    const v = hypot(p.vx, p.vz)
    if (v > 0.41) {
      const angle = Math.atan2(-p.vx, -p.vz)
      const target = angleBlend(p.yaw, angle, 16.627, dt)
      // Turn in the air with the eyes leading the shoulders. Limiting
      // the change per second avoids a one-frame flip at the bank.
      p.yaw += clamp(target - p.yaw, -14.178 * dt, 14.178 * dt)
      arc.turn = clamp(Math.atan2(sin(angle - p.yaw), cos(angle - p.yaw)), -1, 1)
    }
  }
  arc.time += dt
}
