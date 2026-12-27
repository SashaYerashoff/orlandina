import { cat } from './rest.mjs'
import { stance } from './support.mjs'
import { createPlayer, posePlayer, movePlayer } from '../src/play/avatar.js'
import { makeCourse } from '../src/play/routes.js'
import { floorAt } from '../src/play/contour.js'
import { downhillGrade, lineAt } from '../src/play/downhill.js'

export function rideStudy(mode = 0, frames = 730) {
  const level = makeCourse(3)
  level.catScale = 0.605
  const f = level.route[7]
  const p = createPlayer(f),
    start = f.z + f.d / 2 - 0.499
  p.z = start
  p.x = lineAt(f, start)
  p.vz = -5.071
  cat.root.scale.setScalar(level.catScale)
  const dt = 1 / 120
  let speed = 0,
    n = 0,
    lo = 1,
    hi = -1,
    elbow = 0,
    flex = 0,
    low = 11,
    lean = 0,
    brake = 0,
    last = null
  const state = () => ({ mode, n, speed, lo, hi, elbow, flex, lean, low, brake, last })
  for (let i = 0; i < frames; i++) {
    movePlayer(
      p,
      level,
      {
        x: mode === 2 ? Math.sin(i * 0.036) : mode === 3 ? -1 : mode === 4 ? 1 : 0,
        z: mode === 1 && i > 107 && i < 213 ? 1 : -1,
        spin: mode === 2,
        dash: mode === 3,
      },
      dt,
    )
    if (!p.ride) break
    const grade = downhillGrade(f, p.z)
    const gaps = stance(cat, p, (v) => (v.y - p.y - grade * (v.z - p.z)) / Math.hypot(1, grade))
    for (const [j, gap] of gaps.entries()) {
      if (!Number.isFinite(gap)) continue
      if (gap > hi) {
        hi = gap
        last = [j, i]
      }
      lo = Math.min(lo, gap)
      const l = cat.legs[j]
      if (j <= 1) {
        flex = Math.max(flex, (Math.abs(l.solution.flexion) * 180) / Math.PI)
        elbow = Math.max(elbow, (l.solution.elbow * 180) / Math.PI)
      }
      for (const bone of l.joints.slice(0, 3)) low = Math.min(low, bone.center.y)
      n++
    }
    speed = Math.max(speed, -p.vz)
    brake = Math.max(brake, p.ride.braking)
    lean = Math.max(lean, Math.abs(p.ride.lean))
  }
  return state()
}
if (import.meta.main)
  for (let mode = 0; mode < 5; mode++)
    console.log(Object.values(rideStudy(mode)).map((v) => (typeof v === 'number' ? +v.toFixed(5) : v)))
