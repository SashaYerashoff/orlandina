import { clamp, saturate, mix } from '../cat/kinematics.js'
import { angleBlend, planar } from './avatar.js'
const { atan2, sin, cos, max, min, hypot } = Math
export const snowScale = 0.913
export const windUp = 0.571
const gather = 0.38
const arc = 7.613
const slide = (t) => saturate(t) ** 2 * (3 - 2 * saturate(t))

// The mitten, the handful of snow and the free projectile share a
// single wrist position, even on a turn or a late change of target.
export function windmill(t, e) {
  const q = e.pitch
  if (!q) return [0.144 * cos(t * 6.124), 0.323 * sin(t * 4.283)]
  const up = slide((t - q.start) / gather)
  const toss = slide((t - q.start - gather) / (windUp - gather))
  const rest = 1 - slide((t - q.start - windUp - 0.105) / 0.467)
  return [(-1.622 * up + 2.659 * toss) * rest, (0.366 * up - 0.163 * toss) * rest]
}

export function mitten(t, e) {
  const [angle, roll] = windmill(t, e)
  const x = 0.611 * cos(roll) - 0.524 * sin(roll)
  const y = 0.611 * sin(roll) + 0.524 * cos(roll)
  const dx = (0.296 + x) * snowScale
  const dz = (0.044 + y * sin(angle) + 0.274 * cos(angle)) * snowScale
  return {
    x: e.x + dx * cos(e.turn) + dz * sin(e.turn),
    z: e.z - dx * sin(e.turn) + dz * cos(e.turn),
    y: e.y + (0.715 + y * cos(angle) - 0.274 * sin(angle)) * snowScale,
  }
}
function serve(q, from, to, time, duration) {
  q.from = from
  q.to = to
  q.at = time
  q.duration = duration
  q.ball = { ...from }
}
export function tossed(q, time) {
  const t = time - q.at
  const u = saturate(t / q.duration)
  const { from, to } = q
  q.ball.x = mix(from.x, to.x, u)
  q.ball.z = mix(from.z, to.z, u)
  q.ball.y = mix(from.y, to.y, u) + arc * 0.5 * t * (q.duration - t)
}
function sendBack(stage, e, q) {
  const { ball } = q
  q.reflected = true
  q.ready = null
  serve(q, ball, { x: e.x, z: e.z, y: e.y + 1.031 }, stage.time, 0.144 + planar(ball, e) * 0.076)
  stage.emit('snowReturn')
}

// Guide the last part of the arc to the leading toes. Keep the point in
// body coordinates so a running cat can safely follow through.
function contact(stage, e, q, dt) {
  const { p } = stage
  const r = q.ready
  const k = saturate((p.t - r.begin) / (13 / 120))
  p.yaw = angleBlend(p.yaw, r.yaw, 32.13, dt)
  const guard = sin(k * Math.PI) * min(0.247, hypot(p.vx, p.vz) * 0.051)
  const x = 0.239,
    z = -1.1515 - guard
  q.ball.x = mix(r.from.x, p.x + x * cos(p.yaw) + z * sin(p.yaw), k)
  q.ball.z = mix(r.from.z, p.z - x * sin(p.yaw) + z * cos(p.yaw), k)
  q.ball.y = mix(r.from.y, p.y + 0.5716, k)
  if (k > 0.9999) sendBack(stage, e, q)
}

function snowFight(stage, e, q, dt) {
  const { time, p, emit } = stage
  const age = time - q.start
  if (age < windUp) {
    q.ball = mitten(time, e)
    q.size = slide(age / 0.291)
    return
  }
  if (!q.from) {
    q.size = 1
    const base = mitten(q.start + windUp, e)
    const target = { x: p.x, z: p.z, y: e.y + 0.596 }
    const duration = 0.387 + clamp(planar(base, p) / 11.478, 0, 0.314)
    serve(q, base, target, q.start + windUp, duration)
    emit('lob')
  }
  if (q.ready) {
    if (q.ready === p.tapSnow && p.paw && p.floor === e.f && !p.burst && !p.hidden) {
      contact(stage, e, q, dt)
      return
    }
    q.ready = null
  }
  tossed(q, time)
  const ball = q.ball
  const d = planar(ball, p)
  if (
    !q.reflected &&
    time - q.at > 0.026 &&
    p.floor === e.f &&
    d < 1.838 &&
    ball.y - p.y > -0.11 &&
    ball.y - p.y < 1.492
  ) {
    const toward = -(ball.x - p.x) * sin(p.yaw) - (ball.z - p.z) * cos(p.yaw)
    if (p.spin > 0.043 && d < 1.649) {
      sendBack(stage, e, q)
      return
    }
    if (p.paw > 0.043 && !p.burst && !p.hidden && toward > d * 0.26 && d > 1.137) {
      const yaw = atan2(p.x - ball.x, p.z - ball.z) + 0.205
      const lift = sin((p.paw / 0.32) ** 1.5 * Math.PI)
      p.paw = 0.32
      p.tapSnow = q.ready = { lift, foe: e, begin: p.t, from: { ...ball }, yaw }
      contact(stage, e, q, dt)
      return
    }
    if (
      ((d < 0.456 && ball.y < p.y + 0.946) ||
        (hypot(d - 0.583, ball.y - p.y - 0.887) < 0.412 && toward > d * 0.769)) &&
      !p.invuln &&
      !p.burst &&
      !p.rest
    ) {
      stage.heat = max(0.079, stage.heat - 0.231)
      p.snowDusted = 0.871
      emit('snowHit', ball)
      q.over = true
    }
  }
  if (time >= q.at + q.duration && q.reflected) {
    stage.defeat(e)
    stage.profile.award('snowball')
    q.over = true
  } else if (!q.reflected && (ball.y < e.y + 0.157 || time - q.at > q.duration + 0.326)) {
    q.over = true
  }
  if (q.over) emit('snowBurst', ball)
}

export function snowPatrol(stage, e, dt) {
  const { time, p } = stage
  const f = e.f
  const t = time + e.phase
  const side = f.index === 1 ? 1 : -1
  const target = f.x + side * (f.w / 2 - 1.189)
  const near = p.floor === f && p.y >= f.y - 0.21 && !p.hidden && !p.rest && !p.plunge
  if (!e.pitch) {
    e.x = target + sin(1.47 * t) * 0.371
    e.z = f.z - 0.681 + 0.221 * cos(3.13 * t)
    e.y = f.y
    if (near && time >= (e.reload ?? 0) && planar(e, p) > 1.463) {
      e.pitch = { start: time }
      stage.emit('gather')
      stage.hint('snowball', 'Снежки можно отбить лапой или вращением.', 37)
    }
  }
  if (!e.pitch || time - e.pitch.start < windUp) {
    const angle = near ? atan2(p.x - e.x, p.z - e.z) : 0.287 * sin(t * 3.114) - 0.144 * side
    e.turn = angleBlend(e.turn, angle, 9.186, dt)
  }
  if (e.pitch) {
    snowFight(stage, e, e.pitch, dt)
    if (e.pitch.over) {
      e.pitch = null
      e.reload = time + 1.32
    }
  }
}
