import { cat } from './rest.mjs'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { posePlayer, spawn, shortest } from '../src/play/avatar.js'
import { showPiece } from '../src/play/boss.js'
const { abs, min, max } = Math
export function turn(yaw, id = 0) {
  const stage = new Journey(id, new Collection(null))
  const { p, level, boss: b } = stage
  cat.root.scale.setScalar(level.catScale)
  spawn(p, level.last)
  p.yaw = yaw
  stage.win()
  b.dead = true
  b.phase = 'done'
  const prev = []
  let peak = 0,
    slide = 0,
    held = 0,
    wrist = 0
  for (let j = 0; j < 288; j++) {
    stage.step(1 / 120, {})
    const v = p.prize
    if (!v) continue
    posePlayer(p, cat)
    cat.root.updateMatrixWorld(true)
    let support = 0
    for (const [k, l] of cat.legs.entries()) {
      const toe = l.joints.at(-1).center
      const pos = toe.clone().applyMatrix4(cat.root.matrixWorld)
      const high = toe.y - 0.09092
      const stance = abs(high) < 0.00001
      if (stance && prev[k]) {
        slide = max(slide, pos.distanceTo(prev[k]))
        held++
      }
      if (stance) support++
      prev[k] = stance ? pos : null
      if (k < 2) wrist = max(wrist, abs((l.solution.flexion * 180) / Math.PI))
      peak = max(peak, high)
    }
    if (support < 2 && process.env.TRACE) console.log(j, support)
  }
  return { peak, slide, held, wrist, turn: abs(shortest(showPiece - p.yaw)) }
}
if (import.meta.main) for (const yaw of [-3, 0, 0.4, 1.8, 2.1]) console.log(yaw, turn(yaw))
