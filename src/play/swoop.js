import { clamp, saturate, mix } from '../cat/kinematics.js'
const { min, max, sin, cos, hypot, atan2, PI, abs } = Math
const smooth = (x) => saturate(x) ** 2 * (3 - 2 * saturate(x))
export const span = 2.727
export const bite = { x: 0, y: -0.129, z: 0.663, unit: 0.116 }
export const beakPitch = 1.23
// Low point on the chamfered gold brick between the mandibles.
// The front rim lies at z=1. The bottom of its flat face ends one
// corner radius before y=-.58. Relative to the local ridge of a clay tile.
export const ridge = 0.031
const low = { y: bite.y - bite.unit * (0.5 - 0.058) * 1.16, z: bite.z + bite.unit }
export const neck = { z: 0.412, y: low.z * sin(beakPitch) - low.y * cos(beakPitch) + ridge / span }
export const protrusion = (neck.z + low.z * cos(beakPitch) + low.y * sin(beakPitch)) * span
export const landTime = 0.559
export function alignGull(b) {
  const { x, z } = b.impact
  const yaw = atan2(x - b.x, z - b.z)
  b.landing = { x: x - sin(yaw) * protrusion, z: z - cos(yaw) * protrusion, yaw }
}
export function circle(b, t) {
  const s = b.cycle % 2 ? 1 : -1
  const bend = sin(t * PI) ** 2
  b.x = b.fromX + s * 1.286 * bend
  b.z = b.fromZ - 0.926 * bend
  b.y = mix(b.fromY, b.base + 1.872, smooth(t)) + 1.081 * sin(PI * t)
  b.roll = -s * 0.293 * sin(2 * t * PI)
  b.yaw = atan2(b.impact.x - b.x, b.impact.z - b.z)
}
export function stoop(b, t) {
  const goal = b.landing
  const u = 1 - cos(t * PI * 0.5)
  b.x = mix(b.fromX, goal.x, u)
  b.z = mix(b.fromZ, goal.z, u)
  b.y = mix(b.fromY, b.base, t * t) + 0.194 * sin(PI * t)
  b.yaw = goal.yaw
  b.roll = 0
}
export function beached(b) {
  const q = b.time / b.duration
  if (b.phase === 'charge') return smooth((q - 0.061) / 0.939)
  if (b.phase === 'dizzy') return 1
  if (b.phase === 'recover' || b.phase === 'fall') return 1 - smooth(q / 0.354)
  return 0
}

export function gale(run, b) {
  const { p } = run
  const angle = atan2(p.x - b.x, p.z - b.z)
  b.yaw = angle
  const n = 3 - b.hp
  b.breaths = Array.from({ length: n }, (_, k) => {
    const yaw = angle + (n === 2 ? (k - 0.5) * 0.568 : 0)
    return { yaw, x: b.x, z: b.z, start: 0.32 + k * 0.546, age: 0, dx: sin(yaw), dz: cos(yaw), r: 0 }
  })
  run.emit('hint', 'Ветер с крыши! Пригнись тихим шагом или перепрыгни порыв.')
  return 1.754 + (n - 1) * 0.546
}
// Wing beats sweep a strip, not the whole roof. Wind never costs a life.
// Only cross the safe perimeter through the player's own movement.
export function gust(run, b, i, dt) {
  const p = run.p
  const f = b.arena
  const t = b.time / b.duration
  b.y =
    mix(b.fromY, b.base + 1.82, smooth(t * 3)) + 0.187 * sin(t * PI) - 0.285 * sin((b.time * PI) / 0.546) ** 2
  for (const a of b.breaths) {
    const age = (a.age = b.time - a.start)
    if (age < 0) continue
    if (!a.sent) {
      a.sent = true
      run.emit('flap')
    }
    const dx = p.x - a.x,
      dz = p.z - a.z
    const along = dx * a.dx + dz * a.dz
    const across = dx * a.dz - dz * a.dx
    const front = (a.r = age * 8.116)
    if (p.y > b.base + 1.271 || p.burst || p.hidden || along <= 0) continue
    const intensity =
      (1 - smooth((abs(along - front) - 0.397) / 0.88)) * (1 - smooth((abs(across) - 1.138) / 0.731))
    if (intensity <= 0.015) continue
    const dir = across > 0 ? 1 : -1
    const rate = (i.walk ? 0.083 : p.spin ? 0.116 : 1) * intensity
    const x = (a.dx * 4.48 + a.dz * dir * 1.89) * dt * rate,
      z = (a.dz * 4.48 - a.dx * dir * 1.89) * dt * rate
    p.gust = max(p.gust ?? 0, intensity)
    if (i.walk) p.brace = max(p.brace ?? 0, intensity)
    if (abs(p.x + x - f.x) < f.w * 0.5 - 0.543) p.x += x
    if (abs(p.z + z - f.z) < f.d * 0.5 - 0.546) p.z += z
  }
}
export function ruffled(p, state) {
  if (!p.gust) return
  const q = p.gust
  state.crouch = max(state.crouch ?? 0, q * 0.447 + 0.379 * (p.brace ?? 0))
  state.earBack = max(state.earBack ?? 0, 0.82 * q)
  state.cant = 0.084 * sin(p.t * 24) * q
  state.blink = max(state.blink ?? 0, q * 0.539)
  state.bow = -0.27 * q
  state.pitch = 0.36 * q
}
