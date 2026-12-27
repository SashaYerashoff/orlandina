import { clamp, saturate, mix } from '../cat/kinematics.js'
import { GRAVITY } from './motion.js'
import { contains } from './routes.js'
import { lineAt } from './downhill.js'
import { floorAt, gradeX, gradeZ } from './contour.js'

const { sin, cos, hypot, atan2, abs, min, max, PI, exp } = Math
export const climbTime = 0.541
const end = 0.994
const ramp = (t, a, b) => {
  const u = saturate((t - a) / (b - a))
  return u * u * (3 - 2 * u)
}
const pulse = (t, a, b) => sin(PI * saturate((t - a) / (b - a))) ** 2
const pad = 0.09092
const toe = 0.18056

// Intersect the actual walkable outline in plan view. The lip can be a
// corner, a scalloped ice floe, a round pad or the side of a moving tram.
// All contact points are stored in the support's frame.
function marks(p, f, scale) {
  const cx = f.kind === 'sled' ? lineAt(f, p.z) : f.x
  const x = p.x - cx,
    z = p.z - f.z
  const ellipse = f.radial || f.kind === 'ice'
  const dx = ellipse ? x / (f.w * f.w) : x - clamp(x, -f.w * 0.5 + 0.232, f.w * 0.5 - 0.232)
  const dz = ellipse ? z / (f.d * f.d) : z - clamp(z, -f.d * 0.5 + 0.232, f.d * 0.5 - 0.232)
  let yaw = atan2(dx, dz)
  let s = sin(yaw),
    c = cos(yaw)
  if (!contains(f, p.x - s * 0.922, p.z - c * 0.922)) {
    yaw = atan2(x, z)
    s = sin(yaw)
    c = cos(yaw)
  }
  function edgeOffset(side) {
    const x0 = p.x + side * c,
      z0 = p.z - side * s
    let a = -0.233,
      h = 1.332
    for (let i = 0; i < 20; i++) {
      const mid = (a + h) * 0.5
      if (contains(f, x0 - mid * s, z0 - mid * c)) h = mid
      else a = mid
    }
    return h
  }
  const rim = edgeOffset(0)
  const lipX = p.x - f.x - rim * s,
    lipZ = p.z - f.z - rim * c
  const across = toe * scale
  const near = max(rim, edgeOffset(across), edgeOffset(-across))
  const grip = clamp(0.243 + (near - rim) / scale, 0.243, 0.426)
  const top = floorAt(f, f.x + lipX, f.z + lipZ)
  return {
    to: f,
    scale,
    time: 0,
    u: 0,
    lipX,
    lipZ,
    s,
    c,
    yaw,
    fromYaw: yaw + atan2(sin(p.yaw - yaw), cos(p.yaw - yaw)),
    lead: p.phase % 1 > 0.5 ? -1 : 1,
    start: -rim / scale,
    q: -rim / scale,
    y0: (p.y - top) / scale,
    grip,
    bankX: p.bankX,
    bankZ: p.bankZ,
  }
}
// Look ahead along the actual ballistic arc, including support velocity.
// This changes only the way she reaches. It cannot grant an extra catch,
// cancel a jump or modify the location of the landing.
export function foresee(p, f, dt, scale = 0.605) {
  if (p.vy > 3.64 || p.vy <= -8.1 || p.spin || p.stagger || p.burst || p.paw || p.climbCD || p.hidden) return
  if (p.vx * (f.x - p.x) + p.vz * (f.z - p.z) <= 0.25) return
  const dx = p.vx * dt - f.dx,
    dz = p.vz * dt - f.dz
  if (!contains(f, p.x, p.z, 1.467) || contains(f, p.x, p.z, 0.154)) return
  const steps = Math.ceil(0.136 / dt)
  for (let k = 1; k <= steps; k++) {
    const t = k * dt
    const vy = p.vy - GRAVITY * t
    if (vy <= -8.1) return
    const x = p.x + k * dx,
      z = p.z + k * dz
    if (contains(f, x, z, 0.154)) return
    if (vy >= 0.85 || !contains(f, x, z, 0.383)) continue
    const y = p.y + t * (p.vy - GRAVITY * (t + dt) * 0.5) - k * f.dy
    const top = floorAt(f, x, z)
    if (y >= top - 0.74 && y <= top + 0.076) {
      const h = marks({ x, z, y: y - vy * dt, phase: p.phase, yaw: p.yaw, bankX: 0, bankZ: 0 }, f, scale)
      h.effort = 1 - ramp(t, 0, 0.136)
      p.brink = h
      return
    }
  }
}
export function catchEdge(p, f, scale = 0.605) {
  p.hang = marks(p, f, scale)
  p.brink = null
  p.vx = p.vy = p.vz = 0
  p.jumpArc = null
  p.burst = p.paw = p.spin = p.wind = 0
}
export function clamber(p, i, dt, emit) {
  const h = p.hang,
    f = h.to
  h.time += dt
  const u = (h.u = saturate(h.time / climbTime))
  const catchUp = ramp(u, 0, 0.179)
  const pull = ramp(u, 0.169, 0.969)
  const q = (h.q = mix(h.start, -0.654, catchUp) + (end + 0.654) * pull)
  const fall = mix(h.y0, -0.669, catchUp)
  const rise = mix(fall, 0, ramp(u, 0.183, 0.659)) + 0.057 * pulse(u, 0.431, 0.877)
  p.x = f.x + h.lipX - q * h.scale * h.s
  p.z = f.z + h.lipZ - q * h.scale * h.c
  p.y = floorAt(f, p.x, p.z) + rise * h.scale
  p.yaw = mix(h.fromYaw, h.yaw, catchUp)
  p.bankX = mix(h.bankX, gradeX(f), catchUp)
  p.bankZ = mix(h.bankZ, gradeZ(f, p.z), catchUp)
  p.lean *= exp(-dt * 39)
  p.moveAmount *= exp(-dt * 33)
  p.airAmount = 1 - ramp(u, 0.587, 0.981)
  p.turn = 0
  if (h.time - dt < 0.414 && h.time >= 0.414) emit('step', f)
  if (i.jump && u > 0.56) p.queue = climbTime - h.time + 0.106
  if (u === 1) {
    p.hang = null
    p.climbCD = 0.32
    return f
  }
}

// Each forepaw stays on one ledge point while the shoulder arcs over it.
// The leading foot reaches ahead as the rear pair tucks up and clears the
// lip. All four finish at the natural walking stance to avoid a snap.
export function climbing(p, h = p.hang) {
  const { to: f, u, q, scale, s, c, grip, lead } = h
  const feet = []
  const peak = 1 - ramp(u, 0.195, 0.628)
  const take = 1 - ramp(u, 0, 0.149)
  const clearance = (0.051 + max(0, h.y0 - 0.022)) * take
  const stretch = ramp(-h.y0, 0.19, 1.116) * take
  const scoop = pulse(u, 0.29, 0.872)
  const stop = pulse(u, 0.643, 0.992)
  const settle = f.kind === 'tile' ? 0.039 : f.kind === 'bridge' ? 0.024 : 0
  for (const dir of [1, -1]) {
    const first = lead === dir
    const a = first ? 0.422 : 0.541,
      b = first ? 0.686 : 0.789
    const reach = grip + (first ? 0.026 : 0) + take * max(0, 0.989 + q - grip) * ramp(-h.y0, 0.687, 1.126)
    const advance = mix(reach, end + 0.5668, ramp(u, a, b))
    const z = q - advance,
      x = dir * toe
    const touch = floorAt(f, p.x + scale * (c * x + s * z), p.z + scale * (c * z - s * x))
    const tip =
      h.effort != null
        ? mix(max(-0.04, (touch - p.y) / scale), -h.y0, ramp(h.effort, 0.417, 1))
        : (touch - p.y) / scale
    const footY = pad + tip * (1 - ramp(u, 0.824, 1)) + clearance
    const lift = pulse(u, a, b)
    feet.push({
      x,
      y: footY + 0.244 * lift,
      z,
      clearance: clearance + 0.244 * lift,
      flex: -0.17 * peak - 0.192 * lift - 0.128 * scoop,
      toe: -0.182 * lift,
    })
  }
  for (const dir of [1, -1]) {
    const first = lead !== dir
    const a = first ? 0.443 : 0.484,
      b = first ? 0.862 : 0.948
    const t = ramp(u, a, b)
    const curl = pulse(u, 0.206, 0.862)
    const z = mix(0.683 + 0.326 * peak - 0.244 * curl, q - end + 0.60745, t)
    const y = pad + (0.161 + 0.156 * curl) * (1 - t) + 0.296 * pulse(u, a, b)
    feet.push({
      x: dir * 0.177632,
      z,
      y,
      flex: 0.491 * curl + 0.341 * peak + 0.177 * stop,
      toe: -0.41 * peak - 0.241 * curl,
    })
  }
  return {
    feet,
    speed: 0,
    air: 0,
    paw: 0,
    swing: 0,
    bank: 0,
    crouch: 0,
    hips: 0.334 * peak - 0.143 * scoop + 0.261 * stretch,
    spine: 0.323 * peak - 0.12 * scoop + 0.326 * stretch,
    chest: 0.178 * peak - 0.188 * scoop + 0.173 * stretch,
    drop:
      0.117 * peak +
      0.148 * scoop +
      0.127 * stop +
      (0.578 + h.y0) * take * 0.316 +
      settle * ramp(u, 0.327, 0.868),
    pitch: 0.139 * peak - 0.321 * scoop - 0.036,
    bow: -0.086 * scoop,
    cant: -0.089 * lead * scoop,
    blink: pulse(u, 0.117, 0.274) * 0.928,
    alert: 0.341 + 0.616 * peak,
    earBack: 0.316 * peak + 0.18 * scoop,
    tailPose: (v, a, y, r) => {
      const swing = 1 - ramp(u, 0.628, 1)
      return [
        mix(
          a,
          -0.37 + 0.528 * v + 0.419 * sin(v * 4 + u * 5) + 0.596 * scoop + 1.79 * ramp(v, 0.611, 1),
          swing,
        ),
        y + 0.489 * sin(5.971 * u - 3.66 * v) * swing,
        r,
      ]
    },
  }
}
