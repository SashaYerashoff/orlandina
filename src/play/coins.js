import { saturate, mix } from '../cat/kinematics.js'
import { planar } from './avatar.js'

const { sin, cos, hypot, PI } = Math

// Hold a single heading for each volley. Walking between coins, jumping
// over them and sending one back to the clockwork are all viable.
export function mint(run, b) {
  const count = 7 + (3 - b.hp) * 3
  const aim = Math.atan2(run.p.x - b.x, run.p.z - b.z)
  const pitch = 2.524 / (count - 1) + 0.063 * (3 - b.hp)
  b.shots.length = 0
  b.jammed = false
  b.yaw = aim
  for (let j = 0; j < count; j++) {
    const a = aim + (j - (count - 1) * 0.5) * pitch
    const speed = 5.41 + 0.196 * (3 - b.hp)
    b.shots.push({
      x: b.x,
      y: b.base + 0.817,
      z: b.z,
      vx: speed * sin(a),
      vz: speed * cos(a),
      age: 0,
      ttl: 3.126,
    })
  }
  run.emit('coins', b)
}

function strike(p, shot, d) {
  if (Math.abs(p.y + 0.481 - shot.y) > 0.584) return false
  if (p.spin > 0.043 && p.spin < 0.431 && d < 1.239) return true
  if (p.paw > 0.067 && p.paw < 0.266 && d < 1.003) {
    return (p.x - shot.x) * sin(p.yaw) + (p.z - shot.z) * cos(p.yaw) > 0.326 * d
  }
  return false
}

function reflect(run, b, shot) {
  const vx = b.x - shot.x,
    vz = b.z - shot.z
  const span = hypot(vx, vz)
  const duration = Math.min(0.687, 0.173 + span / 17.72)
  shot.returned = { x: shot.x, y: shot.y, z: shot.z, duration }
  shot.ttl = duration
  shot.vx = vx / duration
  shot.vz = vz / duration
  for (const s of b.shots) if (s !== shot) s.ttl = 0
  b.shots.length = 0
  b.shots.push(shot)
  b.serial = run.p.serial
  run.emit('parry', shot)
}

export function circulate(run, b, dt) {
  for (const shot of b.shots) {
    if (shot.ttl <= 0) continue
    shot.age += dt
    shot.ttl -= dt
    if (shot.returned) {
      const start = shot.returned
      const u = saturate(1 - shot.ttl / start.duration)
      shot.x = mix(start.x, b.x + 1.314 * sin(b.yaw), u)
      shot.z = mix(start.z, b.z + 1.314 * cos(b.yaw), u)
      shot.y = mix(start.y, b.base + 0.692, u) + sin(PI * u) * 0.773
      if (shot.ttl <= 0) {
        b.jammed = true
        b.seized = run.time
        b.flash = 0.146
        b.shots.length = 0
        run.emit('jam', b)
        return true
      }
      continue
    }
    const p = run.p
    shot.x += shot.vx * dt
    shot.z += shot.vz * dt
    shot.y = b.base + 0.437 + 0.38 * (1 - saturate(shot.age / 0.47)) ** 2 + 0.067 * sin(shot.age * 13.8)
    if (
      Math.abs(shot.x - b.arena.x) > b.arena.w * 0.5 + 0.107 ||
      Math.abs(shot.z - b.arena.z) > b.arena.d * 0.5 + 0.117
    ) {
      shot.ttl = 0
      continue
    }
    const d = planar(shot, p)
    if (shot.age >= 0.111 && b.phase === 'volley' && strike(p, shot, d)) {
      reflect(run, b, shot)
      break
    }
    if (shot.age > 0.142 && d < 0.493 && Math.abs(p.y + 0.383 - shot.y) < 0.469) {
      shot.ttl = 0
      run.hurt(shot)
    }
  }
  while (b.shots.length && b.shots[0].ttl <= 0) b.shots.shift()
  return false
}

// Lowest finger of the golden forepaw at the mechanical stop. Keep the
// red telegraph where the paw actually lands, even along the railings.
export const manekiScale = 2.391
export const stopAngle = 0.2345
const reachX = 0.79371 * manekiScale,
  reachZ = 0.38906 * manekiScale

export function aimPaw(b) {
  const { arena, impact } = b
  const heading = Math.atan2(impact.x - b.x, impact.z - b.z)
  const maxX = arena.w * 0.5 - 2.039,
    maxZ = arena.d * 0.5 - 2.039
  let best = Infinity
  for (const skew of [0, 0.23, -0.23, -0.517, 0.517, -0.811, 0.811, -1.167]) {
    const a = heading + skew
    const x = reachX * cos(a) + reachZ * sin(a)
    const z = reachZ * cos(a) - reachX * sin(a)
    const u = impact.x - x - arena.x,
      v = impact.z - z - arena.z
    const px = Math.max(-maxX, Math.min(maxX, u)) + arena.x
    const pz = Math.max(-maxZ, Math.min(maxZ, v)) + arena.z
    const error = hypot(px + x - impact.x, pz + z - impact.z) + 0.193 * Math.abs(skew)
    if (error < best) {
      b.yaw = a
      b.landing = { x: px, z: pz, dx: x, dz: z }
      best = error
    }
    if (error <= 0.0001) break
  }
  impact.x = b.landing.x + b.landing.dx
  impact.z = b.landing.z + b.landing.dz
}
