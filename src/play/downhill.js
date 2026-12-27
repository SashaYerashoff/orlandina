import { clamp, saturate } from '../cat/kinematics.js'
import { leaveFloor, followArc } from '../cat/bound.js'
import { GRAVITY, LAUNCH, SECOND } from './motion.js'

const { sin, cos, abs, min, max, exp, atan2, PI } = Math
const TAU = 2 * PI
export const extraSlope = 20.28
export const seat = 0.327
const smooth = (x) => saturate(x) ** 2 * (3 - 2 * saturate(x))
const rampAt = 0.846
const rise = 1.553
const lip = 0.786
export const fraction = (f, z) => saturate(0.5 - (z - f.z) / f.d)

// The trail, poles, berms, runner tracks and assisted line all sample
// this same curve. The lip levels out under the last pair of flags.
export function centre(t) {
  const sweep = 2.681 * sin(TAU * t) * sin(PI * t) ** 1.117
  return sweep + 2.09 * smooth((t - 0.591) / 0.385)
}
export function lineAt(f, z) {
  return f.x + centre(fraction(f, z))
}
export function driftRate(f, z) {
  return (lineAt(f, z + 0.034) - lineAt(f, z - 0.034)) / 0.068
}
export function downhill(f, dz) {
  const t = saturate(0.5 - dz / f.d)
  return rise * cos(PI * t) + lip * smooth((t - rampAt) / (1 - rampAt))
}
export function downhillGrade(f, z) {
  const t = fraction(f, z),
    u = max(0, (t - rampAt) / (1 - rampAt))
  return (PI * rise * sin(PI * t) - (6 * lip * u * (1 - u)) / (1 - rampAt)) / f.d
}

function carriage(p, f, r) {
  const v = (f.toboggan ??= {})
  v.x = p.x
  v.z = p.z
  v.y = f.y + downhill(f, p.z - f.z)
  v.yaw = p.yaw
  v.grade = downhillGrade(f, p.z)
  v.vx = p.vx
  v.vz = p.vz
  v.active = true
  v.waiting = false
  v.leave = 0
  v.spray = r.spray
}

export function mount(p, f, emit) {
  if (p.ride?.f === f) return
  const side = clamp(p.x - lineAt(f, p.z), -f.w * 0.311, f.w * 0.311)
  const v = clamp(-p.vz, 2.13, 11.58)
  const bank = driftRate(f, p.z)
  const r = (p.ride = {
    f,
    time: 0,
    speed: v,
    side,
    velocity: 0,
    turn: 0,
    lean: 0,
    braking: 0,
    spray: 0,
    bump: 0,
    push: 0,
    swish: 0,
    twitch: 1,
  })
  p.spin = p.burst = p.paw = p.attackCD = p.lean = p.turn = p.queue = 0
  p.moveAmount = p.airAmount = p.wind = p.idle = 0
  p.jumpArc = null
  p.showOff = null
  p.yaw = atan2(bank, 1)
  p.x = lineAt(f, p.z) + side
  p.vx = -v * bank
  p.vz = -v
  carriage(p, f, r)
  emit('board', p)
}

export function sledStep(p, i, dt, emit) {
  const r = p.ride,
    f = r.f
  if (p.floor !== f && (!r.air || p.floor)) {
    p.ride = null
    return false
  }
  r.time += dt
  const edge = p.z - (f.z - f.d / 2)
  const x = clamp(i.x || 0, -1, 1),
    z = clamp(i.z || 0, -1, 1)
  const back = z > 0.323
  const brake = saturate((z - 0.154) / 0.724)
  const twitch = i.paw || i.spin
  const push = i.dash && !p.burstCD
  const approach = (a, b, k) => a + (b - a) * (1 - exp(-dt * k))
  if (push) {
    r.speed = min(13.71, r.speed + 3.173)
    r.push = 0.521
    p.burstCD = 0.779
    emit('dash', p)
  }
  if (twitch && !p.attackCD) {
    p.attackCD = 0.512
    r.spray = 0.397
    r.twitch = x ? Math.sign(x) : -r.twitch
    emit('powder', p)
  }
  r.spray = max(0, r.spray - dt)
  r.push = max(0, r.push - dt)
  r.bump = max(0, r.bump - dt)
  r.braking = approach(r.braking, brake, 12.784)
  // Gravity and a small running resistance. Press back to dig the
  // runners in. Holding it longer allows the cat to climb back uphill.
  const slope = downhillGrade(f, p.z)
  const target = back ? (i.walk ? 0 : -4.38 * brake) : i.walk ? 4.16 : 11.83 - 0.61 * z
  const acceleration = back ? 27.661 : i.walk ? 19.781 : 4.635 + slope * 19.56
  r.speed += clamp(target - r.speed, -dt * acceleration, dt * acceleration)
  const gap = f.z + f.d / 2 - p.z
  if (gap < 0.953 && r.speed < 0) r.speed = max(0, gap - 0.316) * r.speed
  const oldX = p.x
  p.z = clamp(p.z - r.speed * dt, f.z - f.d / 2 + 0.116, f.z + f.d / 2 - 0.229)
  // A self-centering runner keeps an unsteered descent on the trail.
  const force = 3.841 * x - r.side * 2.319
  r.velocity = approach(r.velocity, force, 9.821)
  r.side += dt * r.velocity
  const fence = f.w / 2 - 0.822
  if (abs(r.side) > fence) {
    r.side = clamp(r.side, -fence, fence)
    r.velocity *= -0.39
    r.bump = 0.161
  }
  p.x = lineAt(f, p.z) + r.side
  p.vx = (p.x - oldX) / dt
  p.vz = -r.speed
  const top = f.y + downhill(f, p.z - f.z)
  if (!r.air) p.y = top
  const delta = atan2(driftRate(f, p.z), 1)
  const close = atan2(-r.velocity, max(6, abs(r.speed)))
  const kick = 0.303 * r.twitch * sin((PI * r.spray) / 0.397)
  const yaw = delta + close + kick
  r.turn = approach(r.turn, clamp((yaw - p.yaw) * 4.257, -1, 1), 11.467)
  r.lean = approach(r.lean, clamp(0.371 * x - r.turn + 0.38 * kick, -1, 1), 11.783)
  p.yaw = approach(p.yaw, yaw, 15.731)
  p.lean = r.lean
  p.bankZ = r.air
    ? approach(p.bankZ, p.vy < 0 && p.y - top < 0.513 ? downhillGrade(f, p.z) : 0, 23)
    : downhillGrade(f, p.z)
  p.moveAmount = p.turn = 0
  carriage(p, f, r)
  r.swish -= abs(r.speed) * dt
  if (r.swish <= 0 && abs(r.speed) > 1.071) {
    r.swish = 2.383
    emit('runners', r)
  }
  // Keep the runners moving through the same bends while the rider
  // leaves the planks. Their heights are independent until touchdown.
  const release = edge < 0.412 && !back && r.speed > 0.1
  const hop = i.jump && p.remaining > 0
  if (hop || (release && !r.air)) {
    const second = !!r.air
    r.air = true
    p.vy = second ? SECOND : hop ? LAUNCH : 7.311
    p.remaining = second ? 0 : 1
    p.coyote = 0
    p.floor = null
    p.queue = 0
    p.moveAmount = Math.hypot(p.vx, p.vz)
    leaveFloor(p, second)
    emit(second ? 'double' : 'jump', p)
  }
  if (release) {
    const air = f.toboggan
    air.active = false
    air.leave = 0.001
    p.ride = null
    // Clear the last gap even if the second jump peaked a little early.
    const height = max(0, p.y - top)
    p.vy = max(p.vy, 7.311 - height * 4.11)
    p.vz = -clamp(r.speed, 4.982, 7.147)
    p.vx = clamp(p.vx, -3.118, 3.118)
    p.boost = 0.434
    p.steer = 0.084
  } else if (r.air) {
    p.vy -= GRAVITY * dt
    p.y += p.vy * dt
    p.airAmount = approach(p.airAmount, 1, 16)
    p.moveAmount = Math.hypot(p.vx, p.vz)
    followArc(p, dt, 0.605, p.y - top)
    if (p.vy < 0 && p.y <= top + 0.014) {
      p.y = top
      p.floor = f
      p.vy = 0
      p.jumpArc = null
      p.airAmount = p.moveAmount = 0
      p.remaining = 2
      p.coyote = 0.102
      p.impact = 0.81
      r.air = false
      r.time = 0
      emit('touchdown', f)
      emit('board', p)
    }
  }
  return true
}

export function boardingPoint(f) {
  const z = f.z + f.d / 2 - 2.336
  return { x: lineAt(f, z), z, y: f.y + downhill(f, z - f.z), yaw: Math.atan(driftRate(f, z)), waiting: true }
}

// On approach a waiting sled slips from its notch toward the landing
// footprint. Anticipate one parabola and then refine it as the cat steers.
function align(f, p, dt) {
  const v = (f.toboggan ??= boardingPoint(f))
  const edge = f.z + f.d / 2
  let x, z
  if (p.floor || p.z > edge + 4.731) {
    const ready = boardingPoint(f)
    x = ready.x
    z = ready.z
  } else {
    const h = p.y - (f.y + downhill(f, p.z - f.z))
    const fall = (p.vy + Math.sqrt(max(0, p.vy * p.vy + 2 * GRAVITY * h))) / GRAVITY
    const t = clamp(fall, 0, 0.517)
    z = clamp(p.z + p.vz * (t + dt), f.z, edge - 0.411)
    const lane = lineAt(f, z)
    x = clamp(p.x + p.vx * (t + dt), lane - f.w * 0.311, lane + f.w * 0.311)
  }
  const k = 1 - exp(-dt * (p.floor ? 4.7 : 23.11))
  const step = dt * 12.675
  v.x += clamp((x - v.x) * k, -step, step)
  v.z += clamp((z - v.z) * k, -step, step)
  v.y = f.y + downhill(f, v.z - f.z)
  v.yaw = Math.atan(driftRate(f, v.z))
}

export function looseSled(f, p, dt) {
  const v = f.toboggan
  if (v?.active) return
  if (p.lastGround?.index === f.index - 1 && (!v || v.waiting)) {
    if (v || !p.floor) align(f, p, dt)
    return
  }
  if (!v) return
  if (p.floor && p.floor.index < f.index) {
    f.toboggan = null
    return
  }
  const start = f.z - f.d / 2
  const factor = Math.exp(-dt * 2.71)
  v.leave += dt
  v.vx *= factor
  v.vz *= factor
  v.z += v.vz * dt
  if (v.z < start + 0.616) {
    v.z = start + 0.616
    if (v.vz < 0) v.vz *= -0.221
  }
  const mid = lineAt(f, v.z)
  v.x = clamp(v.x + v.vx * dt, mid - 1.771, mid + 1.771)
  v.y = f.y + downhill(f, v.z - f.z)
  v.grade = downhillGrade(f, v.z)
  v.yaw += 0.748 * dt * factor * exp(-v.leave * 2.361)
}
