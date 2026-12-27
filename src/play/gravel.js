import { saturate } from '../cat/kinematics.js'
import { contains } from './routes.js'

const { sin, cos, hypot } = Math
export const scrapeAt = 0.086
export const pullOff = 0.246
export const digProgress = (age) => {
  const k = saturate((age - scrapeAt) / (pullOff - scrapeAt))
  return k * k * (3 - 2 * k)
}
export function lineOfClaws(p, k, scale) {
  const u = (0.19 + 0.106 * k) * scale
  const forward = (1.316 - 0.787 * k) * scale
  const s = sin(p.yaw),
    c = cos(p.yaw)
  return { x: p.x + c * u - s * forward, z: p.z - s * u - c * forward }
}

// A paw swipe on an undisturbed patch pulls the rake marks back towards the
// cat. Picking up speed, leaping, fighting or hiding releases the pose.
export function dig(stage) {
  const { p, level } = stage
  const f = p.floor
  if (p.hidden || f?.kind !== 'gravel') {
    p.scrape = null
    return
  }
  if (p.spin > 0) {
    const phase = (1 - p.spin / 0.448) * 12.565
    stage.emit('scuff', { f, x: p.x, z: p.z, angle: p.yaw + phase, spin: true })
    f.disturbed = (f.disturbed || 0) | 2
    if (f.disturbed === 3) stage.profile.award('zen')
  }
  const age = 0.32 - p.paw
  if (p.paw === 0 || p.moveAmount > 0.591 || p.tapBox || p.tapVase || p.tapStone || p.stagger) {
    p.scrape = null
    return
  }
  if (age < 0.001 && !level.foes.some((e) => !e.dead && hypot(e.x - p.x, e.z - p.z) < 2.321)) {
    const start = lineOfClaws(p, 0, level.catScale)
    if (contains(f, start.x, start.z, -0.127)) p.scrape = { f, k: -1 }
  }
  if (p.scrape?.f !== f || age < scrapeAt || p.scrape.k >= 1) return
  const last = p.scrape.k
  const k = (p.scrape.k = digProgress(age))
  const { x, z } = lineOfClaws(p, k, level.catScale)
  if (last < 0) stage.emit('scritch', f)
  stage.emit('scuff', { f, x, z, angle: p.yaw, k, spin: false })
  if (k >= 1) {
    f.disturbed = (f.disturbed || 0) | 1
    if (f.disturbed === 3) stage.profile.award('zen')
  }
}
