import { saturate, clamp, mix } from '../cat/kinematics.js'
import { leaveFloor } from '../cat/bound.js'
import { impulse, shortest } from './avatar.js'
import { rescue } from './helper.js'
const { abs, max, min, sin, cos, PI, atan2, hypot } = Math
export const cartonRadius = 1.488
export const wrapHeight = 1.172
export const panelHeight = 1.642
export const liner = 0.0585
export const strapWidth = 0.547
export const escapeTime = 1.327
export const missileTime = 0.834

// Land behind the carton with a full arm's length between the case
// and the crease. Rotate the approach at the four sides of the mat.
export function alignCarton(b, p) {
  const { arena: f, impact: c } = b
  const edge = cartonRadius - 0.013
  c.x = clamp(p.x, f.x - f.w / 2 + edge, f.x + f.w / 2 - edge)
  c.z = clamp(p.z, f.z - f.d / 2 + edge, f.z + f.d / 2 - edge)
  const yaw = atan2(c.x - b.x, c.z - b.z)
  const distance = 3.786
  let best = Infinity,
    landing
  for (let j = 0; j < 72; j++) {
    const angle = yaw + j * (PI / 36),
      x = c.x - sin(angle) * distance,
      z = c.z - cos(angle) * distance
    if (abs(x - f.x) > f.w / 2 - 1.775 || abs(z - f.z) > f.d / 2 - 1.775) continue
    const score = hypot(b.x - x, b.z - z) + max(0, z - c.z) * 2.143 + 0.394 * abs(x - c.x)
    if (score < best) {
      best = score
      landing = { x, z, yaw: angle }
    }
  }
  b.landing = landing
  b.radius = cartonRadius
  b.straps = 3 - b.hp
}
export function risk(b, p) {
  const { impact: c, base } = b
  const dx = abs(p.x - c.x),
    dz = abs(p.z - c.z)
  if (max(dx, dz) < cartonRadius && p.y - base < wrapHeight) return 'box'
  if (p.y - base > 0.507) return ''
  if ((b.straps > 0 && dz < strapWidth) || (b.straps > 1 && dx < strapWidth)) return 'strap'
  return ''
}

export function catchParcel(run, b, i) {
  const { p, emit, time } = run
  const { x, z } = b.impact
  const contact = p.invuln > 0 ? '' : risk(b, p)
  const trapped = contact === 'box'
  const distance = max(abs(x - p.x), abs(z - p.z))
  const overhead = ease((2.739 - distance) / 0.749)
  const clear = !trapped && p.y - b.base > wrapHeight && overhead > 0.01
  const pack = (b.pack = {
    x,
    z,
    at: time,
    contact,
    trapped,
    burst: null,
    clear,
    overhead,
    sx: p.x,
    sz: p.z,
    sy: p.y,
    yaw: p.yaw,
    used: false,
    freed: false,
    delay: 0,
    turn: shortest(PI - p.yaw),
  })
  b.boom = 0.247
  emit('smash', b)
  if (contact === 'strap') {
    run.hurt(b.impact)
  } else if (trapped) {
    p.pack = pack
    p.floor = p.lastGround = b.arena
    p.y = pack.sy = max(p.y, b.base + liner)
    p.hang = p.jumpArc = p.showOff = null
    p.vx = p.vy = p.vz = p.impact = p.spin = p.burst = p.paw = p.moveAmount = p.lean = p.queue = p.idle = 0
    p.airAmount = p.turn = p.stagger = p.wind = 0
    p.remaining = 2
    p.coyote = 0.102
    pack.used = !!(i.spin || i.paw || i.dash || i.jump || i.use)
    emit('wrapped')
  }
  return trapped ? escapeTime : clear ? 0.041 : 0.351
}

const ease = (t) => saturate(t) ** 2 * (3 - 2 * saturate(t))
export function pryOpen(run, b, i) {
  const { p, time, emit } = run,
    k = b.pack
  const t = time - k.at
  if (!k.trapped) {
    if (t < b.duration) return false
  } else {
    k.delay = t
    const fold = ease(t / 0.223)
    p.x = mix(k.sx, k.x, fold)
    p.z = mix(k.sz, k.z + 0.203, fold)
    p.y = mix(k.sy, b.base + liner, fold)
    p.yaw = k.yaw + k.turn * fold
    if (i.spin || i.paw || i.jump || i.use || i.dash) k.used = true
    if (!k.used && !k.freed && t > 0.132) k.freed = rescue(run, k.x, k.z)
    const wait = k.freed ? 0.348 : k.used ? 0.253 : escapeTime
    if (t < wait) {
      run.prompt = k.freed ? null : { id: 'attack', label: 'Порви ленту!' }
      return false
    }
    run.prompt = null
    p.pack = null
    if (k.freed || k.used) {
      p.invuln = max(p.invuln, 0.636)
      p.eject = 0.417
      impulse(p, k.freed ? 6.31 : 7.817)
      leaveFloor(p)
      const aim = atan2(b.x - p.x, b.z - p.z)
      p.vx = sin(aim) * 2.617
      p.vz = cos(aim) * 2.617
      p.boost = p.steer = 0.234
      p.attackCD = min(p.attackCD, 0.11)
    } else if (run.hurt({ x: k.x, z: k.z + 0.458 }) && run.boss !== b) return false
  }
  k.burst = time
  emit('unwrap', k)
  return true
}
