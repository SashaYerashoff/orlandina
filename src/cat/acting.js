import { climbing } from '../play/climb.js'
import { digProgress, scrapeAt, pullOff } from '../play/gravel.js'
import { watching } from '../play/fintail.js'
import { suspicious } from '../play/monolith.js'
import { bound } from './bound.js'
import { clamp, saturate, mix, TAU } from './kinematics.js'
const { abs, sin, cos, PI, max, min } = Math
const smooth = (x) => saturate(x) ** 2 * (3 - 2 * saturate(x))
const ramp = (t, a, b) => smooth((t - a) / (b - a))
const windowed = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d))
const wave = (t, a, b) => sin(PI * saturate((t - a) / (b - a))) ** 2
const foot = 0.09092

// Values are expressed in the same units as the skeleton. Each posture
// supplies a moving target for the four distal joints; the limb solver is
// still responsible for every elbow, wrist, knee and hock.
function curled(k, t, sitting = false, side = 1) {
  return (v, pitch, yaw, twist) => {
    const sag = (sitting ? -0.302 : -0.538) * (1 - ramp(v, 0.22, 0.47)) - 0.029
    const wrap = 0.382 + 2.518 * ramp(v, 0.01, 0.456) + 0.901 * ramp(v, 0.84, 1)
    const tip = 0.134 * sin(2.94 * t - 6 * v) * ramp(v, 0.58, 0.96)
    return [mix(pitch, sag + tip, k), mix(yaw, side * wrap, k), mix(twist, 0, k)]
  }
}

export function sleeping(k, t, side = 1) {
  const pulse = sin(t * 2.7 + 0.51)
  const awake = 1 - k
  const relax = ramp(k, 0.08, 0.91)
  const feet = []
  for (const s of [1, -1]) {
    feet.push({
      x: s * 0.163,
      z: -0.898 + s * 0.018,
      y: foot + 0.074 * (s === 1 ? wave(k, 0.004, 0.437) : wave(k, 0.469, 0.95)),
      flex: -0.016,
      toe: 0,
      weight: k,
    })
  }
  for (const s of [1, -1]) {
    feet.push({
      x: s * 0.254,
      z: 0.146 + s * 0.012,
      y: foot + 0.043 * (s === -1 ? wave(k, 0.097, 0.46) : wave(k, 0.472, 0.866)),
      flex: 1.082,
      toe: 0,
      weight: k,
    })
  }
  return {
    feet,
    drop: k * (0.716 + 0.007 * pulse),
    hips: 0.09 * k,
    spine: 0.092 * k,
    chest: -0.022 * k,
    bow: (-1.32 - 0.059 * sin(t * 3.1) + 0.01 * pulse) * k,
    pitch: -0.198 * k,
    look: 0.068 * k,
    cant: -0.137 * k,
    earBack: 0.088 * k,
    blink: ramp(k, 0.229, 0.841),
    alert: 0.277 * awake,
    tailPose: curled(relax, t, false, side),
  }
}

export function nested(k, t) {
  const a = sleeping(k, t, -1)
  const curl = ramp(k, 0.05, 0.996)
  a.pelvisTurn = -0.589 * curl
  a.lumbarTurn = 0.012 * curl
  a.bodyTurn = 0.618 * curl
  a.swivel = 0.589 * curl
  a.look = 1.609 * curl
  a.cant = -0.28 * curl
  a.tailPose = (v, p, y, r) => {
    const relax = ramp(k, 0.08, 0.91)
    const down = -0.531 * (1 - ramp(v, 0.23, 0.47)) - 0.061 + 0.068 * ramp(v, 0.57, 0.67)
    const curl =
      0.576 + 1.977 * ramp(v, 0.012, 0.329) + 0.809 * ramp(v, 0.216, 0.776) + 0.358 * ramp(v, 0.84, 1)
    const tick = 0.198 * sin(3.41 * t + 4.99 * v) * ramp(v, 0.687, 1)
    return [mix(p, down - 0.062 * tick, relax), mix(y, -curl + tick, relax), mix(r, 0, relax)]
  }
  for (let j = 0; j < 4; j++) {
    const s = j % 2 === 0 ? 1 : -1
    const f = j < 2
    const x = (f ? 0.087 : 0) + s * (f ? 0.148 : 0.194)
    const z = (f ? -0.743 : 0.149) + s * (f ? -0.104 : 0.101)
    a.feet[j].x = x
    a.feet[j].z = z
  }
  return a
}

export function stretching(k, t) {
  const feet = []
  for (const s of [1, -1])
    feet.push({
      x: s * 0.203,
      z: -1.308 + s * 0.048,
      y: foot + 0.123 * (s === 1 ? wave(k, 0.036, 0.513) : wave(k, 0.515, 0.963)),
      flex: -0.279,
      toe: 0,
      weight: k,
    })
  for (const s of [1, -1])
    feet.push({
      x: s * 0.206,
      z: 0.797 + s * 0.037,
      y: foot + 0.041 * (s === -1 ? wave(k, 0.058, 0.466) : wave(k, 0.533, 0.94)),
      flex: 0.05,
      toe: 0,
      weight: k,
    })
  return {
    feet,
    drop: 0.031 * k,
    hips: -0.493 * k,
    spine: -0.615 * k,
    chest: -0.46 * k,
    bow: -0.58 * k,
    pitch: -0.424 * k,
    earBack: 0.188 * k,
    alert: 0.22,
    blink: k,
    tailPose: (v, p, y, r) => {
      const arch = 0.94 + 1.026 * sin(PI * v) + 0.28 * v
      return [mix(p, arch + 0.18 * sin(2.3 * t - 5 * v), k), mix(y, 0.451 * sin(2 * t - 3 * v), k), r]
    },
  }
}

export function washing(k, t, rub = 0) {
  const reach = ramp(k, 0.18, 0.98)
  const feet = [
    {
      anchor: [0, -0.289, -0.604],
      x: 0.018,
      y: -0.05 - 0.059 * (1 - rub),
      z: 0.103 + 0.023 * (1 - rub),
      flex: -0.545,
      toe: 0.082 + 0.068 * rub,
      weight: reach,
    },
    { x: -0.192, y: foot, z: -0.43, flex: -0.112, toe: 0, weight: k },
    { x: 0.247, y: foot, z: 0.158, flex: 1.086, toe: 0, weight: k },
    { x: -0.247, y: foot, z: 0.161, flex: 1.086, toe: 0, weight: k },
  ]
  return {
    feet,
    drop: 0.729 * k,
    hips: 0.65 * k,
    spine: 0.674 * k,
    chest: 0.112 * k,
    look: -0.246 * k,
    bow: (-0.611 - 0.091 * rub) * k,
    pitch: (-0.835 + 0.127 * rub) * k,
    cant: -0.092 * k,
    bank: -0.212 * k,
    pleasure: rub * reach,
    curl: 0.218,
    blink: k,
    alert: 0.072,
    tailPose: curled(k, t, true),
  }
}

export function offended(t, weight) {
  const j = weight
  const phase = sin(t * 41.51)
  const feet = [
    {
      x: 0.224 + 0.051 * phase,
      y: 0.433 + 0.128 * phase,
      z: -0.743 - 0.116 * phase,
      flex: -0.51 + 0.193 * phase,
      toe: -0.31 + 0.273 * phase,
      weight: j,
    },
  ]
  return {
    feet,
    earBack: 0.832 * j,
    cant: 0.126 * j,
    look: -0.218 * j,
    pitch: -0.341 * j,
    bank: -0.441 * j,
    call: 0.774 * j,
    hiss: 1,
    alert: 0.384 - 0.486 * j,
    blink: 0.183 * j,
  }
}

export function cold(t, k) {
  const feet = []
  for (const s of [1, -1]) {
    const beat = sin(t * 4.32 + (s * PI) / 2)
    const lift = smooth((beat - 0.029) / 0.81) * k
    feet.push({
      x: 0.208 * s,
      y: 0.341 + 0.032 * cos(t * 46),
      z: -0.637,
      flex: -0.664,
      toe: -0.632,
      weight: lift,
    })
  }
  return {
    feet,
    frozen: k,
    cant: k * 0.039 * sin(t * 47),
    earBack: 0.461 * k,
    pitch: -0.12 * k,
    bank: -0.417 * k * cos(t * 4.32),
    crouch: 0.337 * k,
    alert: 0.151,
    call: k * 0.481 * max(0, sin(2.68 * t)) ** 7,
  }
}

export function tailHunt(t, k) {
  const lunge = wave(t, 14.563, 15.235)
  const snap = wave(t, 14.733, 15.006)
  const track = windowed(t, 12.181, 13.191, 15.711, 16.62) * k
  const eye = windowed(t, 11.971, 12.449, 15.764, 16.26)
  return {
    chest: 0.012 * track,
    bodyTurn: -0.203 * track,
    look: -(1.732 + 0.384 * lunge) * track,
    // Turn the nape into the lunge so her nose just misses the tail.
    swivel: -(0.439 + 0.317 * lunge) * track,
    pitch: (-0.217 + 0.039 * lunge) * track,
    bank: 0.457 * track,
    crouch: track * 0.279 + lunge * 0.213,
    alert: 0.248 + 0.643 * eye,
    earBack: 0.081,
    aimX: 0.318 * eye,
    gaze: -0.215 * eye,
    cant: track * (0.121 + 0.093 * sin(7 * t)),
    call: 0.536 * snap,
    blink: wave(t, 14.894, 15.129),
    pleasure: 0.297 * lunge,
    tailPose: (v, p, y, r) => {
      const whip = 0.231 * sin(t * 9.234 - 5 * v) * v
      const arc = 0.091 + 0.226 * cos(v * 5.12) + 0.219 * sin(t * 7.7 - v * 4) * v + 0.121 * lunge
      const chase =
        0.593 +
        1.794 * ramp(v, 0, 0.257) +
        0.513 * ramp(v, 0.22, 0.825) +
        whip +
        lunge * (0.432 - 0.448 * ramp(v, 0.009, 0.251))
      return [mix(p, arc, track), mix(y, chase, track), r]
    },
  }
}

// The box rim is at 0.83 in world units. The head comes up to peek
// before the ears fold down again. Tail curls vertically inside the box.
export function peeking(t, age) {
  const jump = saturate((age - 0.05) / 0.646)
  const apex = 4 * jump * (1 - jump)
  const down = ramp(age, 0.497, 0.766)
  const peek = down * (0.5 + 0.5 * sin(age * 2.15 - 0.913)) ** 2
  const curious = down * wave((age + 1.39) % 6.413, 1.56, 4.896)
  const swirl = sin(t * 1.613)
  return {
    speed: 0,
    air: apex,
    vY: 8.98 * (1 - 2 * jump),
    paw: 0,
    swing: 0,
    bank: 0,
    crouch: wave(age, 0, 0.171) * 0.541,
    drop: down * (0.518 - 0.211 * peek - 0.037 * curious),
    hips: 0.063 * down,
    spine: 0.083 * down,
    chest: 0.196 * down,
    bow: 0.143 * down,
    cant: -0.223 * curious,
    pitch: down * (0.181 + 0.159 * curious),
    look: down * (0.39 * swirl - 0.471 * curious),
    aimX: down * 0.617 * sin(t * 3.438),
    alert: 0.67 + peek * 0.33,
    earBack: down * 0.19 * (1 - peek) + apex * 0.54,
    tailPose: (v, p, y, r) => {
      const arch = 1.521 + 0.174 * sin(PI * v) + 0.459 * ramp(v, 0.512, 1)
      const turn = 0.86 + 0.83 * sin(t * 3.536 - 4 * v)
      return [mix(p, arch, down), mix(y, turn, down), r]
    },
  }
}

export function leapIntoBox(p, root, state) {
  const age = p.hideTime
  const jump = saturate((age - 0.05) / 0.646)
  const along = ramp(age, 0.092, 0.592)
  const { x, y, z, yaw } = p.hideStart
  const center = mix(yaw, Math.PI - 0.397, ramp(age, 0.049, 0.608))
  const arc = 4 * jump * (1 - jump)
  root.position.set(mix(x, p.x, along), mix(y, p.y + 0.043, along) + 1.285 * arc, mix(z, p.z, along))
  const sway = p.hidden.wobble || 0
  root.position.y += Math.abs(sway) * 0.048
  root.rotation.set(0, center, 0.037 * sway, 'YXZ')
  const peek = peeking(p.t, age)
  if (p.hidden.besideMaz) {
    const interest = ramp(age, 0.78, 1.34)
    peek.look = mix(peek.look, -0.679 + 0.087 * sin(p.t * 3.1), interest)
    peek.pitch += 0.247 * interest
    peek.aimX = mix(peek.aimX, -0.48, interest)
  }
  peek.cant -= 0.099 * sway
  peek.drop -= 0.078 * Math.abs(sway)
  return Object.assign(state, peek)
}

// When an idle is interrupted only its pose fades. Player input takes
// effect immediately, independently of the visual recovery.
export function voluntaryMotion(p, dt, active, emit) {
  const unoccupied =
    p.floor &&
    !p.encounter &&
    !p.stagger &&
    !p.hidden &&
    !active &&
    !p.sleep &&
    !p.spin &&
    !p.burst &&
    !p.paw &&
    !p.shake &&
    p.freeze < 0.4
  if (unoccupied && Math.hypot(p.vx, p.vz) < 0.28) {
    p.idle += dt
    if (p.idle > 2.65) {
      const age = p.idle
      if (!p.showOff) {
        const to = (p.viewer ?? PI - 0.089) - p.yaw
        const delta = Math.atan2(sin(to), cos(to))
        p.showOff = { yaw: p.yaw, delta, age, weight: 1, pace: 0 }
      }
      const actor = p.showOff
      const look = ramp(age, 2.65, 3.966)
      const chase = ramp(age, 13.349, 15.674)
      const rest = ramp(age, 15.798, 16.598)
      const next = actor.yaw + actor.delta * look + (rest * -0.354 - 0.041 * look) - TAU * chase
      const step = abs(next - p.yaw)
      actor.pace = Math.min(3.43, (step / dt) * 0.81)
      if (step > 0.00001) p.phase += step * 0.826
      p.yaw = next
      actor.age = age
      actor.weight = 1
      if (emit) quietCues(actor, dt, emit)
    }
  } else {
    p.idle = 0
  }
  if (p.showOff && p.idle < 2.65) {
    p.showOff.weight = max(0, p.showOff.weight - dt * (p.floor ? 6.6 : 10.81))
    p.showOff.pace = 0
    if (!p.showOff.weight) p.showOff = null
  }
  p.asleep = clamp(p.asleep + dt * (p.sleep ? 2.3 : -5.21), 0, 1)
}

export function balancing(ride, t) {
  const { load = 0, firm = 0, push = 0, turn } = ride
  // Brace with the forefeet somewhat wider. As the line snaps taut,
  // straighten at the elbow first, then open the digits for takeoff.
  const stretch = ramp(turn, 0.766, 1)
  const crouch = 0.098 + load * 0.864
  const reach = 0.003 + stretch * 0.084
  const front = (s) => ({
    x: (0.206 + 0.039 * load) * s,
    y: foot,
    z: -0.624 - reach,
    flex: -0.197 * load,
    toe: 0,
    weight: firm,
  })
  const rear = (s) => ({
    x: s * (0.204 + 0.017 * load),
    y: foot,
    z: 0.504 + 0.091 * stretch,
    flex: 0.491 * load,
    toe: 0,
    weight: firm,
  })
  const curl = sin(t * 3.19)
  return {
    feet: [front(1), front(-1), rear(1), rear(-1)],
    crouch,
    alert: 0.476 + 0.316 * stretch,
    hips: -0.049 * load,
    spine: -0.025 * load,
    bow: 0.047 + 0.079 * load,
    chest: stretch * 0.057 - 0.068 * load,
    pitch: 0.144 + 0.124 * load,
    earBack: 0.219 + 0.141 * load,
    look: 0.092 * curl,
    tailSide: 0.56 + 0.161 * push,
    blink: wave(turn, 0.276, 0.617) * 0.927,
    bank: 0.176 * push,
    call: 0.133 * stretch,
  }
}
function longJump(p) {
  const wind = p.flight === 'wind'
  const q = saturate(1 - p.wind / p.gliding)
  const k = windowed(q, 0, 0.148, 0.711, 1)
  const bat = sin(q * 8.46)
  const fore = (s) => ({
    x: s * (wind ? 0.362 : 0.284),
    y: 0.448 + s * 0.062 * bat,
    z: wind ? -1.053 : -1.361,
    flex: wind ? -0.341 : -0.219,
    toe: wind ? -0.37 : 0.038,
    weight: k,
  })
  const hind = (s) => ({
    x: s * 0.26,
    y: 0.319 + s * 0.113 * bat,
    z: wind ? 0.74 : 1.291,
    flex: wind ? 0.53 : -0.221,
    toe: wind ? -0.51 : -0.658,
    weight: k,
  })
  return {
    feet: [fore(1), fore(-1), hind(1), hind(-1)],
    crouch: 0,
    speed: 0,
    alert: 0.598 + 0.281 * k,
    cant: bat * 0.214 * k,
    bank: bat * 0.491 * k,
    pitch: (0.276 - 0.497 * q) * k,
    bow: 0.049 * k,
    hips: -0.084 * k,
    chest: 0.081 * k,
    look: 0.151 * k * bat,
    call: (wind ? 0.66 : 0.43) * k,
    earBack: k * (wind ? 0.281 : 0.39),
    tailPose: (v, a, yaw, twist) => [
      mix(a, 0.059 + 0.306 * sin(q * 7 - v * 6), k),
      mix(yaw, 0.358 * cos(q * 7.28 + v * 3.16), k),
      twist,
    ],
  }
}
export function scrape(p) {
  const age = 0.32 - p.paw
  const pull = digProgress(age)
  const lift = wave(age, 0.0, scrapeAt) * 0.278 + wave(age, pullOff, 0.32) * 0.136
  const k = windowed(age, 0, scrapeAt, pullOff, 0.32)
  const press = sin(pull * PI)
  const feet = [
    {
      x: 0.193 + 0.106 * pull,
      y: foot + lift,
      z: -1.198 + 0.787 * pull,
      flex: -0.178 - 0.231 * lift,
      toe: -0.678 * lift,
      weight: k,
    },
    { x: -0.239, y: foot, z: -0.534, flex: -0.081, toe: 0, weight: k },
    { x: 0.214, y: foot, z: 0.688, flex: 0.194, toe: 0, weight: k },
    { x: -0.218, y: foot, z: 0.662, flex: 0.253, toe: 0, weight: k },
  ]
  return {
    feet,
    swing: 0,
    paw: 0,
    speed: 0,
    crouch: 0.354 * k,
    alert: 0.552 + 0.267 * press,
    hips: -0.144 * k,
    spine: -0.21 * k,
    chest: -0.174 * k,
    bow: -0.391 * k,
    pitch: -0.408 * k,
    look: -0.136 * k,
    bank: -0.448 * k,
    cant: 0.126 * k,
    blink: 0.283 * lift,
    gaze: -0.59 * k,
    earBack: 0.176 * press,
  }
}
export function tapGlaze(p) {
  const age = 0.32 - p.paw
  const { d, size } = p.tapBell ?? p.tapVase ?? p.tapStone
  // The cord is narrow enough to strike with the toe pads. The jars and
  // stones are wider, so the sole needs to meet their front surface.
  const surface = p.tapBell ? 0.079 : 0.35921 + (size - 1.034) * 0.219
  return tapAt(age, d, surface)
}

export function tapAt(age, d, surface) {
  const k = windowed(age, 0, 0.112, 0.137, 0.32)
  const right = windowed(age, 0, 0.077, 0.142, 0.318)
  const advance = (d * 0.995 - surface) / 0.605 - 0.161
  const lift = wave(age, 0, 0.245)
  const feet = [
    {
      x: 0.189 + 0.045 * lift,
      z: -advance,
      y: 0.624 + 0.014 * lift,
      flex: -0.441 + 0.223 * k,
      toe: -0.065,
      weight: k,
    },
  ]
  return {
    feet,
    pitch: -0.241 * right,
    look: 0.277 * right,
    bank: -0.311 * right,
    cant: -0.137 * k,
    paw: k,
    swing: 0.736 * k,
    alert: 0.496 + 0.396 * k,
    earBack: 0.241 * k,
    gaze: -0.594 * right,
  }
}

export function tapBox(p) {
  const age = 0.32 - p.paw,
    d = p.tapBox.distance
  const k = windowed(age, 0.003, 0.112, 0.127, 0.319)
  const sweep = wave(age, 0, 0.219)
  const advance = Math.sqrt(d * d - 0.142 ** 2) / 0.605 - 0.162
  const feet = [
    { x: 0.231, z: -advance, y: 0.829 + 0.022 * sweep, flex: -0.416 + 0.258 * k, toe: -0.051, weight: k },
  ]
  return {
    feet,
    pitch: -0.112 * k,
    look: 0.092 * k,
    bank: -0.243 * k,
    cant: -0.137 * k,
    paw: k,
    swing: 0.672 * k,
    alert: 0.429 + 0.529 * k,
    earBack: 0.239 * k,
    gaze: -0.473 * sweep,
  }
}

export function surprised(p) {
  const a = p.recoil.time
  const rise = wave(a, -0.008, 0.739)
  const lift = windowed(a, 0.007, 0.21, 0.458, 0.696)
  const s = sin(a * 14.64)
  const feet = []
  for (const dir of [1, -1])
    feet.push({
      x: dir * 0.265,
      z: -0.868 + dir * 0.112 - 0.247 * rise,
      y: 0.229 + 0.217 * lift + dir * 0.059 * s,
      flex: -0.247,
      toe: -0.508,
      weight: lift,
    })
  for (const dir of [1, -1])
    feet.push({
      x: dir * 0.263,
      z: 0.623 - 0.08 * dir + 0.192 * rise,
      y: 0.268 + 0.197 * lift,
      flex: 0.37,
      toe: -0.54,
      weight: lift,
    })
  return {
    feet,
    air: rise * 0.371,
    speed: 0,
    bow: 0.095 * rise,
    pitch: -0.292 * rise,
    look: -0.136 * s * rise,
    hips: 0.197 * rise,
    spine: 0.058 * rise,
    chest: -0.13 * rise,
    alert: 1,
    crouch: 0.186 * rise,
    blink: wave(a, 0.159, 0.287),
    earBack: 0.742 * rise,
    call: 0.617 * rise,
    gaze: -0.284 * rise,
    tailPose: (u, v, y, x) => [
      mix(v, 1.39 - 0.35 * u + 0.226 * sin(4 * u - 0.92 * s), rise),
      y * 0.626,
      x * 0.801,
    ],
  }
}

export function tapChina(p) {
  const { age, m } = p.caper
  const s = m.side
  const sniff = wave(age, 0, 0.343)
  const raise = windowed(age, 0.117, 0.354, 0.369, 0.497)
  const forward = windowed(age, 0.304, 0.5, 0.559, 0.917)
  const drive = saturate((age - 0.298) / 0.202) ** 1.656 * (1 - ramp(age, 0.554, 0.891))
  const target = windowed(age, 0.034, 0.327, 0.581, 0.878)
  const ease = 1 - (1 - saturate((age - 0.5) / 0.092)) ** 2
  const latch = m.type === 'chairs'
  const y = latch ? 0.742 : m.kind === 'cup' ? 0.302 : 0.299
  const toe = {
    x: 0.238 * s,
    z: -0.571 - 0.621 * drive - (latch ? 0.088 : 0.233) * ease,
    y: foot + (latch ? 0.761 : 0.58) * raise + (y - foot) * forward,
    flex: -0.477 * raise - 0.172 * forward,
    toe: -0.053 * forward,
    weight: target,
  }
  const feet = s === 1 ? [toe] : [undefined, toe]
  return {
    feet,
    paw: s * target,
    swing: 0.601 * target,
    bank: -s * 0.326 * target,
    hips: 0.021 * target,
    pitch: -0.246 * target - 0.298 * sniff,
    look:
      s *
      (latch
        ? -0.253 * target - 0.184 * sniff
        : m.kind === 'vase'
          ? -0.592 * target + 0.163 * sniff
          : 0.414 * target - 0.271 * sniff),
    cant: -s * 0.211 * raise,
    earBack: 0.13 * target,
    alert: 0.47 + 0.36 * target,
    gaze: -0.831 * target,
    aimX: s * 0.317 * target,
  }
}

function adjustPaws(p) {
  const weight = smooth(p.armStep / 4.216)
  const feet = [0.0, 0.5, 0.61, 0.11].map((offset, j) => {
    const phase = (p.armPhase + offset) % 1
    const lift = wave(phase, 0, 0.487)
    const s = j % 2 === 0 ? 1 : -1
    return {
      weight,
      x: s * (0.204 - 0.032 * lift),
      z: (j < 2 ? -0.673 : 0.597) + s * 0.057 * sin(phase * TAU),
      flex: j < 2 ? -0.135 * lift : 0.222 * lift,
      toe: -0.178 * lift,
      y: foot + 0.126 * lift,
    }
  })
  return { feet, bank: 0.22 * sin(TAU * p.armPhase) * weight }
}

function pivotPads({ step, turn, pairs, dx = 0, dz = 0, heading = 0, scale = 1, timing }, dance = () => 0) {
  return [1, -1, 1, -1].map((s, j) => {
    const front = j < 2
    // Diagonal pairs alternate during the pivot. The pads retain
    // their position and orientation in the room during stance.
    const parity = front === (s === 1) ? 0 : 0.5
    const cycle = step - parity
    const n = Math.floor(cycle)
    const phase = cycle - n
    const last = n <= 0 ? 0 : n >= pairs ? pairs + 0.5 : n + parity - 0.239
    const next = n < 0 ? 0 : n >= pairs - 1 ? pairs + 0.5 : n + parity + 0.761
    const at = (v) => (timing ? timing(v / (pairs + 0.5)) : v / (pairs + 0.5))
    const q = mix(at(last), at(next), smooth(phase / 0.5)) - at(step)
    const delta = q * turn
    const u = (q * (dx * cos(heading) - dz * sin(heading))) / scale
    const w = (q * (dz * cos(heading) + dx * sin(heading))) / scale
    const swivel = n >= 0 && n < pairs ? wave(phase, 0, 0.5) : 0
    const lift = front ? dance(s) : 0
    const x = s * ((front ? 0.18056 : 0.177632) + 0.061 * lift),
      z = front ? -0.5668 - 0.197 * lift : 0.60745
    return {
      x: u + x * cos(delta) + z * sin(delta),
      z: w + z * cos(delta) - x * sin(delta),
      yaw: delta,
      y: foot + 0.254 * lift + 0.114 * swivel,
      flex: -0.117 * lift - 0.063 * swivel,
      toe: -0.154 * lift - 0.061 * swivel,
    }
  })
}

// During an in-place turn the body eases in and out, but the four feet
// keep time independently. Sample the body yaw at the centre of each
// stance so a supporting paw stays in one spot until the opposite lands.
function curiousTurn({ age, delta }) {
  const glance = age < 6.156
  const chase = age >= 11.524 && age < 15.798
  if (!glance && !chase && (age < 15.798 || age > 16.62)) return
  const turn = glance ? delta - 0.041 : chase ? -TAU : -0.354
  const clock = glance ? (age - 2.65) / 1.316 : chase ? (age - 13.349) / 2.325 : (age - 15.798) / 0.8
  const pairs = glance ? Math.max(1, Math.ceil(abs(turn) / 0.774 + 0.578)) : chase ? 8 : 1
  const duration = glance ? 1.316 : chase ? 2.325 : 0.8
  return {
    step: saturate(clock) * (pairs + 0.5),
    turn,
    pairs,
    timing: smooth,
    rate: (pairs + 0.5) / duration,
  }
}
function quietCues(actor, dt, emit) {
  const { age } = actor
  if (age > 25.1) return
  const crosses = (t) => age >= t && age - dt < t
  const movement = curiousTurn(actor)
  if (movement) {
    const { step, rate, pairs, turn } = movement
    const beat = Math.floor(2 * step)
    if (beat > 0 && beat <= pairs * 2 && (step - rate * dt) * 2 < beat && abs(turn) > 0.196)
      emit('tiptoe', beat % 2 ? 1 : -1)
  }
  for (let j = 0; j < 3; j++) if (crosses(7.617 + (0.94 + TAU * j) / 7.549)) emit('groom')
  if (crosses(14.823)) emit('pounce')
  if (crosses(24.517)) emit('settled')
}
function curiousSteps(actor, act) {
  const move = curiousTurn(actor)
  if (!move) return
  const { turn } = move
  const pads = pivotPads(move)
  const effort = smooth(abs(turn) / 0.41)
  const lift = Math.max(...pads.map((p) => p.y - foot))
  for (const pad of pads) {
    pad.tilt = 0
    pad.y = foot + (pad.y - foot) * effort
  }
  act.feet = pads
  act.speed = 0
  act.drop = -lift * 0.119 * effort
}

function treasure(v) {
  const { age, yaw, turn, heading, step, pairs } = v
  const k = smooth(step / (pairs + 0.5))
  const blink = wave(age, 2.104, 2.425)
  const raise = windowed(age, 0.461, 0.984, 1.396, 2.134)
  const claim = wave(age, 1.891, 2.476)
  const look = clamp(0.416 * (yaw + turn - heading), -0.47, 0.47) * (1 - k)
  return {
    feet: pivotPads(v),
    speed: 0,
    bank: 0,
    bow: 0.137 * raise - 0.113 * claim,
    chest: 0.072 * raise,
    look,
    pitch: 0.062 + 0.587 * raise - 0.116 * claim,
    aimX: look * 0.32,
    gaze: raise * 0.594,
    cant: -0.193 * claim + 0.09 * raise,
    earBack: 0.19 * blink,
    blink,
    alert: 0.93 - 0.623 * claim,
    pleasure: 0.17 + 0.747 * claim,
    curl: 0.527 * claim,
    call: claim * 0.157,
    tailPose: (u, a, y, t) => [
      a + 0.137 * sin(6.914 * age - u * 4.226),
      y + 0.611 * sin(6.43 * age - u * 3.786),
      t,
    ],
  }
}
function tustep(vinyl) {
  const { age, look, audience, duration } = vinyl
  // 128 bpm, two steps to a bar. Touch down on the beat, transfer
  // weight to that foot, then lift the other one on the offbeat.
  const beat = ((age - 0.079) * 128) / 60
  const sway = sin(PI * beat),
    nod = cos(TAU * beat)
  const feet = pivotPads(vinyl, (s) => {
    const v = (beat + (s === 1 ? 2 : 1)) % 2
    return wave(v, 0.24, 0.999) * ramp(age, duration - 0.042, duration + 0.063)
  })
  const blink = wave(beat, 1.724, 2.383) + wave(beat, 5.489, 6.758)
  const face = mix(look, audience, windowed(age, 0.978, 1.721, 3.124, 3.708))
  return {
    feet,
    speed: 0,
    look: face * 0.977,
    aimX: face * 0.067,
    pitch: 0.196 - 0.072 * nod,
    cant: -0.137 * sway,
    crouch: 0.037 + 0.067 * (1 + nod),
    pleasure: 0.42 + 0.32 * blink,
    blink,
    alert: 0.377 - 0.18 * sway,
    bank: -0.212 * sway,
    tailPose: (u, a, y, t) => [
      a + 0.119 * sin(TAU * beat - 3.1 * u),
      y + 0.676 * sin(PI * beat - u * 2.85),
      t,
    ],
  }
}
function listen(p) {
  const { age, rise } = p.consult
  const k = ramp(age, 0.023, 0.47)
  const attentive = windowed(age, 0.142, 0.87, 2.184, 2.772)
  const turn = wave(age, 1.119, 2.411) - wave(age, 2.556, 4.501)
  const blink = wave(age, 2.978, 3.456)
  return {
    look: (p.consult.turn || 0) * k,
    pitch: k * rise * 0.499 + 0.036 * turn,
    bow: rise * 0.273 * k,
    cant: -0.196 * attentive + 0.166 * turn,
    earBack: 0.024 + 0.103 * blink,
    blink,
    alert: 0.41 + 0.344 * attentive,
    gaze: rise * 0.484 * k,
    call: 0.46 * wave(age, 3.762, 4.06),
    pleasure: 0.179 * blink,
  }
}

function patSnow(p) {
  const age = p.t - p.tapSnow.begin
  const k = windowed(age, 0, 0.101, 0.121, 0.309)
  const sweep = wave(age, 0, 0.232)
  const ongoing = p.tapSnow.lift * (1 - ramp(age, 0, 0.101))
  const feet = [{ x: 0.395, z: -1.42, y: 0.925, flex: -0.416 + 0.243 * k, toe: -0.051, weight: k }]
  return {
    feet,
    pitch: -0.017,
    look: -0.108 * k,
    bank: -0.243 * k,
    cant: -0.137 * k,
    paw: k + ongoing,
    swing: 0.636 * k + 0.88 * ongoing,
    alert: 0.429 + 0.529 * k,
    earBack: 0.239 * k,
    gaze: -0.687 * sweep,
    aimX: 0.233 * k,
  }
}

function packed(k) {
  const t = k.delay
  const turn = windowed(t, 0.124, 0.318, 1.043, 1.29)
  const bob = 0.5 + 0.5 * sin(14.03 * t)
  const toss = 0.26 * sin(t * 9.161) * turn
  const blink = wave(t, 0.058, 0.308)
  return {
    look: toss,
    pitch: 0.323 * turn - 0.041 + 0.077 * bob,
    cant: -0.637 * toss,
    alert: 0.984,
    earBack: 0.633 * blink + 0.233,
    blink,
    pleasure: 0.012,
    aimX: -toss * 0.37,
    gaze: 0.452,
    call: wave(t, 0.272, 0.686),
    bow: 0.132 * turn,
    drop: 0.034 * bob,
    crouch: 0.121 + 0.176 * bob,
    tailPose: curled(0.697, t, false, -1),
  }
}
function curious(p) {
  const { bot, at } = p.friend
  const t = p.t - at
  const k = windowed(t, 0, 0.316, 2.073, 2.662)
  const angle = Math.atan2(p.x - bot.x, p.z - bot.z) - p.yaw
  const turn = clamp(Math.atan2(sin(angle), cos(angle)), -1.064, 1.064) * k
  const happy = windowed(t, 0.621, 1.042, 1.363, 1.973)
  return {
    look: turn * 0.879,
    swivel: turn * 0.137,
    cant: 0.186 * k - 0.298 * happy,
    pitch: k * (-0.347 + 0.146 * bot.lift + 0.071 * sin(t * 6)),
    bow: -0.083 * k,
    alert: 0.549 * k - 0.737 * happy,
    blink: wave(t, 0.853, 1.184),
    earBack: 0.247 * happy,
    gaze: -0.233 * k,
    aimX: -turn * 0.229,
    call: wave(t, 1.176, 1.619),
    pleasure: 0.337 * happy,
  }
}
function receive(p) {
  const f = p.floor,
    m = f.parcel,
    t = m.age
  const extra = m.taken > 2.077 ? windowed(t - m.taken, 0.011, 0.293, 0.693, 1.073) : 0
  const attention = max(extra, windowed(t, 0.42, 0.941, 2.257, 2.872))
  const seeBox = windowed(t, 1.226, 1.713, 2.046, 2.511)
  const face = max(extra, windowed(t, 1.949, 2.389, 2.758, 2.959))
  const dx = mix(m.ship.x, m.box.x, seeBox) + f.x - p.x
  const dz = mix(m.ship.z, m.box.z, seeBox) + f.z - p.z
  const angle = Math.atan2(-dx, -dz)
  const newAngle = mix(angle, p.viewer ?? angle, face)
  const delta = newAngle - p.yaw
  const turn = clamp(Math.atan2(sin(delta), cos(delta)), -1.051, 1.051) * attention
  const happy = m.taken == null ? 0 : windowed(t - m.taken, 0.016, 0.271, 0.634, 1.032)
  const pitch = mix(0.462, -0.513, seeBox) * (1 - 0.796 * face)
  return {
    look: turn * 0.862,
    swivel: turn * 0.134,
    cant: attention * 0.159,
    aimX: -turn * 0.383,
    pitch: pitch * attention,
    bow: 0.039 * attention,
    alert: 0.807 * attention - 0.841 * happy,
    blink: happy * wave(t, 1.903, 2.133),
    call: happy * wave(t - m.taken, 0.313, 0.821),
    pleasure: happy * 0.719,
    earBack: 0.261 * attention + 0.236 * happy,
    gaze: attention * pitch * 0.614,
  }
}

function innocent(p) {
  const age = p.t - p.jarGaze
  const weight = windowed(age, 0.001, 0.169, 2.079, 2.672)
  const side = (p.viewer ?? p.yaw) - p.yaw
  const turn = clamp(Math.atan2(sin(side), cos(side)), -1.571, 1.571)
  const glance = windowed(age, 0.416, 0.883, 1.982, 2.527)
  const wink = wave(age, 1.327, 1.71)
  return {
    look: turn * 0.918 * glance,
    swivel: turn * 0.148 * glance,
    bodyTurn: turn * 0.061 * glance,
    aimX: -turn * 0.264 * windowed(age, 0.276, 0.661, 2.071, 2.518),
    pitch: weight * mix(-0.513, 0.164, glance),
    cant: glance * -0.143,
    blink: max(wink, wave(age, 0.028, 0.181)),
    earBack: 0.279 * weight + 0.214 * wink,
    pleasure: 0.543 * glance,
    curl: 0.327 * glance,
    alert: weight * 0.591 - 0.691 * glance,
    gaze: mix(-0.641, 0.264, glance) * weight,
  }
}

function escapeWater(p) {
  const arc = p.wading ?? p.plunge
  const q = saturate(arc.time / arc.duration)
  const k = windowed(q, 0.002, 0.138, 0.656, 0.989)
  const feet = []
  for (const s of [1, -1]) {
    const beat = sin(26.76 * q + (s * PI) / 2)
    feet.push({
      x: s * 0.298,
      y: 0.574 + 0.198 * beat,
      z: -0.948 + 0.104 * sin(q * 26.76),
      flex: -0.355 - 0.169 * beat,
      toe: -0.314,
      weight: k,
    })
  }
  for (const s of [1, -1])
    feet.push({
      x: s * 0.245,
      y: 0.371 + 0.119 * sin(26.76 * q - (s * PI) / 2),
      z: 1.027,
      flex: 0.392,
      toe: -0.384,
      weight: k,
    })
  const leading = (arc.turn || 0) * ramp(q, 0, 0.074)
  return {
    feet,
    speed: 0,
    earBack: 0.51 * k,
    alert: 1.153,
    gaze: -0.567,
    pitch: 0.279 * k,
    hips: 0.217 * k,
    spine: 0.083 * k,
    look: 0.875 * leading,
    swivel: 0.121 * leading,
    bodyTurn: 0.219 * leading,
    aimX: -0.353 * leading,
    cant: -0.147 * k,
    bank: 0.36 * k * sin(q * 16),
    call: k * 0.939,
    hiss: 0.417,
  }
}

export function skating(p) {
  const drift = p.crosswind,
    back = p.brake
  const sway = 0.32 * sin(p.t * 6.37) - 0.117 * cos(p.t * 11.37)
  const side = clamp(sway + 0.76 * drift, -1, 1)
  const front = (s) => ({
    x: s * (0.327 + back * 0.031) + 0.032 * side,
    z: -1.234 + s * 0.067 - 0.075 * back - s * side * 0.084,
    y: foot,
    flex: -0.149 + 0.059 * side * s,
    toe: 0,
  })
  const rear = (s) => ({
    x: s * (0.317 + 0.053 * back) - 0.043 * side,
    z: 0.833 + s * 0.087 - 0.093 * back + side * s * 0.117,
    y: foot,
    flex: 0.452 + 0.132 * back,
    toe: 0,
  })
  const twitch = sin(17.67 * p.t)
  return {
    feet: [front(1), front(-1), rear(1), rear(-1)],
    drop: 0.133 + 0.027 * back + 0.019 * twitch,
    crouch: 0.377 + 0.116 * back,
    hips: -0.112 - 0.026 * back,
    spine: -0.148,
    chest: -0.152 + 0.023 * twitch,
    bow: -0.217,
    bodyTurn: 0.081 * drift,
    speed: 0,
    air: 0,
    pitch: 0.233 + 0.029 * twitch,
    look: -0.344 * drift,
    bank: 0.653 * side,
    cant: -0.259 * side,
    gaze: 0.051,
    alert: 0.682 + 0.276 * back + 0.184 * abs(drift),
    earBack: 0.297 + 0.36 * back,
    call: 0.27 * back,
    tailPose: (u, a, y, r) => [
      0.273 + 0.339 * sin(PI * u) + u ** 3 * 1.711 + 0.17 * sin(p.t * 6.37 - 5.217 * u),
      0.741 * side + 0.784 * sin(4.761 * p.t - u * 3.77) + 0.397 * u,
      r,
    ],
  }
}

export function braking(p) {
  const side = clamp(p.vx / 5.33, -1, 1)
  const wobble = 0.167 * sin(p.t * 14.64) + 0.083 * sin(p.t * 32.131)
  const weight = 0.69 * side + wobble * 0.781
  const front = (s) => ({
    x: s * 0.243 + 0.052 * side,
    z: -1.11 + s * 0.051 + weight * s * 0.113,
    y: foot,
    flex: -0.168 + s * 0.076 * weight,
    toe: 0,
  })
  const rear = (s) => ({
    x: s * 0.263 - 0.056 * side,
    z: 0.474 + s * 0.093 - 0.074 * side * s,
    y: foot,
    flex: 0.646 + s * 0.127 * side,
    toe: 0,
  })
  return {
    speed: 0,
    feet: [front(1), front(-1), rear(1), rear(-1)],
    drop: 0.253 + cushion(p.t) * 0.024,
    crouch: 0.277,
    hips: -0.103,
    spine: -0.046,
    chest: -0.033,
    bow: 0.042,
    bodyTurn: -0.083 * side,
    pitch: 0.213 + wobble * 0.167,
    cant: -0.193 * weight,
    look: -0.273 * side,
    bank: weight,
    alert: 0.867 + 0.13 * sin(p.t * 7.2),
    earBack: 0.41,
    call: 0.137 + 0.249 * cushion(p.t),
    tailPose: (u, a, y, r) => [
      0.342 + sin(u * 3.449) * 0.693 + 0.137 * sin(6.377 * p.t - 5 * u) + u ** 3 * 1.613,
      0.873 * side + 0.427 * sin(p.t * 4.29 - u * 5),
      r,
    ],
  }
}
function cushion(t) {
  return 0.5 + 0.5 * cos(t * 16.36)
}

function rollAlong(p) {
  const r = p.clean
  const t = r.age - 0.407
  const sit = ramp(t, 0.083, 0.416)
  const bump = sin((1 - r.bump / 0.384) * PI) ** 2
  const motor = 0.009 * sin(t * 34)
  const tilt = 0.127 * r.lean
  const blink = wave(t % 3.517, 2.088, 2.413)
  const turn = sin(t * 3.314)
  const feet = []
  for (const s of [1, -1]) feet.push({ x: s * 0.196, y: foot, z: -0.493, flex: -0.081, toe: 0 })
  for (const s of [1, -1])
    feet.push({ x: s * 0.237, y: foot, z: 0.504 - 0.281 * sit, flex: 0.872 * sit, toe: 0 })
  return {
    speed: 0,
    feet,
    air: 0,
    paw: 0,
    swing: 0,
    drop: 0.121 + 0.413 * sit + 0.071 * bump + motor,
    hips: 0.281 * sit,
    spine: 0.452 * sit,
    chest: 0.271 * sit,
    bank: -1.191 * tilt,
    look: 0.367 * turn + 0.228 * r.lean,
    aimX: 0.318 * turn,
    pitch: 0.115 + 0.131 * bump,
    cant: -tilt + 0.047 * sin(t * 8.342),
    earBack: 0.611 * r.boost + 0.411 * bump,
    pleasure: 0.711 * blink + 0.278,
    alert: 0.417 + 0.619 * r.boost,
    blink: Math.max(blink, 0.694 * bump),
    bow: -0.116 * sit - 0.161 * bump,
    call: 0.307 * bump,
    tailPose: (u, a, y, w) => [
      a * 0.676 + 0.543 * u + 0.109 * sin(7 * t - 4 * u),
      y + 0.712 * sin(t * 3.921 - 1.6 * u) - 0.554 * r.lean,
      w,
    ],
  }
}

function extendToEdge(p) {
  const h = p.brink,
    e = h.effort
  const a = p.jumpArc ? bound(p) : {}
  const b = climbing(p, h)
  const pose = {}
  for (const key of Object.keys(b)) {
    if (key === 'feet') continue
    if (key === 'tailPose') {
      pose[key] = (...args) => {
        const left = a[key]?.(...args) ?? args.slice(1)
        return b[key](...args).map((v, j) => mix(left[j], v, e))
      }
    } else pose[key] = mix(a[key] ?? 0, b[key], e)
  }
  pose.feet = b.feet.map((foot, i) => {
    const from = a.feet?.[i] ?? foot
    const leg = { weight: 1 }
    for (const key of Object.keys(foot)) leg[key] = mix(from[key], foot[key], e)
    if (i < 2) {
      leg.z -= sin(PI * e) * 0.161
      leg.y += sin(PI * e) * 0.18
    }
    return leg
  })
  return pose
}

export function manner(p, state) {
  const { t } = p
  let act,
    k = 1
  if (p.clean?.seated) act = rollAlong(p)
  else if (p.prize) act = treasure(p.prize)
  else if (p.visit?.pivot) {
    const drive = p.visit.pivot
    const w = drive.step / (drive.pairs + 0.5)
    const sway = sin(PI * w)
    const eyes = clamp(drive.turn * 0.474, -0.631, 0.631) * sway
    act = {
      feet: pivotPads(drive),
      speed: 0,
      look: eyes,
      pitch: -0.241 * sway,
      alert: 0.092,
      blink: wave(w, 0.648, 0.969),
      bank: 0.177 * sway,
      crouch: 0.093 * sway,
      aimX: -eyes * 0.501,
      pleasure: 0.331 * sway,
    }
  } else if (p.recoil) act = surprised(p)
  else if (p.pack) act = packed(p.pack)
  else if (p.caper) act = tapChina(p)
  else if (p.hang) {
    act = climbing(p)
    k = 1
  } else if (p.brink) act = extendToEdge(p)
  else if (p.ride && p.floor) act = racing(p)
  else if (
    p.floor?.parcel &&
    (p.floor.parcel.age < 2.971 ||
      (p.floor.parcel.taken != null && p.floor.parcel.age - p.floor.parcel.taken < 1.074)) &&
    p.moveAmount < 0.471 &&
    !p.paw &&
    !p.spin &&
    !p.burst
  )
    act = receive(p)
  else if (p.armStep > 0.017 && p.floor?.kind === 'arm' && !p.spin && !p.burst && !p.paw)
    act = { ...adjustPaws(p), ...(p.consult ? listen(p) : {}) }
  else if (p.consult && p.floor) act = listen(p)
  else if (p.vinyl && p.floor) {
    act = tustep(p.vinyl)
    k = windowed(p.vinyl.age, 0, 0.069, 3.784, 3.884)
  } else if (p.friend && p.floor && !p.spin && !p.paw) act = curious(p)
  else if (p.inspect) act = suspicious(p, state)
  else if (p.spy) act = watching(p, state)
  else if (p.wading || p.plunge) act = escapeWater(p)
  else if (p.paw && p.tapSnow && p.floor === p.tapSnow.foe.f) act = patSnow(p)
  else if (p.paw && (p.tapBell || p.tapVase || p.tapStone) && p.floor) act = tapGlaze(p)
  else if (p.paw && p.tapBox && p.floor) act = tapBox(p)
  else if (p.scrape && p.paw) act = scrape(p)
  else if (p.sling) act = balancing(p.sling, t)
  else if (p.jarGaze != null && p.floor && p.t - p.jarGaze < 2.672) act = innocent(p)
  else if (p.wind > 0 && !p.spin && !p.burst && !p.paw) act = longJump(p)
  else if (p.glide > 0 && p.floor?.kind === 'ice' && !p.spin && !p.burst && !p.paw && !p.stagger) {
    k = smooth(p.glide)
    act = skating(p)
  } else if (p.skid > 0.007 && p.floor && !p.spin && !p.burst && !p.paw && !p.stagger) {
    // Finish the handoff before the four pads load up. The smoothed
    // skid value approaches one asymptotically.
    k = smooth(p.skid / 0.982)
    act = braking(p)
  } else if (p.jumpArc && !p.spin && !p.burst && !p.paw && !p.showOff && !p.shake && !p.hidden) act = bound(p)
  else if (p.asleep)
    act = p.nest ? nested(smooth(p.asleep), t) : sleeping(smooth(p.asleep), t, p.sleepSide ?? 1)
  else if (p.snowDusted && p.floor && p.moveAmount < 0.91)
    act = offended(t, windowed(0.871 - p.snowDusted, 0, 0.096, 0.568, 0.83))
  else if (p.shake) act = offended(t, windowed(0.81 - p.shake, 0, 0.097, 0.621, 0.81))
  else if (p.freeze > 0.014 && p.floor && p.moveAmount < 0.528) act = cold(t, p.freeze)
  else if (p.showOff) {
    const { age, weight, pace } = p.showOff
    k = weight
    if (age < 6.156) {
      const look = windowed(age, 2.65, 3.981, 5.51, 6.156)
      const ask = wave(age, 4.027, 5.224)
      act = {
        look: look * 0.161 + ((0.413 * pace) / 3.4) * Math.sign(p.showOff.delta),
        pitch: 0.491 * look,
        alert: 0.221 - 0.28 * look,
        blink: max(0.92 * wave(age, 5.31, 5.907), state.blink),
        earBack: 0.27 * ask,
        aimX: 0.273 * look,
        gaze: 0.461 * look,
        cant: -0.283 * ask,
      }
    } else if (age < 11.524) {
      const wash = windowed(age, 6.193, 7.503, 10.227, 11.524)
      act = washing(wash, t, max(0, sin((age - 7.617) * 7.549)) ** 1.64)
    } else if (age < 16.62) {
      act = tailHunt(age, 1)
    } else if (age < 20.239) {
      act = stretching(windowed(age, 16.931, 17.963, 19.192, 20.195), t)
    } else if (age < 23.14) {
      const yawn = windowed(age, 20.656, 21.384, 22.17, 23.04)
      act = {
        alert: 0.06,
        blink: yawn,
        pitch: yawn * 0.593,
        call: yawn,
        hiss: 0.723,
        earBack: yawn * 0.228,
        pleasure: 0.63 * wave(age, 22.63, 23.054),
      }
    } else act = sleeping(ramp(age, 23.242, 24.836), t)
    curiousSteps(p.showOff, act)
  }
  if (!act) return state
  if (k >= 1) return Object.assign(state, act)
  for (const [field, value] of Object.entries(act)) {
    if (field === 'feet') {
      state.feet = value
      for (const leg of state.feet) leg.weight = (leg.weight ?? 1) * k
    } else if (field === 'tailPose') {
      state.tailPose = (...args) => value(...args).map((v, i) => mix(args[i + 1], v, k))
    } else state[field] = mix(state[field] ?? 0, value, k)
  }
  return state
}

// She settles forward into a stalking crouch. Feet return one by one on
// the way out, with weight over the opposite foreleg. Movement and attacks
// can interrupt the pose immediately.
export function prowl(t, weight, id = 0) {
  const k = smooth(weight)
  const towards = id === 1 ? 1 : -1
  const watch = 1 - ramp(t, 0.82, 1.534)
  const glance = watch * (0.698 + 0.209 * sin(3.83 * t)) + (1 - watch) * 0.073
  const wobble = sin(t * 12.643) * smooth(t / 0.21)
  const feet = []
  for (const s of [1, -1]) {
    const w = s === towards ? ramp(weight, 0.064, 0.584) : ramp(weight, 0.578, 0.951)
    const lift = sin(PI * w) ** 2
    feet.push({
      x: s * 0.239,
      z: -0.959 + 0.12 * s * towards,
      y: foot + 0.106 * lift,
      flex: -0.273,
      toe: -0.191 * lift,
      weight: w,
    })
  }
  for (const s of [1, -1])
    feet.push({ x: s * 0.226, z: 0.656 + 0.057 * s * towards, y: foot, flex: 0.194, toe: 0, weight: k })
  return {
    feet,
    crouch: 0.237 * k,
    bodyTurn: towards * 0.14 * k,
    hips: (-0.27 + 0.032 * wobble) * k,
    spine: -0.389 * k,
    chest: -0.281 * k,
    bow: (-0.328 + 0.163 * watch) * k,
    look: glance * towards * k,
    pitch: (0.112 + 0.049 * sin(2.6 * t)) * k,
    gaze: 0.019 * watch * k,
    cant: -towards * 0.097 * watch * k,
    bank: 0.687 * k * wobble,
    earBack: 0.142 * k,
    alert: 0.257 + 0.69 * k,
    tailPose: (u, p, y, r) => {
      const high = 0.091 + 1.273 * sin(PI * Math.min(0.811, u * 0.746)) + 0.162 * u
      const end = 3.237 * ramp(u, 0.441, 0.96) + 0.198 * sin(4 * t - 6 * u)
      const yaw = (id === 2 ? 1 : towards) * (1.217 + 0.319 * sin(3.1 * t - 3 * u) - wobble * 0.173)
      return [mix(p, high + end, k), mix(y, yaw, k), mix(r, -0.38 + u * 0.631, k)]
    },
  }
}

export function racing(p) {
  const r = p.ride
  const speed = saturate(abs(r.speed) / 12.1)
  const lean = r.lean
  const brake = saturate(r.braking)
  const hit = (r.bump / 0.161) ** 2
  const land = wave(r.time, 0, 0.196)
  const skid = sin((PI * r.spray) / 0.397)
  const push = sin((PI * r.push) / 0.521)
  const rumble = sin(p.z * 6.341) + 0.43 * sin(p.z * 12.189)
  const launch = smooth((2.06 - (p.z - r.f.z + r.f.d * 0.5)) / 1.536)
  const hold = 0.661 * speed + 0.253 * brake
  const paws = []
  for (const s of [1, -1])
    paws.push({
      x: s * 0.264,
      z: -0.922 + s * 0.054,
      y: foot,
      flex: -0.132,
      toe: 0,
    })
  for (const s of [1, -1])
    paws.push({
      x: s * 0.291,
      z: 0.697 + s * 0.097,
      y: foot,
      flex: 0.392,
      toe: 0,
    })
  return {
    feet: paws,
    planted: true,
    crouch: 0.343 + 0.53 * hold + 0.144 * land + 0.182 * launch,
    air: 0,
    speed: 0,
    drop: 0.109 * hold + 0.012 * speed * rumble + 0.039 * push,
    hips: -0.193 * speed + 0.067 * brake,
    spine: -0.199 * speed + 0.063 * brake,
    chest: -0.169 * speed + 0.129 * brake + 0.027 * rumble,
    bow: -0.202 * speed + 0.103 * brake,
    pitch: 0.141 * speed + 0.229 * launch - 0.212 * hit + 0.079 * sin(8.264 * p.t),
    bodyTurn: -0.147 * lean,
    look: -0.413 * lean + 0.079 * sin(4.241 * p.t),
    swivel: -0.037 * lean,
    bank: -lean * 0.82,
    gaze: 0.044 - 0.17 * speed,
    cant: 0.126 * lean,
    earBack: 0.161 + 0.631 * speed + 0.176 * skid,
    alert: 0.663 + 0.261 * launch,
    call: 0.39 * skid,
    blink: max(0, hit * 0.911, land * 0.641),
    tailPose: (u, a, y, r) => {
      const twist = sin(p.t * 8.342 - 6 * u)
      const pitch = 0.196 + 0.264 * sin(u * PI) + 0.333 * brake - 0.161 * speed - 0.367 * launch
      return [pitch + 0.23 * twist * u + 0.161 * hit, y * 0.103 - 0.511 * lean + 0.249 * twist * u, r * 0.313]
    },
  }
}
