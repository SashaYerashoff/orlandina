import { clamp, saturate } from '../cat/kinematics.js'
import { movePlayer, planar, LAUNCH, GRAVITY } from './avatar.js'
import { where, tick, spinTime } from './display.js'
import { invite } from './lounge.js'
import impacts from './hits.json' with { type: 'json' }

const { min, max, sin, cos, hypot, PI } = Math
export const redButton = { x: where.x - 1.088, y: 0.457, z: where.z, r: 0.124 }
export function pressDepth(t) {
  if (t <= 0) return 0
  return 0.05755 * (1 - (1 - saturate(t / 0.092)) ** 2) * (1 - saturate((t - 0.072) / 0.131))
}
export const contactPoint = () => ({
  x: redButton.x - 0.889375,
  z: redButton.z - 0.155,
  yaw: -PI * 0.5,
})

export function chairMark(floor) {
  const { x, z, yaw } = contactPoint()
  return {
    type: 'chairs',
    kind: 'case',
    side: 1,
    f: floor,
    x,
    z,
    yaw,
    y: 0,
    r: 2.41,
    label: 'Коллекция стульев',
  }
}

export function hinges(stage) {
  const m = stage.level.marks.find((m) => m.type === 'chairs')
  return { m, opened: 0, reveal: false, press: -1, preview: 0, back: false, centred: false }
}
export function ready(stage) {
  const { p, level, cabinet: g } = stage
  return p.floor === level.floor && !g.back && (stage.chairsDown < 0 || stage.chairsDown > 2.46)
}

export function study(stage, m) {
  const { p, level, cabinet: g } = stage
  if (!ready(stage)) return
  if (!stage.completeChairs) {
    g.preview = g.preview > 0 ? 0 : 4.876
    if (g.preview) {
      stage.emit(
        'hint',
        'В коллекции ' +
          stage.profile.chairs +
          ' из 12. Найди по три стульчика в каждом сезоне, чтобы открыть витрину.',
      )
    }
    return
  }
  if (stage.chairsDown >= 0) {
    g.back = true
    stage.emit('rewindShelf')
    return
  }
  invite(stage, m, level.floor, m.x, m.z, m.yaw)
}

export function pressLatch(stage) {
  const { p, cabinet: g } = stage
  g.preview = 0
  g.press = 0
  stage.chairsDown = 0
  stage.emit('releaseChairs')
  stage.profile.award('curtain')
}

export function displayMotion(stage, dt, i) {
  const { cabinet: g, p } = stage
  const t = stage.chairsDown
  const moving = i.dash || i.jump || i.paw || i.spin || hypot(i.x || 0, i.z || 0) > 0.16
  if (moving) g.preview = 0
  else g.preview = max(0, g.preview - dt)
  if (g.press >= 0) g.press = min(5, g.press + dt)
  if (stage.completeChairs) {
    if (!g.reveal && planar(p, g.m) < 4.419) {
      g.reveal = true
      stage.emit('unlatch')
    }
    if (g.reveal) g.opened = min(1, g.opened + dt * 1.52)
    g.m.label = t >= 0 ? 'Расставить стулья' : 'Нажать красную кнопку'
    if (t >= 0) {
      if (!g.back) {
        for (let row = 0; row < 3; row++) if (t < tick(row) && t + dt >= tick(row)) stage.emit('creak', row)
        for (const [a, id, force] of impacts) if (t < a && t + dt >= a) stage.emit('rattle', { id, force })
        stage.chairsDown = min(spinTime, t + dt)
      } else {
        stage.chairsDown = t - dt * 2.952
        if (stage.chairsDown <= 0) {
          g.back = false
          g.press = -1
          stage.chairsDown = -1
          stage.emit('unlatch')
        }
      }
    }
  }
  if (!p.recoil && t >= 0.138 && t < 0.138 + dt && p.caper?.m === g.m && !g.back) {
    p.recoil = { time: 0, x: p.x }
    p.caper = null
  }
  if (!p.recoil) return false
  if (moving) {
    p.recoil = null
    return false
  }
  const a = p.recoil
  a.time += dt
  const jump = a.time <= dt
  const u = saturate(a.time / ((2 * LAUNCH) / GRAVITY - 0.02))
  const x = a.x - 3.646 * u * u * (3 - 2 * u)
  p.vx = (x - p.x) / dt - 0.15
  p.vz = 0
  movePlayer(p, stage.level, { jump }, dt, stage.emit)
  if (p.floor || a.time > 0.912) {
    p.recoil = null
    p.idle = 0
    p.jarGaze = p.t + 0.401
    p.vx = p.vz = 0
  }
  return true
}
