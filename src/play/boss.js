import { clamp, saturate, mix } from '../cat/kinematics.js'
import { mint, circulate, aimPaw } from './coins.js'
import { alignCarton, catchParcel, pryOpen, missileTime } from './carton.js'
import { alignGull, circle, gale, gust, landTime, stoop } from './swoop.js'
import { looseEnd, reachCloth, unwind } from './spool.js'
import { shortest, planar } from './avatar.js'
const { sin, cos, hypot, PI } = Math

export function createBoss(level, defeated = false) {
  const f = level.last
  return {
    id: level.id,
    arena: f,
    phase: defeated ? 'done' : 'wait',
    fighting: false,
    time: 0,
    duration: 1,
    hp: defeated ? 0 : 3,
    x: f.x,
    y: f.y + (level.id === 0 ? 1.87 : 0),
    z: f.z - 2.85,
    base: f.y,
    home: f.z - 2.85,
    roll: 0,
    yaw: 0,
    turn: 0,
    impact: { x: f.x, z: f.z },
    shots: [],
    rope: null,
    traps: [],
    flash: 0,
    dead: defeated,
    radius: 1.55,
    cycle: 0,
    weak: false,
    serial: -1,
    boom: 0,
  }
}
const hints = [
  'Уйди из-под пикирующей чайки. Бей лапой {paw}, когда она сядет.',
  'После броска фараона хватай бинт {use} и тяни рывком {dash}.',
  'Верни монету вращением {spin} или перепрыгни залп.',
  'Выбеги из квадрата или перепрыгни коробку. Дождись, когда робот растеряется.',
]
function next(b, phase, t) {
  b.phase = phase
  b.duration = t
  b.time = 0
  b.fromX = b.x
  b.fromY = b.y
  b.fromZ = b.z
  b.fromYaw = b.yaw
  b.weak = phase === 'dizzy'
}
function damage(b, run) {
  b.hp--
  b.rope = null
  b.flash = 0.21
  b.cycle++
  b.shots.length = 0
  b.traps.length = 0
  run.emit('bossHit', b)
  if (b.id === 0 && b.hp <= 0) run.emit('scatterCry')
  if (b.hp <= 0) {
    b.dead = true
    b.fighting = run.p.encounter = false
    next(b, 'fall', 1.45)
    run.win()
  } else next(b, 'recover', 1.51)
}
function target(b, p) {
  if (b.id === 3) {
    alignCarton(b, p)
    return
  }
  const { arena: f } = b
  b.impact.x = clamp(p.x, f.x - f.w * 0.5 + 2, f.x + f.w * 0.5 - 2)
  b.impact.z = clamp(p.z, f.z - f.d * 0.5 + 2, f.z + f.d * 0.5 - 2)
  if (b.id === 2) aimPaw(b)
  if (b.id === 0) alignGull(b)
}

function attack(b, run) {
  b.boom = 0.41
  const point = b.id === 2 || b.id === 0 ? b.impact : b
  const p = run.p,
    near = planar(point, p) < b.radius
  if (near && p.y < b.base + 0.87) run.hurt(point)
  if (b.id === 2) b.traps.push({ x: point.x, z: point.z, y: b.base + 0.1, r: 0, v: 5.86, t: 0 })
  run.emit('smash', b)
  if (b.id === 1) looseEnd(b)
  if (b.id === 0) {
    b.strike = { ...b.impact, yaw: b.yaw, age: 0 }
    run.emit('roofStrike')
  }
  next(b, 'dizzy', b.id === 1 ? 4 : 2.65)
}
function hazards(b, run, dt) {
  if (b.shots.length && circulate(run, b, dt)) {
    next(b, 'dizzy', 3.371)
    return true
  }
  for (const ring of b.traps) {
    ring.t += dt
    ring.r += dt * ring.v
    if (Math.abs(planar(ring, run.p) - ring.r) < 0.32 && run.p.y < b.base + 0.43 && !ring.hit) {
      ring.hit = true
      run.hurt(ring)
    }
  }
  while (b.traps.length && b.traps[0].r > 12) b.traps.shift()
}

export const showPiece = -2.793
function followGold(run) {
  const { p, ending, level } = run
  if (!p.floor || p.spin || p.paw || p.burst || Math.hypot(p.vx, p.vz) > 0.18) return
  const age = 2.4 - ending
  if (!p.prize) {
    const turn = shortest(showPiece - p.yaw)
    const pairs = Math.max(1, Math.ceil(Math.abs(turn) / 0.519))
    const duration = Math.min(1.184, Math.max((pairs + 0.5) * 0.167, 0.289))
    p.prize = { turn, pairs, yaw: p.yaw, dx: 0, dz: 0, scale: level.catScale, begin: age, duration }
  }
  const v = p.prize
  v.age = age
  const u = saturate((age - v.begin) / v.duration)
  v.step = u * (v.pairs + 0.5)
  p.yaw = v.heading = v.yaw + v.turn * u
  p.vx = p.vz = 0
}
export function tickBoss(run, i, dt) {
  const b = run.boss,
    p = run.p,
    f = b.arena
  if (run.ending) followGold(run)
  if (b.phase === 'done') return
  b.time += dt
  if (b.id === 0) {
    if (b.strike) b.strike.age += dt
    p.gust = Math.max(0, (p.gust ?? 0) - 3.972 * dt)
    p.brace = Math.max(0, (p.brace ?? 0) - 4.21 * dt)
  }
  b.boom = Math.max(0, b.boom - dt)
  b.flash = Math.max(0, b.flash - dt)
  if (b.phase === 'wait') {
    if (p.floor !== f) return
    b.fighting = p.encounter = true
    p.showOff = null
    if (b.id !== 0) b.y = b.base
    next(b, 'ready', 1.39)
    run.emit('bossIntro', { title: run.level.site.boss, line: hints[b.id] })
    if (b.id === 0) run.emit('gullLaugh')
    return
  }
  const t = saturate(b.time / b.duration),
    blend = t * t * (3 - 2 * t)
  if (b.phase === 'fall') {
    b.y = b.base + sin(t * PI) * 0.91
    b.roll = t * PI * 1.72
    if (b.id === 0) {
      const takeoff = saturate((t - 0.121) / 0.879)
      const dir = b.fromX > 0 ? -1 : 1
      b.y = b.base + 1.274 * sin(t * PI) + 6.117 * t * t
      b.z = b.fromZ - 7.871 * t * t
      b.x = b.fromX + dir * 6.324 * t * t
      b.roll = dir * 0.481 * sin(takeoff * PI)
      b.yaw =
        b.fromYaw +
        shortest(dir * 2.412 - b.fromYaw) * saturate(takeoff * 2.1) ** 2 * (3 - 2 * saturate(takeoff * 2.1))
    }
    if (t >= 1) next(b, 'done', 1)
    return
  }
  if (b.fighting) {
    p.z = Math.min(p.z, f.z + f.d * 0.5 - 0.19)
    // During a boss fight retreat is still possible via the pause menu.
    if (hazards(b, run, dt) || run.boss !== b) return
  }
  switch (b.phase) {
    case 'ready':
      b.y =
        b.id === 0
          ? mix(b.fromY, b.base + 1.87, blend) + sin(b.time * 5) * 0.22
          : b.base + 0.075 * sin(b.time * 5)
      b.yaw = Math.atan2(p.x - b.x, p.z - b.z)
      if (t >= 1) {
        if (b.id === 0 && b.hp < 3) {
          next(b, 'gust', gale(run, b))
          break
        }
        if (b.id === 2) {
          mint(run, b)
          next(b, 'volley', 1.957 - 0.094 * (3 - b.hp))
          break
        }
        target(b, p)
        if (b.id !== 3) b.radius = [1.49, 1.66, 1.88][b.id]
        else b.pack = null
        next(b, 'warn', 1.39 - (3 - b.hp) * 0.125)
        run.emit('warn', b)
      }
      break
    case 'gust':
      gust(run, b, i, dt)
      if (t >= 1) {
        b.breaths = null
        target(b, p)
        b.radius = b.hp === 1 ? 1.677 : 1.55
        next(b, 'warn', b.hp === 1 ? 1.11 : 1.237)
        run.emit('warn', b)
      }
      break
    case 'volley':
      b.y = b.base + 0.063 * sin(t * PI)
      b.roll = 0.042 * sin(t * PI * 5) * (1 - t)
      if (t >= 1 && !b.shots[0]?.returned) {
        target(b, p)
        b.radius = 1.88
        next(b, 'warn', 1.39 - (3 - b.hp) * 0.125)
        run.emit('warn', b)
      }
      break
    case 'warn':
      if (t < 0.35) target(b, p)
      if (b.id === 0) {
        circle(b, t)
        alignGull(b)
      } else {
        b.roll = 0.06 * sin(23 * b.time) * (b.id === 3 ? 1 - t : 1)
        if (b.id !== 2) b.yaw = Math.atan2(b.impact.x - b.x, b.impact.z - b.z)
        b.y = b.base + (b.id === 3 ? 0.8 * t : 0.1 * sin(t * PI))
      }
      if (t >= 1) {
        b.launchYaw = b.yaw
        next(b, 'charge', b.id === 0 ? landTime : b.id === 3 ? missileTime : 0.64)
        if (b.id === 0) run.emit('diveCall')
        if (b.id === 3) run.emit('throwLid', b)
      }
      break
    case 'charge':
      if (b.id === 0) {
        stoop(b, t)
        if (t >= 1) attack(b, run)
        break
      }
      b.x = mix(b.fromX, (b.landing ?? b.impact).x, blend)
      b.z = mix(b.fromZ, (b.landing ?? b.impact).z, blend)
      b.y = mix(b.fromY, b.base, t * t) + sin(PI * t) * 1.82
      b.roll = 0
      if (b.id === 3) {
        b.yaw = b.launchYaw + shortest(b.landing.yaw - b.launchYaw) * blend
        if (t >= 1) next(b, 'sealed', catchParcel(run, b, i))
      } else if (t >= 1) attack(b, run)
      break
    case 'sealed':
      if (pryOpen(run, b, i)) next(b, 'dizzy', b.pack.trapped ? 3.248 : 2.891)
      break
    case 'dizzy':
      b.roll =
        b.id === 0
          ? 0
          : b.id === 2
            ? b.jammed
              ? 0.021 * sin(b.time * 9.471)
              : 0
            : b.id === 3
              ? 0.039 * sin(b.time * 8)
              : 0.17 + 0.049 * sin(b.time * 8)
      const near =
        b.id === 0 || (b.id === 2 && !b.jammed) ? Math.min(planar(b, p), planar(b.impact, p)) : planar(b, p)
      if (b.id === 1) {
        if (reachCloth(run, b, i, dt)) {
          next(b, 'unwind', 0.993)
          return
        }
      } else if (
        p.serial !== b.serial &&
        run.isAttacking() &&
        near < (p.spin ? 2.67 : 2.27) &&
        p.y < b.base + 1.87
      ) {
        b.serial = p.serial
        damage(b, run)
        return
      } else if (near < 2.78) run.prompt = { id: 'attack', label: 'Удар лапой' }
      if (t >= 1 && b.time >= b.duration) {
        b.rope = null
        p.tug = null
        next(b, 'recover', 1.33)
      }
      break
    case 'unwind':
      unwind(run, b, t, dt)
      if (t >= 1) damage(b, run)
      break
    case 'recover':
      b.x = mix(b.fromX, sin(b.cycle * 3.86) * 1.27, blend)
      b.z = mix(b.fromZ, b.home, blend)
      b.y = b.base + sin(PI * t) * 1.75 + (b.id === 0 ? blend * 1.83 : 0)
      if (b.id === 0 || b.id === 1)
        b.yaw = b.fromYaw + shortest(Math.atan2(p.x - b.x, p.z - b.z) - b.fromYaw) * blend
      b.roll = (b.id === 2 || b.id === 0 ? 0 : 0.17) * (1 - t)
      if (t >= 1) next(b, 'ready', 0.59)
      break
  }
}
