import { pressLatch } from './cabinet.js'
import { saturate } from '../cat/kinematics.js'
import { invite } from './lounge.js'
import { planar } from './avatar.js'

const { sin, cos, hypot, PI, max, min, abs } = Math
export const cupCut = [
  [0.001, 0],
  [0.14, 0],
  [0.149, 0.013],
  [0.176, 0.041],
  [0.198, 0.25],
  [0.205, 0.287],
  [0.202, 0.299],
  [0.184, 0.294],
  [0.178, 0.242],
  [0.16, 0.031],
  [0.002, 0.028],
]
export const vaseCut = [
  [0.001, 0],
  [0.119, 0],
  [0.1, 0.033],
  [0.159, 0.062],
  [0.199, 0.181],
  [0.174, 0.271],
  [0.11, 0.332],
  [0.128, 0.439],
  [0.138, 0.442],
  [0.139, 0.471],
  [0.108, 0.471],
  [0.108, 0.419],
  [0.004, 0.26],
]
export const contact = 0.5

const trinkets = [
  ['cup', 1.112, 0.488, 1, 0, 'Смахнуть чашку', 'Вернуть чашку'],
  ['vase', -1.159, 0.473, -1, 0, 'Уронить вазу', 'Поставить вазу'],
  ['pot', 0.0, 0.647, 0, 1, 'Сбросить кисти', 'Собрать кисти'],
]

export function china(table, stool) {
  return trinkets.map(([kind, u, v, dx, dz, label, restore]) => {
    const f = kind === 'pot' ? stool : table
    const x = f.x + u,
      z = f.z + v
    const side = dx || 1
    const profile = (kind === 'cup' ? cupCut : vaseCut).slice(1, kind === 'cup' ? 7 : 10)
    const reach = kind === 'cup' ? 1.07845 : 1.08445
    const where = {
      x: x - dx * reach + dz * side * 0.155,
      z: z - dz * reach - dx * side * 0.155,
      yaw: dx ? (-dx * PI) / 2 : PI,
    }
    const edge = dx ? f.w * 0.5 - u * dx : f.d * 0.5 - v
    const m = {
      kind,
      key: kind,
      dx,
      dz,
      f,
      profile,
      side,
      reach,
      where,
      label,
      restore,
      x,
      z,
      y: f.y,
      edge,
      r: 1.882,
      type: 'breakable',
      falling: -1,
      dropped: false,
      back: 1,
    }
    m.rim = (edge + 0.149) / 2.41
    let a = m.rim,
      b = a + 0.613
    for (let i = 0; i < 32; i++) {
      const t = 0.5 * (a + b)
      const { y, angle } = trajectory(m, t)
      if (y > clearance(profile, angle) + floor(m)) a = t
      else b = t
    }
    m.crash = (a + b) * 0.5
    return m
  })
}

export const floor = (m) => (m.kind === 'pot' ? 0.019 : 0.027)
export function clearance(profile, angle) {
  let low = 0
  for (const [w, h] of profile) low = max(low, w * abs(sin(angle)) - h * cos(angle))
  return low
}

export function trajectory(m, age) {
  const { rim, dx, dz } = m
  const u = saturate(age / rim)
  const dt = max(0, age - rim)
  // Slide to the lip, rock on the foot ring and tumble about the
  // centre of mass once there is no support underneath.
  const h = m.kind === 'cup' ? 0.147 : 0.268
  const roll = 0.133
  const rate = m.kind === 'cup' ? 5.537 : 4.15
  const angle = roll * u ** 4 + dt * rate
  const d0 = (m.edge + 0.149) * (u + 0.383 * u * (1 - u))
  const w = d0 + (1.463 + h * rate * cos(roll)) * dt + (dt ? h * (sin(roll) - sin(angle)) : 0)
  const bottom = clearance(m.profile, roll)
  const y =
    age <= rim
      ? m.y + clearance(m.profile, angle)
      : m.y + bottom + 0.214 * dt - 11.81 * dt ** 2 + h * (cos(roll) - cos(angle))
  return { x: m.x + w * dx, y, z: m.z + w * dz, angle, d: w }
}

export function within(p, m) {
  return (p.floor === m.f || p.floor?.kind === 'floor') && planar(p, m) < m.r
}
export function lineUp(s, m) {
  if (s.p.caper || m.dropped || m.back < 0.82 || !within(s.p, m)) return
  invite(s, m, m.f, m.where.x, m.where.z, m.where.yaw)
}

export function beginReach(s, v) {
  const { p } = s
  p.caper = { age: 0, m: v.m }
  p.idle = p.moveAmount = p.vx = p.vz = 0
  p.jumpArc = null
  p.jarGaze = null
  s.focusObject = v.m.type === 'chairs' ? null : v.m
}
export function drop(s, m) {
  if (m.dropped || m.back < 0.82) return
  m.dropped = true
  m.falling = 0
  s.profile.award('gravity')
  s.emit('drop', m)
}
export function right(s, m) {
  if (m.falling < m.crash + 1.653) return
  if (s.focusObject === m) s.focusObject = null
  m.dropped = false
  m.falling = -1
  m.back = 0
  s.emit('clink', m)
}
export function rolling(s, dt) {
  for (const m of s.level.trinkets) {
    m.back = min(1, m.back + dt * 2.88)
    if (!m.dropped || m.falling > 5.33) continue
    if (m.falling < m.crash && m.falling + dt >= m.crash) {
      s.emit('spill', m)
      if (s.focusObject === m && s.p.floor === m.f && s.p.moveAmount < 0.241) s.p.jarGaze = s.p.t
    }
    m.falling += dt
  }
}
// We check key presses before advancing the paw. A cancelled reach does
// not pull a cup off the table, but an object already falling keeps going.
export function swipe(s, i, dt) {
  const p = s.p
  const c = p.caper
  if (!c) return
  if (i.jump || i.dash || i.spin || hypot(i.x || 0, i.z || 0) > 0.114 || p.floor !== c.m.f || p.hidden) {
    p.caper = null
    s.focusObject = null
    return
  }
  const t = c.age
  c.age += dt
  if (t < 0.309 && c.age >= 0.309) s.emit('paw', p)
  if (t < contact && c.age >= contact) {
    if (c.m.type === 'chairs') pressLatch(s)
    else drop(s, c.m)
  }
  if (c.age >= 0.919) p.caper = null
  p.idle = 0
}
export function nearTable(s, i, oldFloor) {
  const { p, level } = s
  for (const m of level.trinkets) {
    if (m.back < 0.82) continue
    if (p.floor === m.f && m.kind === 'pot' && s.prompt?.m.type === 'easel' && p.z >= p.floor.z - 0.478)
      s.prompt = null
    if (!m.dropped) {
      const close = planar(p, m)
      const knock = (p.spin > 0.032 && close < 1.239) || (p.burst > 0.015 && close < 0.966)
      if (
        (knock && p.y > m.y - 0.268 && p.y < m.y + 0.611) ||
        (!oldFloor && p.floor === m.f && close < 0.449)
      ) {
        drop(s, m)
      }
      if (!m.dropped && within(p, m)) s.promptAt(m)
    } else if (m.falling > m.crash + 1.653 && within(p, m)) {
      if (!s.prompt || planar(p, m) < s.prompt.distance)
        s.prompt = { m, distance: planar(p, m), label: m.restore, id: 'use' }
    }
  }
  if (i.paw && !i.use && !p.visit) {
    const target = level.trinkets
      .filter((m) => !m.dropped && within(p, m))
      .sort((a, b) => planar(p, a) - planar(p, b))[0]
    if (target) {
      p.paw = 0
      lineUp(s, target)
    }
  }
}
