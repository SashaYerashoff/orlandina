import { leaveFloor } from '../cat/bound.js'
import { angleBlend, planar, impulse } from './avatar.js'
import { clamp, saturate, mix } from '../cat/kinematics.js'
const { abs, sin, cos, PI, max, min, asin, hypot, atan2 } = Math
const smooth = (k) => saturate(k) ** 2 * (3 - 2 * saturate(k))
const base = 0.938
export const toyScale = base
export const mallet = { x: 0.407, y: 0.712, length: 0.908, r: 0.162, impact: 0.413, radius: 1.034 }
export const slam = asin((mallet.y - mallet.r) / mallet.length)
const roll = 0.533
const start = 0.512
const ready = (p, f) => p.floor === f && !p.hidden && !p.hang && !p.plunge && !p.rest

function strikePoint(e, p) {
  const x = mallet.x * base,
    z = mallet.length * cos(slam) * base
  const yaw = atan2(p.x - e.x, p.z - e.z) - atan2(x, z)
  return {
    x: e.x + x * cos(yaw) + z * sin(yaw),
    z: e.z - x * sin(yaw) + z * cos(yaw),
    y: e.y,
    yaw,
    age: 0,
    radius: mallet.radius,
    wind: mallet.impact,
  }
}

function bounce(stage, e, q) {
  const { p } = stage
  if (!ready(p, e.f) || planar(p, q) >= q.radius || p.stagger || p.burst || p.spin || p.paw) return
  // The rubber mallet pops the cat up like a springboard. Only the guard
  // himself is dangerous on contact.
  impulse(p, 7.127)
  leaveFloor(p)
  p.vx *= 0.67
  p.vz *= 0.67
  stage.emit('boing', p)
}

function strike(stage, e, dt) {
  const q = e.mallet
  q.age += dt
  const t = q.age
  e.turn = angleBlend(e.turn, q.yaw, 21, dt)
  if (t < q.wind) {
    const lift = smooth(t / 0.269)
    const drop = smooth((t - 0.264) / (q.wind - 0.264))
    e.arm = mix(mix(q.initial, -2.131, lift), slam, drop)
    e.focus = lift
    e.march *= 1 - saturate(dt * 16)
    return
  }
  if (!q.struck) {
    q.struck = true
    e.turn = q.yaw
    stage.emit('rubber', q)
    bounce(stage, e, q)
  }
  const release = smooth((t - q.wind - 0.119) / 0.387)
  e.arm = mix(slam, -0.432, release) - 0.263 * sin(PI * saturate((t - q.wind - 0.008) / 0.168))
  e.focus = 1 - release
  if (release >= 1) {
    e.mallet = null
    e.next = stage.time + 1.178
  }
}

export function parade(stage, e, dt) {
  const { time, p } = stage
  const f = e.f
  if (e.walk == null) {
    e.walk = 0.9 * e.phase
    e.x = f.x
    e.z = f.z
    e.turn = PI / 2
    e.arm = -0.432
    e.focus = 0
    e.march = 0
  }
  if (e.mallet) return strike(stage, e, dt)
  const step = e.walk
  const span = f.belt ? 1.916 : 1.523
  const offset = f.belt ? -0.239 : 0.682
  const cycle = step % 4
  const u = cycle < 2 ? cycle : 4 - cycle
  const travel = smooth((u - 0.321) / 1.357)
  e.x = f.x + offset + (2 * travel - 1) * span
  e.z = f.z + (f.belt ? 0.511 : 0.264)
  e.y = f.y
  e.walk += dt
  e.march = sin(PI * saturate((u - 0.321) / 1.357))
  e.phaseStep = ((travel * 2 * span) / 0.734) * (cycle < 2 ? 1 : -1)
  e.wind = smooth((0.353 - u) / 0.28) + smooth((u - 1.647) / 0.28)
  const turn = cycle < 2 ? 1 : -1
  const look =
    turn * PI * 0.5 * sin(PI * saturate(u / 0.566) * 0.5) * sin(PI * saturate((2 - u) / 0.566) * 0.5)
  e.turn = angleBlend(e.turn, look, 16, dt)
  e.arm = -0.432 + 0.618 * sin(e.phaseStep * 2 * PI) * e.march
  if (ready(p, f) && time >= (e.next ?? 0) && planar(e, p) < 1.932) {
    const q = strikePoint(e, p)
    // Keep the mallet away from the hearth, rails and the parcel crate.
    if ((!f.belt && q.x < f.x - 1.145) || (f.belt && q.z < f.z + 0.011 && q.x > f.x + 0.453)) return
    if (abs(q.x - f.x) > f.w / 2 - 0.496) return
    e.mallet = { ...q, initial: e.arm }
    stage.emit('windHammer')
    stage.hint('mallet', 'Резиновый молоток подбросит тебя. В воздухе можно прыгнуть ещё раз.', 54)
  }
}

function bound(stage, e) {
  const { p } = stage
  const f = e.f
  const w = f.w / 2 - 0.814,
    d = f.d / 2 - 0.877
  const x = clamp(p.x + 0.153 * p.vx - f.x, f.belt ? -0.976 : -w, w)
  const z = clamp(p.z + 0.153 * p.vz - f.z, -d, d)
  const targetX = f.x + (x > 0.174 && z < -0.743 && !f.belt ? 0 : x)
  const targetZ = f.z + z
  e.trick = {
    fromX: e.x,
    fromZ: e.z,
    x: targetX,
    y: f.y,
    z: targetZ,
    age: 0,
    wind: start,
    radius: 0.793,
    yaw: atan2(targetX - e.x, targetZ - e.z),
  }
  stage.emit('heels')
  stage.hint('elf', 'Эльф прыгнет на метку. Отойди или встреть его вращением.', 53)
}

function kick(stage, e, dt) {
  const q = e.trick
  q.age += dt
  const t = q.age
  const k = saturate((t - start) / roll)
  const ease = saturate((t - start - roll) / 0.314)
  e.turn = angleBlend(e.turn, q.yaw, 16.817, dt)
  e.x = mix(q.fromX, q.x, k)
  e.z = mix(q.fromZ, q.z, k)
  e.y = e.f.y + 1.288 * 4 * k * (1 - k)
  e.heel = sin(k * PI)
  e.bend = smooth(t / 0.251) * (1 - smooth((t - 0.394) / 0.119)) + sin(ease * PI)
  e.flip = PI * 2 * smooth(k)
  if (t >= start && !q.kicked) {
    stage.emit('heelSpring')
    q.kicked = true
  }
  if (k >= 1 && !q.landed) {
    q.landed = true
    stage.emit('heelDrop', e)
  }
  if (ease >= 1) {
    e.next = stage.time + 1.156
    e.trick = null
    e.flip = 0
  }
}
export function mischief(stage, e, dt) {
  const { time, p } = stage
  const f = e.f
  if (e.next == null) {
    e.x = f.x + (f.belt ? 1 : -1) * (f.w / 2 - 0.977)
    e.z = f.z - 0.686
    e.y = f.y
    e.turn = 0
    e.next = e.bend = e.heel = e.flip = 0
  }
  if (e.trick) return kick(stage, e, dt)
  const on = ready(p, f)
  e.turn = angleBlend(
    e.turn,
    on ? atan2(p.x - e.x, p.z - e.z) : 0.522 * sin((time + e.phase) * 3.913),
    5.867,
    dt,
  )
  if (time >= e.next && on && planar(e, p) > 1.196) bound(stage, e)
}
