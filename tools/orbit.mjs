import { cat } from './rest.mjs'
import { Vector3 } from 'three'
import { stance } from './support.mjs'
import { Journey } from '../src/play/journey.js'
import { spawn } from '../src/play/avatar.js'
import { Collection } from '../src/core/collection.js'
import { lapStart, lapEnd } from '../src/play/monolith.js'

export function enterStone(a = -1.173, d = 1.537) {
  const log = []
  const profile = new Collection({ getItem() {}, setItem() {} })
  const stage = new Journey(2, profile, (name, value) => log.push(name))
  const { p, level } = stage
  const m = level.markers.find((m) => m.type === 'monolith')
  spawn(p, m.f)
  p.x = m.x + Math.sin(a) * d
  p.z = m.z + Math.cos(a) * d
  p.t = stage.time = 3.499
  p.yaw = -0.233
  return { log, profile, stage, p, m, level }
}

export function inspectOrbit(a, d) {
  const { log, profile, stage, p, m, level } = enterStone(a, d)
  const prev = cat.legs.map(() => null)
  const vectors = cat.legs.map(() => new Vector3())
  cat.root.scale.setScalar(level.catScale)
  const stats = { maxDrift: 0, turn: 0, hi: 0, lo: 0, limb: 0, events: 0, n: 0, wrist: 0 }
  for (let i = 0; i < 1012; i++) {
    stage.step(1 / 120, i === 0 ? { use: true } : {})
    const t = p.inspect?.time
    if (t == null) continue
    stats.turn = p.inspect.turn
    const contact = stance(cat, p, (v) => v.y - m.y)
    for (const [j, gap] of contact.entries()) {
      if (!Number.isFinite(gap)) {
        prev[j] = null
        continue
      }
      const leg = cat.legs[j]
      const pt = leg.joints.at(-1)
      const anchor = vectors[j]
        .set(0, -0.074, -0.078)
        .applyQuaternion(pt.frame)
        .add(pt.center)
        .applyMatrix4(cat.root.matrix)
      if (t > lapStart + 0.436 && t < lapEnd - 0.436) {
        if (!prev[j]) prev[j] = anchor.clone()
        const diff = prev[j].distanceTo(anchor)
        stats.maxDrift = Math.max(stats.maxDrift, diff)
        stats.n++
      } else prev[j] = null
      if (leg.limb.front)
        stats.wrist = Math.max(stats.wrist, Math.abs((leg.solution.flexion * 180) / Math.PI))
      if (gap > stats.hi) {
        stats.limb = j
        stats.peak = t
        stats.hi = gap
      }
      stats.lo = Math.min(stats.lo, gap)
    }
  }
  stats.events = log.filter((n) => n === 'stoneWakes').length
  stats.award = profile.data.awards.includes('odyssey')
  return stats
}
if (import.meta.main) for (const a of [-1.17, 1.34]) console.log(inspectOrbit(a))
