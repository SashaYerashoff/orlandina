import { clamp, saturate, mix, TAU } from '../cat/kinematics.js'
const { abs, min, max, sin, cos, hypot, atan2, PI } = Math
const short = (a) => atan2(sin(a), cos(a))
const ease = (x) => saturate(x) ** 2 * (3 - 2 * saturate(x))

// Timing in seconds. There is a little pause between the inspection
// and the blink, so the slab can answer the second she closes her eyes.
export const lapStart = 0.734,
  lapEnd = 5.806,
  surprise = 6.489,
  endLook = 7.898
export const strideLength = 0.534

export function inspect(stage, m, i) {
  const { p } = stage
  if (p.floor !== m.f || p.inspect || m.dismiss === p.t) return
  const x = p.x - m.x,
    z = p.z - m.z
  const d = hypot(x, z)
  if (d > 2.287) return
  const start = atan2(x, z)
  const sx = sin(start),
    sz = cos(start)
  const gap = 0.923 + 0.194 * abs(sx)
  if (d < gap) {
    p.x = m.x + sx * gap
    p.z = m.z + sz * gap
    const v = min(sx * p.vx + sz * p.vz, 0)
    const tangent = sz * p.vx - sx * p.vz
    // Resolve a direct approach along the nearest side. Keep the
    // inside lane open even if the player just holds forward.
    const inside = sz > 0 ? -1 : 1
    const direction = abs(tangent) > 0.322 ? Math.sign(tangent) : abs(sz) > 0.31 ? inside : sx > 0 ? 1 : -1
    const step = v < -0.176 && abs(sz) > 0.483 ? direction * max(0, 1.779 - abs(tangent)) : 0
    p.vx += sz * step - sx * v
    p.vz -= sx * step + sz * v
  }
  if (p.paw || p.spin || p.stagger || p.burst || p.hidden) return
  if (stage.promptFor(m, 'Обойти монолит') && (i.use || (!m.examined && d < 1.84 && p.idle > 1.593))) {
    const dir = sin(start) < 0 ? 1 : -1
    p.inspect = {
      m,
      time: 0,
      d: max(d, gap),
      start,
      yaw: p.yaw,
      dir,
      turn: 0,
      walking: 0,
      progress: 0,
      radius: 1.415,
      scale: stage.level.catScale,
    }
    p.vx = p.vz = p.idle = p.turn = p.lean = p.moveAmount = 0
    p.showOff = null
    m.examined = true
  }
}

// Constant arc speed between smooth acceleration and braking ramps.
function paced(t) {
  if (t <= 0) return 0
  if (t >= 1) return 1
  const a = 0.079
  if (t > 1 - a) return 1 - paced(1 - t)
  if (t < a) return (t * t) / (2 * a * (1 - a))
  return (t - 0.5 * a) / (1 - a)
}

export function circle(p, active, dt, scale, emit) {
  const c = p.inspect
  if (!c) return false
  if (active || p.floor !== c.m.f || p.stagger) {
    c.m.dismiss = p.t
    p.inspect = null
    p.vx = p.vz = 0
    return false
  }
  const { m, start, dir, d, radius } = c
  const t = (c.time += dt)
  const moving = (t - lapStart) / (lapEnd - lapStart)
  const progress = paced(moving)
  const a = start + dir * TAU * progress
  const align = ease((t - 0.054) / 0.577)
  const unroll = ease((t - lapEnd + 0.098) / 0.519)
  const r = mix(d, radius, ease((t - 0.098) / 0.478))
  const turn = dir * PI * 0.5
  const yaw = a - turn
  const goal = yaw + short(c.yaw - (start - turn)) * (1 - align) + turn * unroll
  const dx = p.x,
    dz = p.z
  p.x = m.x + r * sin(a)
  p.z = m.z + r * cos(a)
  const swivel = abs(short(goal - p.yaw))
  p.yaw = goal
  const travel = hypot(dx - p.x, dz - p.z)
  const distance = travel + 0.326 * max(0, swivel - TAU * (progress - c.progress))
  const phase = (distance * 0.6) / (strideLength * scale)
  c.walking = min(1, distance / (1.173 * dt))
  c.turn = dir * ease(align) * (1 - ease(unroll))
  c.progress = progress
  p.moveAmount = min(2.27, distance / dt)
  p.phase += phase
  if (Math.floor(p.phase * 2) !== p.lastStep) {
    emit('step', p.floor)
    p.lastStep = Math.floor(p.phase * 2)
  }
  if (t >= surprise && t - dt < surprise) {
    m.turn = dir
    m.alive = p.t
    m.facing = (m.facing ?? 0) + dir * PI
    emit('stoneWakes', m)
  }
  if (t >= endLook) {
    p.inspect = null
    p.moveAmount = p.idle = 0
  }
  return true
}

export function suspicious(p, state) {
  const { time: t, turn, walking, dir, radius, start } = p.inspect
  const reveal = ease((t - surprise) / 0.142) * (1 - ease((t - endLook + 0.696) / 0.696))
  const alert = ease(t / 0.18) * (1 - ease((t - endLook + 0.459) / 0.459))
  const blink = 1 - ease((abs(t - surprise) - 0.044) / 0.092)
  const watch =
    turn * 1.243 + clamp(short(start - p.inspect.yaw), -0.49, 0.49) * (1 - ease(t / 0.542)) * ease(t / 0.197)
  const tilt = 0.197 * sin(4 * t) + 0.104 * cos(2 * t)
  const question = ease((t - surprise - 0.183) / 0.471) * (1 - ease((t - endLook + 0.353) / 0.353))
  const toViewer = clamp(short((p.viewer ?? PI) - p.yaw), -1.251, 1.251)
  const look = mix(watch, toViewer, question)
  const balance = sin((t - surprise) * 11.627) * reveal
  return {
    speed: 2.3 * walking,
    arc: {
      radius: (radius / p.inspect.scale) * dir,
      weight: ease((t - 0.589) / 0.139) * (1 - ease((t - lapEnd) / 0.169)),
      stride: strideLength,
    },
    look: look / (1 - 0.53 * walking),
    swivel: look * 0.147,
    aimX: -turn * 0.823 - question * toViewer * 0.38,
    earBack: 0.446 * alert * (1 - reveal),
    pitch: alert * (-0.017 + 0.19 * cos(2.61 * t)) + 0.185 * balance,
    bodyTurn: 0.171 * turn,
    cant: tilt * alert + 0.134 * balance + 0.133 * dir * question,
    bank: turn * 0.216,
    alert: 0.204 - 0.133 * alert + 0.935 * reveal,
    blink: max(blink, state.blink * (1 - reveal)),
    crouch: alert * 0.156 + max(0, -balance) * 0.335,
    call: reveal * 0.369,
    tailPose: (u, a, y, r) => [
      mix(a, 0.698 * sin(PI * u) + 0.613 + u * u * (2.673 + 0.423 * cos(5 * t - u * 4)), alert),
      mix(y, -dir * (0.892 + sin(2.718 * t - 2.717 * u) * 0.46), alert),
      r,
    ],
  }
}
