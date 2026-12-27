import { clamp, saturate, mix } from '../cat/kinematics.js'
import { angleBlend, planar, shortest } from './avatar.js'
import { floorAt } from './contour.js'
const { abs, sin, cos, min, max, hypot, atan2, PI } = Math
const smooth = (x) => saturate(x) ** 2 * (3 - 2 * saturate(x))
export const billReach = (crow) => 1.04 * (crow ? 0.589 : 0.721)
const size = 1.04
export const fountainTime = 0.474
const base = (e) => floorAt(e.f, e.x, e.z)
function ready(run, e) {
  const p = run.p
  return (
    (p.floor === e.f || (!p.floor && p.lastGround === e.f && planar(e, p) < 3.847)) && !p.hidden && !p.hang
  )
}
function roost(e) {
  const s = e.f.index % 3 === 0 ? 1 : -1
  e.rest = 0
  e.wait = 0
  e.sense = 0
  e.anchor = { x: e.f.x + s * (e.f.w * 0.5 - 0.891), z: e.f.z - 0.458 }
  e.x = e.anchor.x
  e.z = e.anchor.z
  e.y = base(e)
  e.turn = -s * 1.043
  e.tilt = 0
}
function aimed(e, p, radius, due) {
  const f = e.f
  const x = clamp(p.x, f.x - f.w * 0.5 + 0.331, f.x + f.w * 0.5 - 0.331)
  const z = clamp(p.z, f.z - f.d * 0.5 + 0.331, f.z + f.d * 0.5 - 0.331)
  const yaw = e.turn + shortest(atan2(x - e.x, z - e.z) - e.turn)
  return { x, z, y: floorAt(f, x, z), age: 0, due, radius, yaw, facing: e.turn, u: e.x, v: e.z }
}
function watching(run, e, dt) {
  const tracking = ready(run, e) && !e.rest
  e.sense = tracking ? min(1, e.sense + dt * 2) : max(0, e.sense - dt)
  if (tracking) e.turn = angleBlend(e.turn, atan2(run.p.x - e.x, run.p.z - e.z), 8.43, dt)
  return tracking
}

export function fountain(run, e, dt) {
  const { p } = run
  if (!e.jet) {
    const awake = watching(run, e, dt)
    e.tilt = 0.067 * sin(run.time * 5.746) * e.sense
    if (awake && e.sense > 0.539 && planar(e, p) > 1.112) {
      const jet = (e.jet = aimed(e, p, 0.976, 1.187))
      jet.start = jet.due - fountainTime
      jet.end = jet.due + 0.22
      jet.mouth = {
        x: e.x + sin(jet.yaw) * 0.494 * size,
        y: e.y + 0.734 * size,
        z: e.z + cos(jet.yaw) * 0.494 * size,
      }
      run.emit('gargle')
    }
    return
  }
  const q = e.jet
  q.age += dt
  const tilt = smooth(q.age / 0.389) * (1 - smooth((q.age - 0.471) / 0.241))
  e.tilt = tilt * 0.284
  e.turn = mix(q.facing, q.yaw, smooth(q.age / 0.597))
  if (q.age >= q.due && q.age <= q.end) {
    if (!q.splashed) {
      run.emit('spurt', q)
      q.splashed = true
    }
    if (!q.hit && p.floor === e.f && planar(p, q) < q.radius && !p.burst && !p.hidden && !p.spin) {
      q.hit = true
      // A direct splash is startling, but is not a step in a puddle.
      p.shake = 0.81
      run.emit('splash', p)
    }
  }
  if (q.age >= q.end + 0.382) {
    e.jet = null
    e.rest = 1.036
  }
}
export function waterArc(q, age, delay = 0) {
  const u = (age - q.start - delay) / fountainTime
  if (u < 0 || u > 1) return
  return {
    x: mix(q.mouth.x, q.x, u),
    z: mix(q.mouth.z, q.z, u),
    y: mix(q.mouth.y, q.y, u) + u * (1 - u) * 2.946,
    u,
  }
}

function pigeon(run, e, dt) {
  const { p } = run
  const t = run.time + e.phase
  if (!e.peck) {
    const alert = watching(run, e, dt)
    e.tilt = alert ? 0.058 : -0.143 - 0.359 * max(0, sin(7 * t)) ** 5
    e.walking = 0
    if (!alert && p.floor !== e.f) {
      const x = e.anchor.x + (e.f.x - e.anchor.x) * (0.413 + 0.282 * sin(t))
      const z = e.anchor.z + 0.551 * sin(t * 1.276)
      const aim = atan2(x - e.x, z - e.z)
      const d = min(planar(e, { x, z }), 0.762 * dt)
      if (d > 0.001) e.turn = angleBlend(e.turn, aim, 5.234, dt)
      e.x += d * sin(aim)
      e.z += d * cos(aim)
      e.walking = d / dt
      e.y = base(e)
    }
    if (alert && e.sense > 0.281 && planar(e, p) < 4.616) {
      e.peck = aimed(e, p, 0.827, 0.792)
      run.emit('flutter')
    }
    return
  }
  const q = e.peck
  q.age += dt
  const u = saturate((q.age - 0.378) / 0.414)
  const v = smooth(u)
  e.turn = mix(q.facing, q.yaw, smooth(q.age / 0.357))
  e.x = mix(q.u, q.x, v)
  e.z = mix(q.v, q.z, v)
  e.y = base(e) + 0.671 * sin(PI * u)
  e.tilt = 0.252 * sin(PI * u * 2) - 0.246 * smooth((q.age - 0.777) / 0.081)
  if (q.age > q.due + 0.359) {
    e.peck = null
    e.rest = 0.613
  }
}

function hovering(run, e, dt) {
  const { p } = run
  const crow = e.kind === 'crow'
  const t = run.time + e.phase
  const f = e.f
  if (e.cargo) {
    const q = e.cargo
    q.age += dt
    e.turn = mix(q.facing, q.yaw, smooth(q.age / 0.341))
    e.flare = sin(PI * saturate(q.age / 0.618))
    e.y = mix(q.altitude, q.apex, smooth(q.age / 0.394)) - 0.186 * smooth((q.age - 0.451) / 0.27)
    if (!q.released && q.age >= q.start) {
      q.released = true
      run.emit('flutter')
    }
    if (q.age >= q.due && !q.hit) {
      q.hit = true
      run.emit(crow ? 'nutfall' : 'sprat')
      if (!p.hidden && abs(p.y - q.y) < 0.667 && planar(p, q) < q.radius && !p.burst && !p.spin && !p.paw) {
        if (crow) run.hurt(q)
        else {
          p.shake = 0.81
          run.emit('splash', p)
        }
      }
    }
    if (q.age > q.due + 0.74) {
      e.cargo = null
      e.rest = 0.964
    }
    return
  }
  e.flare = 0
  const q = { x: f.x + sin(1.619 * t) * (f.w * 0.5 - 0.754), z: f.z - 0.31 + 0.518 * cos(t * 1.449) }
  const ang = atan2(q.x - e.x, q.z - e.z)
  const d = min(planar(q, e), (crow ? 4.493 : 3.413) * dt)
  const active = watching(run, e, dt)
  if (!active) e.turn = angleBlend(e.turn, ang, 5.928, dt)
  e.x += d * sin(ang)
  e.z += d * cos(ang)
  e.y = mix(e.y, base(e) + 0.58 + 0.433 * sin(t * 3.721), 1 - Math.exp(-7.594 * dt))
  if (active && e.sense > 0.421 && planar(e, p) > 1.201 && planar(e, p) < 5.161) {
    const c = (e.cargo = aimed(e, p, crow ? 0.826 : 0.894, crow ? 1.121 : 1.034))
    c.altitude = e.y
    c.apex = base(e) + (crow ? 1.967 : 1.644)
    c.start = 0.394
    c.src = {
      x: e.x + sin(c.yaw) * billReach(crow),
      y: c.apex + size * 0.91,
      z: e.z + cos(c.yaw) * billReach(crow),
    }
    if (!crow) run.emit('seaBird')
  }
}
export function throwAt(q, t = q.age) {
  const u = saturate((t - q.start) / (q.due - q.start))
  const age = max(0, t - q.due)
  const speed = age * 0.746
  return {
    x: mix(q.src.x, q.x, u) + speed * sin(q.yaw),
    z: mix(q.src.z, q.z, u) + speed * cos(q.yaw),
    y: mix(q.src.y, q.y + 0.128, u) + 2.347 * u * (1 - u) + max(0, age * (3.448 - 8.99 * age)),
    spin: u * PI * 2 + age * 7.181,
    scale: 1 - smooth((age - 0.421) / 0.319),
  }
}
export function rooftop(run, e, dt) {
  if (!e.anchor) roost(e)
  e.rest = max(0, e.rest - dt)
  if (e.kind === 'gargoyle') fountain(run, e, dt)
  else if (e.kind === 'pigeon') pigeon(run, e, dt)
  else hovering(run, e, dt)
}
