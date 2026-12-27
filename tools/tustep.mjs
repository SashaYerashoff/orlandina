import { cat } from './rest.mjs'
import { Loft } from '../src/play/loft.js'
import { Collection } from '../src/core/collection.js'
import { posePlayer, spawn } from '../src/play/avatar.js'
const { abs, min, max } = Math

export function dance(yaw = 1.57, x = -6.435, z = -3.821) {
  const stage = new Loft(new Collection(null))
  const { p, level } = stage
  cat.root.scale.setScalar(level.catScale)
  spawn(p, level.shelf)
  Object.assign(p, { x, z, yaw })
  stage.step(1 / 120, { use: true })
  let grip = 0,
    wrist = 0,
    steps = 0,
    low = 1,
    held = 0,
    slide = 0,
    peak = 0,
    skid = 0
  const prev = []
  for (let j = 0; j < 519; j++) {
    stage.step(1 / 120, {})
    const v = p.vinyl
    if (!v) continue
    posePlayer(p, cat)
    cat.root.updateMatrixWorld(true)
    for (const [k, l] of cat.legs.entries()) {
      const toe = l.joints.at(-1).center
      const pos = toe.clone().applyMatrix4(cat.root.matrixWorld)
      const high = toe.y - 0.09092
      const stance = abs(high) < 0.00001
      if (stance && prev[k] && v.age > 0.077 && v.age < 3.78) {
        const d = pos.distanceTo(prev[k])
        slide = max(slide, d)
        if (d > 0.0001) skid++
      }
      prev[k] = stance ? pos : null
      if (k < 2) wrist = max(wrist, abs((l.solution.flexion * 180) / Math.PI))
      if (v.age > v.duration && j < 491 && v.age < 3.744) {
        steps++
        if (k < 2) peak = max(peak, high)
        if (k >= 2) {
          held++
          grip = max(grip, abs(high))
        }
      }
      low = min(low, high)
    }
  }
  return { steps, held, peak, grip, wrist, low, slide, skid }
}
if (import.meta.main)
  for (const yaw of [-3, -2, -1, 0, 1.4, 1.89, 2.139]) {
    console.log(yaw, dance(yaw, -6.852, -3.499))
  }
