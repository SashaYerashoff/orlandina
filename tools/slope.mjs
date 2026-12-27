import { cat } from './rest.mjs'
import { stance } from './support.mjs'
import { incline } from '../src/play/contour.js'
import { courses } from '../src/play/slate.js'
import { createPlayer, movePlayer } from '../src/play/avatar.js'
import { makeCourse } from '../src/play/routes.js'

export function rideRoof(index = 9, start = 0, veer = 0) {
  const level = makeCourse(2)
  const f = level.route[index]
  const p = createPlayer(f),
    { sample } = courses(f)
  const slope = incline(f)
  const c = 1 / Math.hypot(1, slope)
  const dt = 1 / 120
  cat.root.scale.setScalar(0.605)
  p.x += start
  p.z += f.d * 0.5 - 0.262
  const measure = (v) => {
    const dz = v.z - f.z
    const h = (v.y - f.y - slope * dz) * c
    return h - sample(v.x - f.x, dz + h * slope * c)
  }
  const stats = { index, start, veer, n: 0, hi: 0, lo: 0, flex: 0, slip: 0 }
  for (let i = 0; i < 162; i++) {
    movePlayer(p, level, { x: veer * Math.cos(i * 0.079), z: -0.81 }, dt)
    if (p.floor !== f) break
    if (p.skid < 0.989) continue
    stats.slip++
    const gaps = stance(cat, p, measure)
    for (const [j, gap] of gaps.entries()) {
      if (!Number.isFinite(gap)) continue
      const leg = cat.legs[j]
      if (gap > stats.hi) {
        stats.hi = gap
        stats.peak = [i, j]
      }
      stats.lo = Math.min(stats.lo, gap)
      if (leg.limb.front) stats.flex = Math.max(stats.flex, Math.abs((leg.solution.flexion * 180) / Math.PI))
      stats.n++
    }
  }
  return stats
}
if (import.meta.main)
  for (const i of [9, 20])
    for (const x of [-0.029, 0.146, 0.271])
      for (const d of [0, 0.45, 0.98]) {
        const { n, slip, hi, lo, flex, peak } = rideRoof(i, x, d)
        console.log(...[i, x, d, n, slip, hi, lo, flex].map((v) => +v.toFixed(5)), peak)
      }
