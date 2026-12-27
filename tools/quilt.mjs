import { cat } from './rest.mjs'
import { posePlayer, spawn } from '../src/play/avatar.js'
import { Loft } from '../src/play/loft.js'
import { Collection } from '../src/core/collection.js'
const { abs, min, max, sin, cos, PI } = Math

export function quilt() {
  let contact = 0,
    slide = 0,
    peak = 0,
    flex = 0,
    low = 1,
    support = 4,
    turns = 0,
    observed = 0
  for (let j = 0; j < 90; j++) {
    const onSeat = j % 3 === 0,
      s = new Loft(new Collection(null)),
      { level, p } = s
    const f = level.footstool
    if (onSeat) spawn(p, f)
    cat.root.scale.setScalar(level.catScale)
    const d = onSeat ? 0.849 : 1.999,
      a = j * 2.4121
    Object.assign(p, { x: f.x + d * sin(a), z: f.z + d * cos(a), yaw: a + 0.761 })
    s.step(1 / 120, { use: true })
    const prev = []
    if (!p.visit?.settleTurn) continue
    turns++
    let used = false
    for (let tick = 0; tick < 300 && p.visit; tick++) {
      s.step(1 / 120, {})
      if (!p.visit?.pivot) continue
      used = true
      posePlayer(p, cat)
      cat.root.updateMatrixWorld(true)
      let n = 0
      for (const [k, l] of cat.legs.entries()) {
        const toe = l.joints.at(-1),
          v = toe.center.clone().applyMatrix4(cat.root.matrixWorld)
        const high = toe.center.y - 0.09092
        const planted = abs(high) < 0.00001
        if (planted) n++
        if (prev[k] && planted) {
          slide = max(slide, v.distanceTo(prev[k]))
          contact++
        }
        peak = max(peak, high)
        low = min(low, high)
        prev[k] = planted ? v : null
        if (k < 2) flex = max(flex, abs((l.solution.flexion * 180) / PI))
      }
      support = min(n, support)
    }
    if (used) observed++
  }
  return { contact, slide, peak, flex, low, support, turns, observed }
}
if (import.meta.main) console.log(quilt())
