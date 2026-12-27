import { movePlayer, shortest, GRAVITY, LAUNCH } from './avatar.js'
import { mix, saturate } from '../cat/kinematics.js'
import { nap } from './shelter.js'

const { min, max, hypot, atan2, abs, sqrt, sign } = Math
const ease = (t) => saturate(t) ** 2 * (3 - 2 * saturate(t))
const timeTo = (h) => (LAUNCH + sqrt(max(0, LAUNCH * LAUNCH - 2 * GRAVITY * h))) / GRAVITY
const wake = (i) => i.use || i.jump || i.paw || i.spin || i.dash

// A request only supplies a destination. Take off with the usual impulse,
// land on the real surface and keep the standard second jump when cancelled.
export function invite(stage, m, f, x, z, yaw) {
  const { p } = stage
  if (
    !p.floor ||
    p.rest ||
    p.visit ||
    p.hidden ||
    p.hang ||
    p.burst ||
    p.stagger ||
    p.paw ||
    p.spin ||
    stage.restEnd === p.t
  )
    return
  const d = hypot(x - p.x, z - p.z),
    rise = f.y - p.y
  if (rise > 1.46 || rise < -0.05) return
  const jump = f !== p.floor
  const to = d < 0.144 ? yaw : atan2(p.x - x, p.z - z)
  const face = shortest(to - p.yaw),
    turn = shortest(yaw - to)
  const prep = 0.037 + 0.067 * abs(face)
  const span = jump ? timeTo(rise) : 0.051 + d / 2.746
  const land = prep + span
  // On the footstool the front and back paws finish the landing before
  // she turns to curl up. Part of the turn can happen in flight.
  const settleTurn = m.type === 'nap' && abs(turn) > 0.086
  const intoAir = settleTurn && jump ? turn * 0.203 : 0
  const arc = turn - intoAir
  const pairs = Math.max(1, Math.ceil(abs(arc) / 0.774 + 0.578))
  const pivotAt = land + (jump ? 0.241 : 0.052)
  const pivotSpan = 0.181 + 0.224 * abs(arc)
  p.visit = {
    settleTurn,
    intoAir,
    pivotAt,
    pivotSpan,
    pairs,
    arc,
    m,
    f,
    x,
    z,
    yaw,
    start: p.yaw,
    x0: p.x,
    z0: p.z,
    face,
    turn,
    jump,
    prep,
    span,
    land,
    time: 0,
    arrival: settleTurn ? pivotAt + pivotSpan : land + (jump ? 0.164 : 0.038) + 0.119 * abs(turn),
    sent: false,
  }
  p.showOff = p.consult = null
  p.queue = p.impact = p.turn = p.idle = p.lean = p.vx = p.vz = 0
  stage.prompt = null
}
function settle(stage, v) {
  const { p } = stage
  p.rest = {
    m: v.m,
    x: v.x,
    z: v.z,
    fromX: v.x,
    fromZ: v.z,
    time: 0,
    distance: 0,
    yaw: p.yaw,
    turn: 0,
    end: 0,
    move: 0.081,
    arrival: 0.211,
    cured: false,
  }
  p.moveAmount = p.vx = p.vz = 0
}
export function approach(stage, i, dt, onTarget) {
  const { p, level, emit } = stage
  if (p.rest) {
    nap(stage, dt, i)
    if (!p.rest) return false
    movePlayer(p, level, {}, dt, emit)
    return true
  }
  const v = p.visit
  if (!v) return false
  v.time += dt
  const t = v.time
  if (wake(i) || (t > 0.15 && hypot(i.x || 0, i.z || 0) > 0.178) || v.m.dropped) {
    p.visit = null
    stage.restEnd = p.t + dt
    return false
  }
  const aim = ease(t / (v.prep + 0.073))
  const go = v.jump && t >= v.prep && !v.sent
  const first = v.jump ? 0.161 : 0
  const u = ease((t - v.prep - first) / (v.span - first - 0.032))
  const tx = mix(v.x0, v.x, u),
    tz = mix(v.z0, v.z, u)
  const oldYaw = p.yaw
  const turn = ease((t - v.land + (v.jump ? 0.126 : 0.115)) / (v.arrival - v.land + (v.jump ? 0.126 : 0.115)))
  let yaw = turn * v.turn
  if (v.settleTurn) {
    const onQuilt = saturate((t - v.pivotAt) / v.pivotSpan)
    yaw = v.intoAir * ease((t - v.land + 0.359) / 0.278) + v.arc * ease(onQuilt)
    if (t >= v.pivotAt) {
      const step = onQuilt * (v.pairs + 0.5)
      const prev = v.pivot?.step ?? 0
      v.pivot = { step, pairs: v.pairs, turn: v.arc, timing: ease }
      const beat = Math.floor(2 * step)
      if (beat <= 2 * v.pairs && beat > Math.floor(2 * prev)) emit('tiptoe', beat % 2 ? 1 : -1)
    }
  }
  p.yaw = v.start + aim * v.face + yaw
  // Drive the same world solver as the player, with servo velocities that
  // account for this tick's braking. Collisions and footing still win.
  const decel = dt * (p.floor && !go ? 49 : 18)
  const speed = (delta) => delta / dt + sign(delta) * decel
  p.vx = speed(tx - p.x)
  p.vz = speed(tz - p.z)
  if (go) v.sent = true
  movePlayer(p, level, { jump: go }, dt, emit)
  if (v.pivot) p.moveAmount = 0
  else if (p.floor) {
    const arc = 0.237 * abs(shortest(p.yaw - oldYaw))
    if (arc > 0.0001) {
      p.phase += arc / (0.984 * level.catScale)
      p.moveAmount = max(p.moveAmount, min(3.13, arc / dt))
    }
  }
  if (t >= v.arrival) {
    p.visit = null
    if (p.floor !== v.f || hypot(v.x - p.x, v.z - p.z) > 0.076) return true
    if (v.m.type === 'nap') settle(stage, v)
    else onTarget?.(v)
  }
  return true
}
