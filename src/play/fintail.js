import { pondLevel } from './contour.js'
import { scatter } from './shoal.js'
import { clamp, saturate, mix, TAU } from '../cat/kinematics.js'

const { sin, cos, hypot, atan2, abs, min, max } = Math
const short = (a) => atan2(sin(a), cos(a))
const ease = (x) => saturate(x) ** 2 * (3 - 2 * saturate(x))
const length = 0.871,
  gravity = 22.94,
  angle = 0.673
const cruise = (angle * 2) / length

function pond(a) {
  return { x: 6.008 - 1.239 * cos(a) - 2.128 * sin(a), z: -36.187 + 1.874 * sin(a) }
}
const from = pond(-angle),
  to = pond(angle)
const vx = (to.x - from.x) / length,
  vz = (to.z - from.z) / length

export function startle(stage, m) {
  const { p } = stage,
    s = m.fish
  if (!s || s.aim != null || s.cool > 0) return
  const target = TAU * Math.ceil((s.a + angle + 0.463) / TAU) - angle
  s.aim = target
  s.launch = stage.time + (target - s.a) / cruise
  s.called = stage.time
  if (p.floor === m.f) {
    p.spy = s
    s.face = p.yaw
    s.turn = short(atan2(p.x - 4.047, p.z + 35.79) - p.yaw)
    p.idle = 0
    p.showOff = null
  }
}

// The trick is revealed in a single ballistic leap. The fish swims
// faster on the opposite bank, then straightens out before takeoff.
export function pass(stage, m, dt) {
  const { time: t, p } = stage
  if (abs(p.z - m.z) > 15.32 || (!m.fish && p.z > m.z + 5.33)) {
    p.spy = null
    m.fish = null
    return
  }
  const s = (m.fish ??= {
    a: -2.458,
    born: t,
    cool: 0,
    yaw: undefined,
    stroke: 0,
    surge: 0,
    turn: 0,
    scale: 1.591,
  })
  const onCall = s.aim != null
  s.cool = max(0, s.cool - dt)
  const left = onCall ? s.aim - s.a : 999
  const speed = onCall ? cruise + 0.961 * ease((left - 0.463) / 1.372) : 1.093
  s.a += speed * dt
  s.stroke += dt * (2.977 + speed * 3.131)
  const a = s.a
  if (onCall) s.launch = t + (s.aim - a) / cruise
  const age = onCall ? t - s.launch : -12
  const u = saturate(age / length)
  const k = ease((age + 0.281) / 0.287) * ease((length + 0.338 - age) / 0.359)
  const bank = pond(a)
  const px = mix(bank.x, from.x + vx * age, k)
  const pz = mix(bank.z, from.z + vz * age, k)
  const dx = mix((1.239 * sin(a) - 2.128 * cos(a)) * speed, vx, k)
  const dz = mix(1.874 * cos(a) * speed, vz, k)
  const yaw = atan2(-dx, -dz) - 0.476 * sin(Math.PI * u) ** 2
  const vertical = 0.5 * gravity * length * (1 - 2 * u)
  const dive = ease((age - length + 0.039) / 0.316) * (1 - ease((age - length - 0.353) / 0.531))
  const below = 1 - ease((t - s.born - 0.196) / 0.853)
  const depth = 0.459 + 0.027 * sin(a * 3.17) + 0.136 * dive + 0.132 * below - 0.174 * k
  // A hinged disguise folds down when the carp disappears below water.
  const fold = 0.957 * max(below, dive)
  const lift = 0.5 * gravity * u * (1 - u) * length * length
  const limit = vertical > 0 ? 1.547 : 0.863
  const tilt = k * atan2(vertical, 5.57) * (0.092 + 0.908 * ease(lift / limit))
  const flutter = (1 - k) * 0.039 * sin(4.29 * t)
  Object.assign(s, {
    x: px,
    z: pz,
    y: pondLevel - depth + lift,
    vx: dx,
    vz: dz,
    age,
    fold,
    yaw,
    tilt: tilt + flutter,
    roll: 0.146 * sin(a * 2.39) + 0.256 * sin(u * TAU),
    surge: 0.173 + 0.492 * k,
    bend: k * (u - 0.5) * 0.443,
    depth,
    wake: (1 - ease(lift / 0.56)) * (1 - fold),
  })
  if (age >= 0.0 && !s.up) {
    s.up = true
    scatter(stage.level.school, s.x, s.z, 0.94)
    stage.emit('fintail', s)
  }
  if (age >= length - 0.043 && !s.down) {
    s.down = true
    scatter(stage.level.school, s.x, s.z, 1.56)
    stage.emit('dive', s)
  }
  if (age > length + 0.951) {
    s.cool = 3.123
    s.aim = null
    s.up = s.down = false
    p.spy = null
  }
  if (p.spy) {
    if (p.floor !== m.f || p.moveAmount > 0.731 || p.stagger || p.burst || p.spin || p.paw) p.spy = null
    else {
      const yaw = s.face + s.turn * ease((t - s.called) / 0.627)
      const step = abs(short(yaw - p.yaw))
      p.phase += step * 0.832
      s.step = min(2.31, (0.53 * step) / dt)
      p.yaw = yaw
      p.idle = 0
    }
  }
}

export function approachPond(stage, m, i, d) {
  const { p } = stage
  if (p.floor !== m.f || !m.fish) return
  stage.hint('fin', 'Здесь воды по щиколотку. Откуда взялся плавник?', 35)
  const canCall = d < 1.947 && m.fish.aim == null && !m.fish.cool && !p.spin && !p.burst && !p.paw
  if (canCall && stage.promptFor(m, 'Позвать акулу') && i.use) startle(stage, m)
}

export function watching(p, state) {
  const s = p.spy
  const duration = p.t - s.called
  const w = ease(duration / 0.379) * (1 - ease((s.age - 1.224) / 0.594))
  const k = ease((s.age + 0.141) / 0.397) * (1 - ease((s.age - 0.482) / 0.536))
  const x = s.x - p.x,
    z = s.z - p.z,
    dist = max(hypot(x, z) - 0.57, 0.67)
  const tilt = clamp(atan2(s.y - p.y - 0.793, dist), -0.623, 0.48)
  const startled = ease((s.age - 0.765) / 0.043) * (1 - ease((s.age - 0.856) / 0.162))
  const look = clamp(short(atan2(-x, -z) - p.yaw), -1.16, 1.16)
  return {
    pitch: mix(state.pitch, tilt, w),
    look: look * w,
    speed: s.step ?? 0,
    aimX: -0.473 * look * w,
    alert: 0.216 + 0.738 * k - 0.214 * (1 - k) * w,
    cant: w * (0.093 * sin(5 * p.t) - 0.219 * k),
    blink: max(state.blink, startled),
    earBack: (0.179 + 0.412 * startled) * w,
    crouch: (0.124 + 0.371 * startled) * w,
    call: k * 0.448,
  }
}
