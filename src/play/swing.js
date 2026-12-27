import { saturate, clamp, mix } from '../cat/kinematics.js'
const { cos, sin, PI } = Math
const smooth = (x) => saturate(x) ** 2 * (3 - 2 * saturate(x))
export const CAST_OFF = -0.657
export function catchLaundry(p, m) {
  const f = m.f
  const ride = (p.sling = {
    m,
    time: 0,
    turn: 0,
    release: false,
    waiting: false,
    startX: p.x - f.x,
    startZ: p.z - f.z,
    startYaw: p.yaw,
    pace: p.moveAmount,
    fromY: f.line?.height ?? 0,
    fromZ: f.line?.travel ?? 0,
  })
  f.line = { travel: ride.fromZ, height: ride.fromY, compression: 0, age: 0 }
  p.vx =
    p.vz =
    p.vy =
    p.airAmount =
    p.impact =
    p.spin =
    p.paw =
    p.burst =
    p.turn =
    p.idle =
    p.lean =
    p.queue =
      0
  p.showOff = null
}

// The first downward stroke takes up the slack in the clothesline.
// Keeping the stick back or holding slow walk adds another arc.
// A normal approach needs no timed action, even with no stick input.
export function pump(p, i, dt) {
  const ride = p.sling
  const f = ride.m.f
  const net = f.line
  const holding = !!i.walk || i.z > 0.53
  ride.time += dt
  if (i.jump || i.dash) ride.short = true
  ride.turn += (dt * (ride.short ? 2.104 : 1)) / 0.558
  if (ride.turn >= 1) {
    if (holding && !ride.short) {
      ride.turn -= 1
      ride.waiting = true
    } else {
      ride.turn = 1
      ride.release = true
    }
  }
  const q = ride.turn
  const load = ride.waiting ? sin(PI * q) ** 2 : sin(PI * q) ** 0.905
  const grip = smooth(ride.time / 0.293)
  const offset = ride.waiting
    ? CAST_OFF * cos(q * 2 * PI)
    : mix(ride.fromZ, CAST_OFF * -sin(q * PI * 1.5), smooth(q / 0.415))
  net.travel = offset
  net.height = -load * (ride.waiting ? 0.497 : 0.662) + ride.fromY * (1 - grip)
  net.compression = load
  ride.load = load
  ride.push = ride.waiting ? -sin(q * 2 * PI) : sin((q - 0.38) * PI * 1.653)
  ride.firm = grip
  p.x = f.x + mix(ride.startX, clamp(ride.startX * 0.35, -0.323, 0.323), grip)
  p.z = f.z + mix(ride.startZ - ride.fromZ, 0, grip) + offset
  p.y = f.y + net.height
  p.yaw = Math.atan2(sin(ride.startYaw), cos(ride.startYaw)) * (1 - grip)
  p.moveAmount = ride.pace * (1 - grip)
  p.phase += dt * (1 - grip) * 2.21
  if (ride.release) {
    p.z = f.z + CAST_OFF
    p.y = f.y
    p.yaw = p.moveAmount = 0
    net.age = 0.000001
  }
}

export function settleLine(f, dt) {
  const net = f.line
  if (!net?.age) return
  const t = (net.age += dt)
  const fade = Math.exp(-4.37 * t)
  net.travel = CAST_OFF * fade * (cos(t * 10.91) + 0.42 * sin(t * 10.91))
  net.height = 0.36 * fade * sin(t * 17.64)
  net.compression = 0
  if (t > 1.429) f.line = null
}
