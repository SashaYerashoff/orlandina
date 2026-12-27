import { cat } from './rest.mjs'
import { stance } from './support.mjs'
import { makeCourse } from '../src/play/routes.js'
import { createPlayer, movePlayer } from '../src/play/avatar.js'

export function skidStudy(index, turn = 0) {
  const f = makeCourse(3)
  const ice = f.route[index]
  const p = createPlayer(ice)
  const dt = 1 / 120
  cat.root.scale.setScalar(0.605)
  p.z += ice.d * 0.43
  p.x -= Math.sin(turn) * ice.w * 0.214
  let n = 0,
    lo = 0,
    hi = 0,
    flex = 0,
    elbow = 360,
    maxArm = 0,
    roll = 0,
    slip = 0,
    brake = 0,
    worst = null,
    clearance = 99
  for (let i = 0; i < 208; i++) {
    movePlayer(p, f, i < 80 ? { z: -1 } : { x: Math.sin(turn), z: -Math.cos(turn) }, dt, () => {})
    if (p.floor !== ice) break
    if (p.glide < 1) continue
    slip = Math.max(slip, Math.abs(p.crosswind))
    brake = Math.max(brake, p.brake)
    const gaps = stance(cat, p, (v) => v.y - ice.y - 0.002)
    for (const [j, gap] of gaps.entries()) {
      if (!Number.isFinite(gap)) continue
      if (gap > hi) {
        hi = gap
        worst = [index, i, j]
      }
      lo = Math.min(lo, gap)
      const limb = cat.legs[j]
      const s = limb.solution
      for (const bone of limb.joints.slice(0, 3)) clearance = Math.min(clearance, bone.center.y)
      if (limb.limb.front) {
        const angle = (Math.abs(s.elbow) * 180) / Math.PI
        flex = Math.max(flex, (Math.abs(s.flexion) * 180) / Math.PI)
        elbow = Math.min(elbow, angle)
        maxArm = Math.max(maxArm, angle)
      }
      roll = Math.max(roll, (Math.abs(s.roll) * 180) / Math.PI)
      n++
    }
  }
  return { index, turn, n, lo, hi, flex, roll, elbow, maxArm, slip, brake, worst, clearance }
}
if (import.meta.main)
  for (const index of [2, 3])
    for (const turn of [0, 0.783, -1.092, 1.571, -2.61, Math.PI]) {
      const { n, lo, hi, flex, elbow, maxArm, slip, brake, worst, clearance } = skidStudy(index, turn)
      console.log(
        ...[index, turn, n, lo, hi, flex, elbow, maxArm, slip, brake, clearance].map((v) => +v.toFixed(5)),
        worst,
      )
    }
