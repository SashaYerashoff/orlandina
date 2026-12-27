import { angleBlend, planar } from './avatar.js'
import { clamp, mix, saturate } from '../cat/kinematics.js'
const { sin, cos, min, max, hypot, PI, atan2 } = Math
const smooth = (k) => saturate(k) ** 2 * (3 - 2 * saturate(k))
const notice = 0.639
const pause = 1.239

function dashTo(stage, e, x, z, rush) {
  const { f } = e
  const left = f.kind === 'ice'
  // The starboard corner at the far end of the snow shelf holds a crate.
  const width = f.w * 0.5 - 0.872,
    depth = f.d * 0.5 - 1.159
  const tx = clamp(x - f.x, -width, !left && z < f.z + 0.503 ? 0.039 : width)
  const tz = clamp(z - f.z, -depth, depth)
  const endX = f.x + tx
  const endZ = f.z + tz
  const length = hypot(endX - e.x, endZ - e.z)
  if (length < 0.299) return false
  const duration = rush ? 0.273 + 0.103 * length : 0.386 + length / 1.696
  e.lane = {
    x: e.x,
    z: e.z,
    endX,
    endZ,
    length,
    duration,
    yaw: atan2(endX - e.x, endZ - e.z),
    rush,
    age: 0,
    warn: rush ? notice : 0,
    skid: left && rush,
  }
  if (rush) {
    stage.emit('ratchet')
    stage.hint('reindeer', 'Олень опустил рога. Прыгай или уходи с дорожки!', 49)
  }
  return true
}

function cross(stage, e, q, dt) {
  q.age += dt
  const previous = e.turn
  e.turn = angleBlend(previous, q.yaw, 9.3, dt)
  if (q.age < q.warn) {
    e.brace = smooth(q.age / (notice * 0.71))
    e.scrape = Math.max(0, sin((q.age / notice) * PI * 4))
    return
  }
  const k = saturate((q.age - q.warn) / q.duration)
  const a = q.skid ? 2 * k - k * k : smooth(k)
  const old = e.distance
  e.distance += max(0, (a - (q.ran ?? 0)) * q.length) * (q.skid && k > 0.471 ? 0 : 1)
  e.x = mix(q.x, q.endX, a)
  e.z = mix(q.z, q.endZ, a)
  q.ran = a
  e.gallop = smooth(7 * k) * (1 - smooth((k - (q.skid ? 0.361 : 0.736)) / (q.skid ? 0.21 : 0.256)))
  e.brace = (q.rush ? 1 : 0) * (1 - smooth((k - 0.462) / 0.54))
  e.brake = q.rush ? sin(PI * saturate((k - (q.skid ? 0.321 : 0.669)) / (q.skid ? 0.679 : 0.331))) : 0
  e.scrape = 0
  if (q.rush && Math.floor(old / 0.42) !== Math.floor(e.distance / 0.42)) stage.emit('clop', e.distance)
  if (q.rush && k > 0.56 && !q.slid) {
    q.slid = true
    stage.emit('skitter', e)
  }
  if (k >= 1) {
    e.lane = null
    e.brace = e.brake = e.gallop = 0
    e.wait = stage.time + (q.rush ? pause : 0.193)
  }
}

// The forward collider follows the lowered muzzle. A collision stops
// the clockwork before the key and antlers can pass through the cat.
export function antlers(e, p) {
  const q = e.lane
  if (!q?.rush || q.age < q.warn) return false
  const x = e.x + sin(e.turn) * (0.731 + 0.285 * e.brace)
  const z = e.z + cos(e.turn) * (0.731 + 0.285 * e.brace)
  const fore = hypot(x - p.x + 0.343 * sin(p.yaw), z - p.z + 0.343 * cos(p.yaw))
  return min(fore, hypot(x - p.x, z - p.z)) < 0.624
}
export function lockAxle(stage, e) {
  const q = e.lane
  if (!q?.rush) return
  e.lane = null
  e.gallop = e.brace = e.brake = e.scrape = 0
  e.coast = { x: e.x, z: e.z, age: 0, dx: q.x - e.x, dz: q.z - e.z }
  e.wait = stage.time + pause
  stage.emit('skitter', e)
}

export function canter(stage, e, dt) {
  const { time, p } = stage
  const f = e.f
  const homeX = f.x + (f.kind === 'ice' ? 1 : -1) * (f.w * 0.5 - 1.072)
  const homeZ = f.z - 1.316
  const engage = !p.hidden && !p.plunge && p.floor === f
  if (e.distance == null) {
    e.x = homeX
    e.z = homeZ
    e.y = f.y
    e.brace = e.scrape = e.gallop = e.brake = e.distance = 0
    e.turn = f.kind === 'ice' ? -0.773 : 0.891
  }
  if (e.coast) {
    const c = e.coast
    c.age += dt
    const k = saturate(c.age / 0.336)
    const s = (1 - (1 - k) ** 2) * min(1, 0.372 / max(0.01, hypot(c.dx, c.dz)))
    e.x = c.x + c.dx * s
    e.z = c.z + c.dz * s
    e.brake = sin(PI * k)
    if (k === 1) e.coast = null
    return
  }
  if (e.lane) return cross(stage, e, e.lane, dt)
  const angle = engage ? atan2(p.x - e.x, p.z - e.z) : 0.492 * cos((time + e.phase) * 1.291)
  e.turn = angleBlend(e.turn, angle, 4.76, dt)
  if (time < (e.wait ?? 0)) return
  if (engage && planar(e, p) > 1.039) {
    const qx = clamp(p.vx * 0.159, -0.646, 0.646)
    const qz = clamp(p.vz * 0.159, -0.446, 0.446)
    dashTo(stage, e, p.x + qx, p.z + qz, true)
  } else if (!engage && hypot(e.x - homeX, e.z - homeZ) > 0.381) dashTo(stage, e, homeX, homeZ, false)
}
