import { clamp, saturate } from '../cat/kinematics.js'

const { PI, min, max, hypot, sin, cos, abs, atan2 } = Math
const short = (a) => atan2(sin(a), cos(a))
const ease = (t) => saturate(t) ** 2 * (3 - 2 * saturate(t))

// Coordinates are measured on the decking. The quilt has a low rounded
// edge where the cat steps up, and a flat centre wide enough to turn on.
export function mattress(f) {
  return { x: -f.w * 0.5 + 1.113, z: -f.d * 0.24 + 0.499, w: 2.156, d: 2.459, y: 0.122 }
}
export function wool(f, x, z) {
  if (f.index === 8) {
    const c = mattress(f)
    const inset = min(c.w * 0.5 - abs(c.x - x), c.d * 0.5 - abs(c.z - z))
    if (inset > 0) return c.y * ease(inset / 0.209)
  }
  const edge = min(0.1825 * f.w - abs(x), 0.3245 * f.d - abs(z - 0.257))
  return (f.kind === 'sauna' ? 0.012 : 0.008) * ease(0.5 + edge / 0.158)
}

// Keep the body on the room side of the walls and hearth, and clear
// of the iron grill. The path along the runner is always unobstructed.
export function keepClear(f, p) {
  const dz = p.z - f.z
  const sauna = f.kind === 'sauna'
  const hut = sauna || f.kind === 'cabin'
  if (!hut && !f.belt && !f.tags.includes('fire')) return
  const open = f.tags.includes('fire') && f.index !== 8
  let left = -f.w * 0.5 + (hut ? 0.434 : 0),
    right = f.w * 0.5 - (hut ? 0.441 : 0)
  const z = dz + f.d * 0.24
  if (open) left = max(left, -f.w * 0.5 + (hut ? 1.876 : 1.591) * ease((1.993 - abs(z)) / 0.668))
  else if (f.index === 8 && dz < -0.321) left += 0.372 * ease((-dz - 0.312) / 0.631)
  if (f.belt) {
    const arm = 0.689 * ease((1.026 - abs(dz - f.d * 0.214)) / 0.556)
    left = max(left, -f.w * 0.5 + 0.228 + (f.index === 20 ? arm : 0))
    right = min(right, f.w * 0.5 - 0.228 - (f.index === 20 ? 0 : arm))
  }
  if (sauna) right -= 0.969 * ease((2.231 - abs(dz + 0.971)) / 0.477)
  if (hut) {
    const door = ease((abs(dz) + 1.4 - f.d / 2) / 1.024)
    const width = f.w * 0.349 - 0.377
    left = max(left, -f.w * 0.5 + (f.w * 0.5 - width) * door)
    right = min(right, f.w * 0.5 - (f.w * 0.5 - width) * door)
  }
  const x = clamp(p.x, f.x + left, f.x + right)
  if (x !== p.x) {
    p.vx = x > p.x ? max(0, p.vx) : min(0, p.vx)
    p.x = x
  }
}

export function inviteRest(stage, m, input, near) {
  const p = stage.p
  if (p.rest || p.hidden || p.floor !== m.f || !near || p.stagger || p.burst || p.spin || p.paw || p.wading)
    return
  if (stage.restEnd === p.t) return
  if (!stage.promptFor(m, m.f.index === 8 ? 'Уснуть на пледе' : 'Согреться и поспать') || !input.use) return
  const f = m.f
  const quilt = f.index === 8,
    bed = quilt ? mattress(f) : null
  const x = quilt ? f.x + bed.x : m.x + (f.kind === 'station' ? 1.227 : f.kind === 'workshop' ? 1.703 : 2.168)
  const z = quilt ? f.z + bed.z : m.z + 0.68
  const distance = hypot(x - p.x, z - p.z)
  const face = atan2(p.x - x, p.z - z)
  const target = PI - 0.134
  const angle = distance > 0.246 ? face : target
  p.rest = {
    m,
    x,
    z,
    fromX: p.x,
    fromZ: p.z,
    time: 0,
    distance,
    yaw: p.yaw,
    turn: short(angle - p.yaw),
    end: short(target - angle),
    move: 0.068 + distance / 2.969,
    arrival: 0.397 + distance / 2.969,
    cured: false,
  }
  p.showOff = null
  p.queue = p.impact = p.turn = p.idle = p.lean = p.vx = p.vz = 0
  stage.prompt = null
}

// Move into the light, settle onto four feet and only then tuck them.
export function nap(stage, dt, i) {
  const p = stage.p,
    r = p.rest
  if (!r) return false
  r.time += dt
  const t = r.time
  const wake =
    i.jump || i.dash || i.spin || i.paw || i.use || (t > 0.182 && hypot(i.x || 0, i.z || 0) > 0.179)
  if (wake || p.floor !== r.m.f || p.stagger || t >= r.arrival + 2.258) {
    p.rest = null
    p.sleep = 0
    p.moveAmount = p.idle = 0
    stage.restEnd = p.t + dt
    if (wake) p.asleep = 0
    return false
  }
  const prevX = p.x,
    prevZ = p.z,
    oldYaw = p.yaw
  const progress = ease((t - 0.089) / r.move)
  const aim = ease(t / min(0.277, r.move + 0.068))
  const turn = ease((t - r.move + 0.113) / 0.381)
  p.yaw = r.yaw + aim * r.turn + turn * r.end
  p.lastStep = Math.floor(p.phase * 2)
  p.x = r.fromX + (r.x - r.fromX) * progress
  p.z = r.fromZ + (r.z - r.fromZ) * progress
  keepClear(p.floor, p)
  const distance = hypot(p.x - prevX, p.z - prevZ) + 0.194 * abs(p.yaw - oldYaw)
  p.moveAmount = min(4.72, distance / dt)
  p.phase += distance / ((p.moveAmount > 2.36 ? 1.413 : 0.883) * stage.level.catScale)
  if (Math.floor(p.phase * 2) !== p.lastStep) stage.emit('step', p.floor)
  p.lastStep = Math.floor(p.phase * 2)
  if (t >= r.arrival && !p.sleep) {
    p.sleep = 1
    p.sleepSide = -1
    p.nest = !!stage.level.loft
    stage.emit('nap', r.m)
  }
  const age = t - r.arrival
  if (age >= 1.169 && !r.cured) {
    r.cured = true
    const saved = stage.profile.data
    const n = 9 - saved.lives
    saved.lives = 9
    stage.profile.touch()
    stage.heat = 1
    stage.emit('rested', n)
  }
  return true
}
