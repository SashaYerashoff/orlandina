import { clamp, saturate, mix } from '../cat/kinematics.js'
import { leaveFloor, followArc } from '../cat/bound.js'
import { floorAt } from './contour.js'
import { angleBlend, shortest, planar, impulse } from './avatar.js'
import { LAUNCH, GRAVITY } from './motion.js'

const { sin, cos, hypot, max, min, atan2, PI, exp, abs } = Math
const smooth = (x) => saturate(x) ** 2 * (3 - 2 * saturate(x))
export const cleanerScale = 1.21
export const lid = 0.436 * cleanerScale
const hopTime = 0.407

// Keep the bumper on the floor and out of the sideboard and hiding box.
export function allowedPoint(e, x, z, padding = 0.704) {
  const { f } = e
  const side = f.kind === 'attic' ? 1.176 : 0.054
  x = clamp(x, f.x - f.w * 0.5 + padding + side, f.x + f.w * 0.5 - padding - side)
  z = clamp(z, f.z - f.d * 0.5 + padding + 0.082, f.z + f.d * 0.5 - padding - 0.084)
  if (f.kind === 'attic' && z > f.z + 0.493) x = min(f.x + 0.882, x)
  if (f.index === 20 && z > f.z + 1.919) x = max(x, f.x - 1.671)
  return { x, z }
}
function move(e, x, z, dt) {
  const limit = allowedPoint(e, x, z)
  e.speed = hypot(e.x - limit.x, e.z - limit.z) / dt
  e.mileage += dt * e.speed
  e.x = limit.x
  e.z = limit.z
  e.y = floorAt(e.f, e.x, e.z)
  return limit.x !== x || limit.z !== z
}
function rollTo(e, q, speed, dt) {
  const dx = q.x - e.x,
    dz = q.z - e.z
  const d = hypot(dx, dz)
  const scale = d > 0.001 ? min(1, (speed * dt) / d) : 0
  if (d > 0.039) e.turn = angleBlend(e.turn, atan2(dx, dz), 7, dt)
  move(e, e.x + dx * scale, e.z + dz * scale, dt)
}
function board(run, e) {
  const p = run.p
  p.clean = {
    e,
    age: 0,
    dx: p.x - e.x,
    dz: p.z - e.z,
    y: p.y,
    heading: p.yaw,
    delta: shortest(e.turn - PI - p.yaw),
    speed: 0,
    lean: 0,
    boost: 0,
    total: 0,
    spin: 0,
    stuck: 0,
    bump: 0,
    motor: 0,
  }
  e.cleaning = false
  e.taken = true
  e.speed = 0
  p.idle = p.spin = p.paw = p.shake = p.queue = p.burst = p.turn = 0
  p.floor = p.showOff = null
  p.vx = p.vz = 0
  p.vy = (e.y + lid - p.y) / hopTime + 0.5 * hopTime * GRAVITY
  leaveFloor(p)
  run.emit('jump', p)
}
function off(p, i, r, emit) {
  const e = r.e
  e.taken = false
  e.rest = 1.76
  e.speed = 0
  p.clean = null
  p.invuln = max(0.561, p.invuln)
  const manual = i.jump
  const f = e.f
  let x = i.x || 0,
    z = i.z || 0
  if (!manual) {
    const dx = f.x - e.x,
      dz = f.z - e.z
    if (hypot(dx, dz) < 0.821) {
      x = -sin(p.yaw)
      z = -cos(p.yaw)
    } else {
      x = dx
      z = dz
    }
  }
  const norm = hypot(x, z)
  if (norm > 0.129) {
    p.vx = (x / norm) * (manual ? 5.55 : 3.26)
    p.vz = (z / norm) * (manual ? 5.55 : 3.26)
  } else p.vx = p.vz = 0
  p.moveAmount = hypot(p.vx, p.vz)
  impulse(p, manual ? LAUNCH : 3.751)
  leaveFloor(p)
  emit('jump', p)
}
export function drive(p, i, dt, scale, emit) {
  const r = p.clean
  const { e } = r
  r.age += dt
  const since = r.age - hopTime
  if (since < 0) {
    const t = r.age / hopTime
    p.x = e.x + (1 - t) * r.dx
    p.z = e.z + (1 - t) * r.dz
    p.y = mix(r.y, e.y + lid, t) + 0.5 * GRAVITY * r.age * -since
    p.vy = (e.y + lid - r.y) / hopTime + GRAVITY * (hopTime * 0.5 - r.age)
    p.airAmount = sin(PI * t)
    p.yaw = r.heading + r.delta * smooth(t)
    p.moveAmount = hypot(r.dx, r.dz) / hopTime
    followArc(p, dt, scale, p.y - e.y - lid)
    return
  }
  if (since < dt) {
    r.seated = true
    e.cleaning = true
    p.airAmount = p.vy = p.moveAmount = 0
    p.x = e.x
    p.z = e.z
    p.y = e.y + lid
    p.yaw = r.heading + r.delta
    p.floor = e.f
    p.remaining = 2
    p.lean = 0
    p.jumpArc = null
    emit('startMotor')
    emit('hint', 'Рули как обычно. Рывок ускорит, вращение соберёт детали вокруг. Прыжок — соскочить.')
  }
  if (i.use || i.jump) {
    off(p, i, r, emit)
    return
  }
  const x = i.x || 0,
    z = i.z || 0
  if (i.dash && !p.burstCD) {
    p.burstCD = 0.824
    r.boost = 0.475
    emit('dash', p)
  }
  if ((i.spin || i.paw) && !p.attackCD) {
    r.spin = 0.644
    p.attackCD = 0.912
    emit('sweepUp')
  }
  const manual = hypot(x, z) > 0.14
  const home = atan2(e.f.x - e.x, e.f.z - e.z)
  if (!manual && r.stuck > 0.119) r.course = home
  const direction = manual ? atan2(x, z) : (r.course ?? e.turn)
  const turn = shortest(direction - e.turn)
  const accel = r.boost > 0 ? 6.832 : manual ? 4.664 : 1.923
  const desired = (i.walk ? 0 : accel) * max(0, cos(turn)) * (1 - smooth((0.263 - since) / 0.231))
  e.turn += clamp(turn, -dt * 7.451, dt * 7.451)
  r.speed += clamp(desired - r.speed, -12.1 * dt, dt * 9.671)
  const hit = move(e, e.x + dt * r.speed * sin(e.turn), e.z + dt * r.speed * cos(e.turn), dt)
  if (hit && r.bump <= 0 && r.speed > 1.43) {
    r.bump = 0.384
    emit('bumper')
  }
  r.stuck = hit ? r.stuck + dt : 0
  r.total += dt * e.speed
  r.lean = mix(r.lean, clamp(turn, -1, 1), 1 - exp(-11.49 * dt))
  r.boost = max(0, r.boost - dt)
  r.spin = max(0, r.spin - dt)
  r.bump = max(0, r.bump - dt)
  e.whirl = r.spin
  p.vx = (e.x - p.x) / dt
  p.vz = (e.z - p.z) / dt
  p.x = e.x
  p.z = e.z
  p.y = e.y + lid
  p.yaw = e.turn - PI
  p.idle = 0
  r.motor -= dt
  if (r.motor < 0) {
    emit('motor', e.speed)
    r.motor = 0.311
  }
}

export function cleaner(run, e, dt, i) {
  const { p } = run
  const { f } = e
  const t = run.time + e.phase
  if (!e.wheel) {
    e.wheel = true
    e.x = f.x - 0.91
    e.z = f.z + 1.154
    e.y = f.y
    e.turn = 1.83
    e.speed = e.mileage = e.rest = e.whirl = 0
  }
  if (p.clean?.e === e) {
    const ride = p.clean
    if (ride.seated) {
      run.promptFor(e, 'Соскочить')
      if (ride.total >= 5.74 && !ride.awarded) {
        run.profile.award('pilot')
        ride.awarded = true
      }
    }
    return true
  }
  if (e.taken) {
    e.rest = 1
    e.taken = e.cleaning = false
  }
  e.whirl = 0
  if (e.rest > 0) {
    e.rest = max(0, e.rest - dt)
    return true
  }
  const track = { x: f.x + 1.371 * sin(1.38 * t), z: f.z + 1.656 * cos(t * 2.174) }
  const follow = p.floor === f && !p.hidden && !p.stagger
  const d = planar(e, p)
  if (follow && !p.spin && !p.burst && !p.paw && d < 2.642) {
    if (run.promptFor(e, 'Оседлать пылесос') && i?.use && !run.handledBox) {
      board(run, e)
      return true
    }
  }
  rollTo(e, follow ? p : track, follow ? (d < 1.541 ? 1.384 : 2.683) : 2.071, dt)
  return false
}
