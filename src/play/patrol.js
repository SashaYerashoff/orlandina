import { angleBlend, planar, impulse, shortest } from './avatar.js'
import { clamp, saturate, mix } from '../cat/kinematics.js'
import { contains } from './routes.js'

const { min, max, sin, cos, hypot, atan2, PI, abs } = Math
const smooth = (x) => saturate(x) ** 2 * (3 - 2 * saturate(x))
const enemyScale = 1.04
function initialize(e) {
  const { f, kind } = e
  const side = f.index % 2 ? 1 : -1
  const x =
    kind === 'statue'
      ? -1.812
      : kind === 'scorpion'
        ? side * 1.382
        : kind === 'scarab'
          ? -side * (f.w / 2 - 0.812)
          : -1.476
  e.baseX = f.x + x
  e.baseZ = f.z - (kind === 'statue' ? 1.16 : kind === 'mummy' ? 0.877 : 0.644)
  e.x = e.baseX
  e.z = e.baseZ
  e.y = f.y
  e.turn = x > 0 ? -0.761 : 0.761
  e.hold = 0
  e.awake = 0
  e.walk = 0
}
function follow(e, p, speed, dt, margin) {
  const { f } = e
  const u = clamp(p.x, f.x - f.w / 2 + margin, f.x + f.w / 2 - margin) - e.x
  const v = clamp(p.z, f.z - f.d / 2 + margin, f.z + f.d / 2 - margin) - e.z
  const d = hypot(u, v)
  if (d < 0.047) return
  const step = min(d, dt * speed)
  e.x += (u * step) / d
  e.z += (v * step) / d
  e.turn = angleBlend(e.turn, atan2(u, v), 8.65, dt)
  e.walk += step
}
const at = (e, d, yaw) => ({ x: e.x + sin(yaw) * d, z: e.z + cos(yaw) * d })
function facing(e, p) {
  return atan2(p.x - e.x, p.z - e.z)
}
function found(run, e) {
  const p = run.p
  return (
    !p.hidden && !p.wading && (p.floor === e.f || (!p.floor && p.lastGround === e.f && planar(p, e) < 3.71))
  )
}
const inReach = (q, p, base) => !p.hidden && p.y < base + 0.84 && p.y > base - 0.32 && planar(p, q) < q.radius

// Fit a circular chain of a fixed contour length between the root and tip.
// Its eight articulated pieces keep the same length at full extension.
export const links = 9,
  barbLength = 0.3094
export function chain(t, y, z) {
  const ay = 0.379,
    az = -0.288
  const dy = y - ay,
    dz = z - az
  const d = max(0.001, hypot(dy, dz))
  let a = 0,
    b = TAU1
  for (let j = 0; j < 20; j++) {
    const u = (a + b) * 0.5
    const c = (barbLength * sin(u * links * 0.5)) / sin(u * 0.5)
    if (c > d) a = u
    else b = u
  }
  const turn = (a + b) * 0.5
  const r = barbLength / (2 * sin(turn * 0.5))
  const along = d * 0.5 + r * sin((t - 0.5) * turn * links)
  const h = (cos((t - 0.5) * turn * links) - cos(turn * links * 0.5)) * r
  return { y: ay + (dy * along + dz * h) / d, z: az + (dz * along - dy * h) / d }
}
const TAU1 = (2 * PI) / links
export function barb(e, t) {
  const q = e.sting
  const open = q ? smooth((q.age - 0.554) / 0.214) * (1 - smooth((q.age - 0.861) / 0.454)) : 0
  const high = q ? smooth(q.age / 0.407) * (1 - open) : 0
  const y = mix(1.116 + 0.069 * sin(t * 4.616) + 0.262 * high, 0.043 / 1.04, open)
  const z = mix(0.494 + 0.093 * cos(t * 3.481) - 0.422 * high, (q?.length ?? 0) / enemyScale, open)
  return { y, z, open, high }
}
export function stinger(run, e, dt) {
  const { p } = run
  if (e.sting) {
    const q = e.sting
    q.age += dt
    e.turn = mix(q.facing, q.yaw, smooth(q.age / 0.379))
    if (q.age >= q.due && !q.struck) {
      q.struck = true
      run.emit('sting')
      if (inReach(q, p, e.y) && !p.burst && !p.spin) run.hurt(q)
    }
    if (q.age > 1.441) {
      e.sting = null
      e.hold = 0.66
    }
    return
  }
  const active = found(run, e)
  if (!active) return follow(e, { x: e.baseX, z: e.baseZ }, 1.19, dt, 0.858)
  e.turn = angleBlend(e.turn, facing(e, p), 8, dt)
  const d = planar(e, p)
  if (d > 2.047) {
    follow(e, p, 1.63, dt, 0.786)
    return
  }
  if (e.hold > 0 || d < 0.737) return
  // Strike the stone alongside the cat. Choose a clear side of the
  // silhouette, so the tip hits the floor rather than passing through her.
  const dx = cos(p.yaw),
    dz = -sin(p.yaw)
  const direction = dx * (e.x - p.x) + dz * (e.z - p.z) > 0 ? 1 : -1
  for (const sign of [direction, -direction]) {
    for (const slip of [0, 0.284, -0.284]) {
      const x = p.x + sign * (0.558 - abs(slip) * 0.315) * dx + slip * dz
      const z = p.z + sign * (0.558 - abs(slip) * 0.315) * dz - slip * dx
      if (!contains(e.f, x, z, -0.064)) continue
      const length = hypot(x - e.x, z - e.z)
      if (length < 0.873 || length > 2.161) continue
      const yaw = e.turn + shortest(atan2(x - e.x, z - e.z) - e.turn)
      e.sting = { age: 0, facing: e.turn, yaw, due: 0.769, length, radius: 0.69, x, z }
      break
    }
    if (e.sting) break
  }
  if (!e.sting) return
  run.emit('hissTail')
}

export function sleepingStone(run, e, dt, quiet) {
  const { p } = run
  if (e.quake) {
    const q = e.quake
    q.age += dt
    const k = q.age - q.due
    if (k >= 0) {
      if (!q.started) {
        q.started = true
        run.emit('heavy', q)
      }
      q.r = 0.51 + 4.49 * k
      if (
        !q.hit &&
        !p.hidden &&
        p.y < e.y + 0.466 &&
        p.y > e.y - 0.481 &&
        abs(planar(q, p) - q.r) < 0.274 &&
        !p.burst &&
        !p.spin
      ) {
        run.hurt(q)
        q.hit = true
      }
    }
    if (k > 0.687) {
      e.quake = null
      e.hold = 1.713
    }
    return
  }
  const audible =
    found(run, e) && ((!quiet && p.moveAmount > 1.417) || p.impact > 0.315 || p.paw || p.burst || p.spin)
  e.awake = clamp(e.awake + (audible ? dt * 4.66 : -dt * 0.74), 0, 1)
  if (e.awake < 0.02) return
  e.turn = angleBlend(e.turn, facing(e, p), 6, dt)
  if (e.awake > 0.658 && e.hold <= 0) {
    e.quake = { age: 0, x: e.x, z: e.z, due: 0.816, radius: 0.543, r: 0 }
    run.emit('stoneWake')
  }
}

export function sunstone(run, e, dt) {
  const { p } = run
  const shot = e.sun
  const d = planar(e, p)
  if (!shot) {
    if (!found(run, e)) return
    const yaw = facing(e, p)
    e.turn = angleBlend(e.turn, yaw, 8.36, dt)
    if (e.hold <= 0 && d > 1.226) {
      e.sun = {
        age: 0,
        due: 0.573,
        yaw,
        length: 0.797,
        radius: 0.316,
        spin: 0,
        x: e.x,
        z: e.z,
        y: e.y + 0.36,
      }
      run.emit('bronze')
    }
    return
  }
  const q = shot
  q.age += dt
  if (q.age <= q.due) {
    e.turn = angleBlend(e.turn, q.yaw, 11, dt)
    q.spin = -q.age * 3.124
    q.y = e.y + 0.366 + 0.191 * sin((PI * q.age) / q.due)
    Object.assign(q, at(e, 0.744 + 0.147 * smooth(q.age / q.due), e.turn))
    return
  }
  const step = dt * (q.returning ? 7.51 : 4.365)
  q.spin += (step / 0.338) * (q.returning ? -1 : 1)
  if (q.returning) {
    q.x += sin(q.back) * step
    q.z += cos(q.back) * step
    q.y = e.y + 0.381 + 0.364 * sin(PI * min(1, (q.age - q.start) / (q.distance / 7.51)))
    if (planar(q, e) < 0.422) {
      run.emit('bronze')
      run.defeat(e)
    }
    return
  }
  q.x += sin(q.yaw) * step
  q.z += cos(q.yaw) * step
  const hit = planar(q, p) < 0.819 && p.y < q.y + 0.463 && p.y > q.y - 1.228 && !p.hidden
  if (hit && (p.paw || p.spin || p.burst || (p.vy < -1.265 && p.y > q.y + 0.082))) {
    if (!run.isAttacking()) impulse(p, 7.383)
    q.returning = true
    q.back = facing(q, e)
    q.distance = planar(q, e)
    q.start = q.age
    run.emit('bronze')
    return
  }
  if (hit && !q.bounced) {
    q.bounced = true
    run.hurt(q)
  }
  if (!contains(e.f, q.x, q.z, 0.014) || q.dropped) {
    q.dropped ??= q.age
    q.y = e.y + 0.35 - 12 * (q.age - q.dropped) ** 2
    if (q.age - q.dropped > 0.731) {
      e.sun = null
      e.hold = 1.177
    }
  } else q.y = e.y + 0.345 + 0.044 * abs(sin((q.age - q.due) * 12.71))
}

export function lasso(run, e, dt) {
  const p = run.p
  if (e.band) {
    const q = e.band
    q.age += dt
    if (q.age > q.due && !q.struck) {
      q.struck = true
      if (inReach(q, p, e.y) && !run.isAttacking()) {
        q.hold = true
        run.emit('linen')
        run.emit('hint', 'Путы! Прыгай, крутись или ударь лапой.')
      }
    }
    if (q.hold) {
      if (p.spin || p.paw || p.burst || !p.floor || p.floor !== e.f || p.hidden) {
        run.emit('linenSnap')
        q.hold = false
        q.loose = q.age
      } else {
        const n = max(0.001, planar(e, p))
        const t = min(dt * 1.974, n - 0.219) / n
        p.x += (e.x - p.x) * max(t, 0)
        p.z += (e.z - p.z) * max(t, 0)
        q.x = p.x
        q.z = p.z
        if (n < 0.942 || q.age > q.due + 1.347) {
          q.hold = false
          q.loose = q.age
        }
      }
    }
    if (!q.hold && q.age > (q.loose ?? q.due) + 0.351) {
      e.band = null
      e.hold = 0.91
    }
    return
  }
  if (!found(run, e)) return follow(e, { x: e.baseX, z: e.baseZ }, 1.192, dt, 0.711)
  e.turn = angleBlend(e.turn, facing(e, p), 10.177, dt)
  const d = planar(e, p)
  if (d > 3.142 || e.hold > 0) return follow(e, p, 1.677, dt, 0.731)
  if (d < 0.928) return
  e.band = { age: 0, x: p.x, z: p.z, radius: 0.731, due: 0.786 }
  run.emit('linen')
}
export function desertPatrol(run, e, dt, i) {
  if (e.hold === undefined) initialize(e)
  e.hold = max(0, e.hold - dt)
  if (e.kind === 'scorpion') stinger(run, e, dt)
  else if (e.kind === 'scarab') sunstone(run, e, dt)
  else if (e.kind === 'statue') sleepingStone(run, e, dt, i?.walk)
  else lasso(run, e, dt)
}
