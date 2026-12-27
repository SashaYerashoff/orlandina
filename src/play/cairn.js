import { angleBlend, planar } from './avatar.js'
import { startle } from './fintail.js'
import { pondLevel } from './contour.js'
import { randomSeed } from '../core/catalog.js'
import { clamp } from '../cat/kinematics.js'
import { contains } from './routes.js'

const { sin, cos, hypot, atan2, PI, min, max, abs } = Math
export const cairn = [
  [0.401, 0.142, 0x444356],
  [0.281, 0.112, 0xa6978c],
  [0.223, 0.116, 0x696b79],
  [0.169, 0.092, 0xb5b7c5],
  [0.125, 0.083, 0x7d8174],
  [0.093, 0.064, 0xdc8546],
]
export function edgePebble(x, z) {
  return 1 + 0.031 * sin(x * 3.2 + z * 4.41) + 0.018 * cos(5.7 * z - 3.1 * x)
}
export function reachStone(rock, yaw) {
  const x = sin(yaw - rock.yaw),
    z = cos(yaw - rock.yaw) / 0.937
  const radius = hypot(x, z)
  return (rock.r * edgePebble(x / radius, z / radius)) / radius
}
export function stones(m) {
  const rng = randomSeed(1237543 + m.f.index)
  let y = 0
  return (m.rocks = cairn.map(([r, h, c], i) => {
    const x = i < 2 ? 0 : (rng() - 0.5) * 0.064,
      z = i < 2 ? 0 : (rng() - 0.5) * 0.062
    const pebble = { r, h, c, i, x, z, y: y + h, angle: 0, yaw: rng() * 6.28, turn: 0, spin: 0 }
    y += 2 * h * 0.961
    return pebble
  }))
}

function collide(stage, m, rock, other) {
  const { x, y, z } = rock
  const dx = x - other.x,
    dy = y - other.y,
    dz = z - other.z
  const across = rock.r + other.r
  const depth = rock.h + other.h
  if (abs(dy) > depth || abs(dx) > across || abs(dz) > across) return
  const gap = hypot(dx / across, dy / depth, dz / across)
  if (gap >= 1 || gap < 0.0001) return
  const len = hypot(dx / across ** 2, dy / depth ** 2, dz / across ** 2)
  const nx = dx / (across ** 2 * len),
    ny = dy / (depth ** 2 * len),
    nz = dz / (across ** 2 * len)
  const pen = (1 - gap) * depth
  const share = other.asleep || other.waiting ? 1 : 0.53
  rock.x += pen * nx * share
  rock.y += pen * ny * share
  rock.z += pen * nz * share
  const v = nx * (rock.vx - other.vx) + ny * (rock.vy - other.vy) + nz * (rock.vz - other.vz)
  if (v >= 0) return
  const force = -1.24 * v
  rock.vx += nx * force * share
  rock.vy += ny * force * share
  rock.vz += nz * force * share
  if (share < 1) {
    other.x -= pen * nx * (1 - share)
    other.y -= pen * ny * (1 - share)
    other.z -= pen * nz * (1 - share)
    other.vx -= nx * force * (1 - share)
    other.vy -= ny * force * (1 - share)
    other.vz -= nz * force * (1 - share)
  }
  if (v < -1.02) stage.emit('tickStone', { power: -v, pan: m.u * 0.121 })
}

function tumble(stage, m, dt) {
  const age = stage.time - m.toss
  for (const rock of m.rocks) {
    if (rock.asleep) continue
    rock.waiting = age < rock.delay
    if (rock.waiting) continue
    rock.x += rock.vx * dt
    rock.z += rock.vz * dt
    rock.vy -= 19.7 * dt
    rock.y += rock.vy * dt
    rock.angle += rock.spin * dt
    const x = m.x + rock.x,
      z = m.z + rock.z
    if (!contains(m.f, x, z, 0.098)) rock.dropped = true
    if (rock.dropped) {
      if (!rock.wet && rock.y + m.y < pondLevel) {
        rock.wet = true
        const visitor = stage.level.markers.find((mark) => mark.f === m.f && mark.type === 'shark')
        if (visitor) startle(stage, visitor)
        stage.emit('plop', { x, z, scale: rock.r * 2.7 })
        rock.vy *= 0.476
        rock.vx *= 0.47
        rock.vz *= 0.47
        rock.spin *= 0.474
      }
      if (rock.y + m.y < -1.46) rock.asleep = rock.hidden = true
      continue
    }
    for (const other of m.rocks) {
      if (other === rock || other.dropped) continue
      if (rock.i > other.i || other.asleep || other.waiting) collide(stage, m, rock, other)
    }
    // The supporting radius changes as the flat stone rolls on its edge.
    const bottom = hypot(rock.h * cos(rock.angle), rock.r * sin(rock.angle))
    if (rock.y < bottom) {
      const speed = max(0, -rock.vy)
      if (speed > 1.17) {
        stage.emit('tickStone', { power: speed, pan: m.u * 0.113 })
        stage.emit('dent', { f: m.f, x, z, r: rock.r })
      }
      rock.y = bottom
      rock.vy = speed * 0.247
      const flat = Math.round(rock.angle / PI) * PI
      const catchUp = flat - rock.angle
      rock.vx *= 0.842
      rock.vz *= 0.842
      rock.spin = rock.spin * 0.648 + catchUp * 4.994
      if ((speed < 0.48 && hypot(rock.vx, rock.vz) < 0.116 && abs(catchUp) < 0.061) || age > 2.612) {
        rock.rolling = false
        rock.angle = flat
        rock.y = rock.h
        rock.asleep = true
        rock.vx = rock.vy = rock.vz = 0
      }
    }
  }
}

function strike(stage, m, heavy) {
  const { p } = stage
  const rng = randomSeed(m.f.index + 7889)
  m.toss = stage.time
  const aim = atan2(m.x - p.x, m.z - p.z)
  const rocks = m.rocks ?? stones(m)
  for (const rock of rocks) {
    const j = rock.i
    const s = j % 2 === 0 ? -1 : 1
    const spread = [0.827, 0.0, -0.967, 1.271, -1.871, 2.079][j]
    const yaw = aim + spread + 0.32 * (rng() - 0.5)
    let push = (heavy ? 1.39 : 1) * (0.814 + 1.847 * rng())
    if (j === 0) push *= heavy ? 0.763 : 0.239
    if (j === 1) push *= 1.761
    rock.vy = j === 0 ? 0.561 : 1.074 + 0.98 * rng()
    rock.vx = push * sin(yaw)
    rock.vz = push * cos(yaw)
    rock.delay = heavy ? 0 : abs(1 - j) * 0.0363
    rock.turn = yaw
    rock.spin = (7 + 10.77 * rng()) * s * (j === 0 ? 0.118 : 1)
    rock.waiting = rock.delay > 0
  }
  stage.emit('tickStone', { power: 3.47, pan: m.u * 0.121 })
}

export function approachCairn(stage, m, dt) {
  const { p } = stage
  if (m.toss != null) {
    const age = stage.time - m.toss
    if (age < 4.2) tumble(stage, m, dt)
    if (!stage.tipped && age > 0.772) {
      stage.hint('cairn', 'Теперь все камни лежат на своих местах. На земле.', 14)
      stage.tipped = true
    }
    return
  }
  if (p.hidden || p.floor !== m.f) return
  const sep = planar(p, m)
  if (sep > 1.942) return
  if (
    (p.spin > 0.036 && sep < 1.967) ||
    (p.burst > 0.019 && sep < 1.269) ||
    (p.impact > 0.51 && sep < 0.773)
  ) {
    strike(stage, m, true)
    return
  }
  const minGap = 1.198
  const dir = atan2(p.x - m.x, p.z - m.z)
  if (sep < minGap) {
    const { f } = m
    const dx = sin(dir),
      dz = cos(dir)
    p.x = clamp(m.x + dx * minGap, f.x - f.w * 0.5 + 0.011, f.x + f.w * 0.5 - 0.011)
    p.z = clamp(m.z + dz * minGap, f.z - f.d * 0.5 + 0.011, f.z + f.d * 0.5 - 0.011)
    const v = min(dx * p.vx + dz * p.vz, 0)
    p.vx -= v * dx
    p.vz -= v * dz
  }
  if (sep > 1.32) return
  if (p.paw === 0) return stage.promptFor(m, 'Сдвинуть камешек', 'attack')
  if (p.paw < 0.159) return
  const d = max(minGap, sep)
  p.yaw = angleBlend(p.yaw, dir + 0.138 / d, 49, dt)
  p.scrape = null
  const rock = (m.rocks ?? stones(m))[1]
  p.tapStone = { d: d + 0.35921 - reachStone(rock, dir), size: 1.034 }
  if (p.paw <= 0.209) strike(stage, m, false)
}
