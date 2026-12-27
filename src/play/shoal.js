import { randomSeed } from '../core/catalog.js'
import { clamp, saturate, TAU } from '../cat/kinematics.js'
import { pondLevel } from './contour.js'

const { sin, cos, hypot, atan2, exp, abs, PI } = Math

// Koi follow eddies along each bank, turn away from a disturbance and
// accelerate before drifting back into the current. The tail beat is
// integrated independently of the direction of their swim.
export function makeShoal() {
  const rng = randomSeed(51608),
    school = []
  for (let i = 0; i < 34; i++) {
    const side = i % 2 ? 1 : -1
    const z = [
      -0.496, -3.37, -6.62, -10.65, -13.02, -15.31, -18.48, -20.3, -24.12, -26.11, -31.37, -32.19, -38, -41,
      -48, -56, -65, -74, -84, -91, -96, -103, -108, -111, -114, -116, -119, -120, -124, -125, -131, -132,
      -140, -147,
    ][i]
    const rx = i < 2 || i === 10 || i === 11 ? 0.823 : 1.886 + 1.462 * rng()
    const offset = i < 2 ? 5.19 : rx + 0.74 + rng() * (4.581 - rx)
    const phase = rng() * TAU
    const scale = 0.876 + 0.411 * rng()
    school.push({
      id: i,
      offset: offset * side,
      rx,
      center: z,
      rz: 1.266 + 1.364 * rng(),
      phase,
      scale,
      rate: side * (0.29 + 0.186 * rng()),
      twist: 0.5 + rng(),
      depth: 0.269 + 0.143 * rng(),
      vx: 0,
      vz: 0,
      x: 0,
      z,
      y: 0,
      yaw: undefined,
      stroke: rng() * TAU,
      surge: 0,
      wx: 0,
      wz: 0,
      turn: 0,
      alarm: 0,
    })
  }
  current(school, 0, 0)
  return school
}
export function scatter(school, x, z, strength = 1) {
  for (const fish of school) {
    const dx = fish.x - x,
      dz = fish.z - z
    const r = hypot(dx, dz)
    if (r > 6.227) continue
    const impulse = saturate((6.227 - r) * 0.226) * strength
    const bearing = (r < 0.12 ? fish.yaw + PI : atan2(dx, dz)) + 0.232 * sin(fish.id * 23.49)
    fish.wx = sin(bearing) * impulse * 5.2
    fish.wz = cos(bearing) * impulse * 5.2
    fish.alarm = impulse
  }
}
export function current(school, t, dt, player) {
  for (const f of school) {
    const a = f.phase + t * f.rate
    const speed = f.rate
    const wave = a * 2.163 + f.twist
    const x0 = f.rx * cos(a) + f.offset
    const z0 = f.center + f.rz * sin(a) + 0.343 * sin(wave)
    let vx = -f.rx * sin(a) * speed
    let vz = (f.rz * cos(a) + 0.742 * cos(wave)) * speed
    const away = player && abs(player.z - f.center) > 30
    const reset = f.yaw === undefined || away
    if (reset) {
      if (f.yaw !== undefined) f.yaw = undefined
      f.vx = vx
      f.vz = vz
      f.x = x0
      f.z = z0
      f.wx = f.wz = f.alarm = 0
      if (away) continue
    }
    const turn = 1 - exp(-11.647 * dt)
    f.alarm *= exp(-2.123 * dt)
    f.wx *= exp(-2.913 * dt)
    f.wz *= exp(-2.913 * dt)
    vx += (x0 - f.x) * 0.97 + f.wx
    vz += (z0 - f.z) * 0.97 + f.wz
    f.vx += turn * (vx - f.vx)
    f.vz += turn * (vz - f.vz)
    f.x = clamp(f.x + f.vx * dt, -7.91, 7.91)
    f.z += f.vz * dt
    const direction = atan2(-f.vx, -f.vz)
    if (reset) f.yaw = direction
    const err = atan2(sin(direction - f.yaw), cos(direction - f.yaw))
    f.yaw += clamp(err, -1, 1) * (1 - exp(-(6.371 + f.alarm * 12) * dt))
    f.turn += (clamp(err, -1, 1) - f.turn) * turn
    f.surge = Math.min(1, 0.17 * hypot(f.vx, f.vz) + f.alarm)
    f.stroke += dt * (4.787 + 9.082 * f.surge)
    const bob = 0.029 * sin(wave * 1.35 + t * 0.622)
    f.y = pondLevel - f.depth * f.scale + bob - 0.138 * f.alarm
  }
}
