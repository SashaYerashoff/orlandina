import { cat } from './rest.mjs'
import { Loft } from '../src/play/loft.js'
import { Collection } from '../src/core/collection.js'
import { posePlayer } from '../src/play/avatar.js'
const { abs, min, max } = Math
const rad = 180 / Math.PI

export function pirouette(yaw = 0, viewer = Math.PI, trace = false) {
  const stage = new Loft(new Collection(null)),
    { level, p } = stage
  cat.root.scale.setScalar(level.catScale)
  Object.assign(p, { yaw, viewer })
  const result = []
  for (const [a, b] of [
    [2.48, 4.18],
    [11.68, 16.733],
  ]) {
    const samples = [null, null, null, null],
      steps = [0, 0, 0, 0]
    let hold = 0,
      slide = 0,
      drift = 0,
      contact = 4,
      clearance = 1,
      clamped = 0,
      close = 9,
      high = 0,
      elbow = 0,
      flex = 0,
      skip = 0
    let previous = 0
    while (p.idle < b) {
      stage.step(1 / 120, {})
      if (p.idle < a) continue
      posePlayer(p, cat)
      cat.root.updateMatrixWorld(true)
      if (previous) skip = max(skip, abs(previous - p.yaw) * rad)
      previous = p.yaw
      const nose = cat.face.nose
        .clone()
        .multiply(cat.head.scale)
        .applyQuaternion(cat.head.frame)
        .add(cat.head.center)
      const tip = cat.tail.at(-1).center,
        dist = tip.distanceTo(nose)
      close = min(close, dist)
      let on = 0
      let bare = ''
      for (const [k, l] of cat.legs.entries()) {
        const toe = l.joints.at(-1).center,
          pos = toe.clone().applyMatrix4(cat.root.matrixWorld)
        const stance = abs(toe.y - 0.09092) < 0.00001
        const s = samples[k]
        if (k < 2) {
          flex = max(flex, abs(l.solution.flexion * rad))
          elbow = max(elbow, abs(l.solution.elbow * rad))
        }
        if (abs(l.solution.roll) > 0.24999) clamped++
        if (stance) {
          on++
          hold++
          if (s) {
            const d = pos.distanceTo(s)
            drift += d
            slide = max(slide, d)
          }
        } else if (s) steps[k]++
        samples[k] = stance ? pos : null
        high = max(high, toe.y - 0.09092)
        clearance = min(clearance, toe.y - 0.09092)
        bare += stance ? '•' : '-'
      }
      contact = min(contact, on)
      if (trace && a > 5 && p.idle > 14.45 && p.idle < 15.35 && Math.round(p.idle * 120) % 5 === 0) {
        console.log(
          p.idle.toFixed(2),
          bare,
          dist.toFixed(3),
          ...[
            ...tip.toArray(),
            ...nose.toArray(),
            ...tip.clone().sub(nose).applyQuaternion(cat.head.frame.clone().invert()).toArray(),
          ].map((n) => n.toFixed(2)),
        )
      }
    }
    result.push({ hold, slide, drift, steps, contact, clearance, clamped, close, high, elbow, flex, skip })
  }
  return result
}
if (import.meta.main) console.log(pirouette(0, Math.PI, !!process.env.TRACE))
