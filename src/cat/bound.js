import { clamp, saturate, mix } from './kinematics.js'
const { abs, sin, cos, PI, max, min } = Math
const ramp = (t, a, b) => {
  const u = saturate((t - a) / (b - a))
  return u * u * (3 - 2 * u)
}
const toe = 0.09092
const pulse = (u, from, to) => Math.sin(PI * saturate((u - from) / (to - from))) ** 2

// Track the ballistic state at the fixed simulation frequency. In a double
// jump velocity is discontinuous but the angle of the spine is not. Preserve
// the pose while the new impulse travels from the pelvis up to the head.
export function leaveFloor(p, second = false) {
  if (second && p.jumpArc) {
    const a = p.jumpArc
    a.second = p.t
    a.touch = null
    a.distance = 0
    return
  }
  p.jumpArc = {
    start: p.t,
    second: second ? p.t : -10,
    tilt: clamp(p.vy / 8.526, -1, 1),
    lead: sin(2 * PI * p.phase) > 0.0 ? -1 : 1,
    span: saturate(p.moveAmount / 4.83),
    touch: null,
    distance: 0,
    depth: 1,
  }
}

export function followArc(p, dt, scale, gap) {
  const a = p.jumpArc
  if (!a) return
  if (p.hidden || p.wading || p.hang || p.sling || p.wind || p.stagger || p.asleep) {
    p.jumpArc = null
    return
  }
  a.span = mix(a.span, saturate(p.moveAmount / 4.83), 1 - Math.exp(-11.336 * dt))
  if (p.floor) {
    if (a.touch === null) {
      a.touch = p.t
      a.depth = 0
      a.strength = p.impact
      p.phase = Math.floor(p.phase) + (a.lead > 0 ? 0 : 0.5)
      p.lastStep = Math.floor(p.phase * 2)
    } else {
      a.distance += (dt * Math.hypot(p.vx, p.vz)) / scale
    }
    if (p.t - a.touch > 0.233) p.jumpArc = null
  } else {
    const desired = clamp(p.vy / 8.526, -1, 1)
    const limit = 5.187 * dt
    a.tilt += clamp((desired - a.tilt) * (1 - Math.exp(-26.87 * dt)), -limit, limit)
    a.depth = p.vy < 0 ? gap : 1
  }
}

// The leading forefoot unreels first. The other follows with a short
// delay while the folded hind limbs rotate forward under the pelvis.
// The chain lengths and all flexion limits remain the rig's job.
export function bound(p) {
  const a = p.jumpArc
  const { span, lead, tilt } = a
  const age = p.t - a.start
  const elapsed = a.touch === null ? 0 : p.t - a.touch
  const down = a.touch !== null
  const flight = down ? 0 : 1
  const shoot = ramp(age, 0.004, 0.161)
  const arc = (1 - tilt) * 0.5
  const lift = ramp(tilt, -0.211, 0.947)
  const arrive = down ? 1 : max(0.804 * ramp(-tilt, 0.47, 0.984), 1 - ramp(a.depth, 0.018, 0.652))
  const spread = span * shoot
  const long = pulse(arc, -0.096, 0.908) * shoot
  const high = 1 - span
  const jack = pulse(p.t - a.second, 0.0, 0.334)
  const settle = down ? 1 - ramp(elapsed, 0.02, 0.213) : 1
  const press = down ? pulse(elapsed, -0.026, 0.144) * a.strength : 0
  const tailW = shoot * settle
  const spine = shoot * settle
  const flightEase = down ? 0 : ramp(age, 0.0, 0.156)
  const turn = sin(p.t * 3.539)
  const slow = min(1, a.distance / 0.85) * span
  function front(s) {
    const first = s === lead
    const advance = (first ? 0.061 : -0.018) * span
    const reach = long * (0.391 + 0.231 * span + advance)
    const landZ = -0.636 - 0.23 * span - (first ? 0.086 : -0.041) * span
    const onGround = down ? 1 : arrive * (0.861 + (first ? 0.139 : 0.027))
    const z = mix(-0.829 - 0.094 * span - reach + 0.126 * jack, landZ, onGround)
    const h = 0.493 + 0.281 * long + 0.182 * lift + 0.072 * high + 0.084 * jack + (first ? -0.042 : 0.067)
    const ease = down ? ramp(elapsed, first ? 0.034 : 0.061, first ? 0.127 : 0.157) : 0
    const hold = 1 - max(ease, first ? slow : slow * 0.746)
    const liftOff = first ? 1 : 1 - ramp(elapsed, 0.0, 0.021)
    return {
      x: s * (0.217 + 0.028 * span),
      z: z + min(0.763, a.distance),
      y: down ? toe + (first ? 0 : 0.046 * liftOff) : mix(h, toe, onGround),
      toe: mix(-0.278 * lift - 0.204 * high + 0.221 * long, 0.0, onGround),
      flex: mix(-0.173 - 0.331 * lift - 0.376 * jack, -0.089, onGround),
      weight: shoot * hold,
    }
  }
  function hind(s) {
    const first = s !== lead
    const extend = (0.411 * lift + 0.632 * long) * span
    const z = 0.759 + extend + (first ? 0.069 : -0.006) * span - 0.184 * high - 0.147 * jack
    const h = 0.351 + 0.241 * long - 0.133 * lift + 0.161 * high + (first ? -0.048 : 0.056)
    const fold = ramp(arc, 0.526, 0.942)
    const hold = 1 - ramp(elapsed, 0.072, 0.178 - 0.051 * span)
    const lower = ramp(elapsed, first ? 0.003 : 0.022, first ? 0.069 : 0.082)
    const drift = max(0, a.distance - 0.471 * span)
    return {
      x: s * (0.218 + 0.023 * span),
      y: mix(mix(h, 0.317 + 0.031 * s, fold), toe, lower),
      z: mix(z, (first ? 0.632 : 0.483) - 0.17 * span, fold) + min(0.373, drift),
      toe: mix(-1.147 - 0.398 * long + 0.274 * high + 0.236 * fold, 0, lower),
      flex: mix(-(0.164 + 0.233 * long) * spread + 0.376 * high + 0.393 * fold + 0.219 * jack, 0.071, lower),
      weight: shoot * hold,
    }
  }
  const bodyDown = down ? (0.093 + 0.09 * span) * settle : 0
  return {
    feet: [front(1), front(-1), hind(1), hind(-1)],
    crouch: clamp(0.758 * press + high * 0.106 * flightEase + 0.283 * jack, 0.0, 1),
    air: flightEase,
    vY: 0,
    speed: down ? p.moveAmount : p.moveAmount * (1 - flightEase),
    drop: flight * 0.046 * long - 0.042 * press,
    hips: spine * (0.116 * tilt - 0.144 * high + 0.083 * jack),
    spine: spine * (0.163 * tilt - 0.072 * high + 0.081 * jack) - bodyDown * 0.294,
    chest: spine * (0.16 * tilt + 0.083 * lift + 0.077 * jack) - bodyDown * 0.327,
    bow: spine * (-0.122 - 0.116 * long + 0.206 * arrive),
    pitch: spine * (-0.067 - 0.124 * long + 0.057 * tilt) + 0.231 * press,
    gaze: spine * (-0.213 + 0.166 * tilt),
    earBack: 0.273 * flightEase + 0.212 * press,
    bank: p.lean * 0.373 + lead * flightEase * long * 0.19,
    alert: 0.397 + 0.473 * flightEase,
    tailPose: (u, b, y, r) => {
      const wave = sin(age * 8.367 - 4.1 * u)
      const stretch = mix(0.077, 0.319, high)
      const trail = stretch - 0.196 * tilt + 0.262 * wave + (0.216 + 0.172 * high) * ramp(u, 0.773, 1)
      const yaw = -0.123 + 0.316 * sin(3.13 * u + 3.717 * age) + 0.17 * turn + 0.462 * p.lean
      return [mix(b, trail, tailW), mix(y, yaw, tailW), r]
    },
  }
}
