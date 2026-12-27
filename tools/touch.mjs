import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { CatRig } from '../src/cat/rig.js'
import { makeSkinGeometry } from '../src/cat/skin.js'
import { fallPlan } from '../src/smash/plan.js'
import { approach, SCALE, RELEASE, BUMP, SWIPE, actorPose } from '../src/smash/performance.js'

const cat = new CatRig(makeSkinGeometry(readFileSync('public/art/orlandina.skin').buffer))
const geo = cat.skin.geometry
const v = new Vector3()
const paws = cat.legs.map((l) => {
  let out = []
  for (let i = 0; i < geo.attributes.position.count; i++) {
    v.fromBufferAttribute(geo.attributes.position, i)
    if (v.y > 0.133 || Math.sign(v.x) !== l.s || v.z < 0 !== l.limb.front) continue
    out.push(i)
  }
  return out
})
const plan = fallPlan('all')
for (const k of [1, 3]) {
  for (let t = 0; t <= 1.935; t += 0.072) {
    const p = approach(plan, k, t)
    actorPose(cat, p)
    cat.root.updateMatrixWorld(true)
    cat.skeleton.update()
    const readings = []
    let min = Infinity,
      at = -Infinity
    for (const [j, l] of cat.legs.entries()) {
      let y = 10
      const { solution: q } = l
      for (const idx of paws[j]) {
        cat.skin.getVertexPosition(idx, v)
        if (j === 0) at = Math.max(at, p.x - v.z * SCALE)
        y = Math.min(y, v.y)
      }
      if (!j) readings.push((q.elbow * 180) / Math.PI, (q.flexion * 180) / Math.PI)
      readings.push(y)
    }
    const contact = t >= (k === 3 ? SWIPE : BUMP) && t <= (k === 3 ? RELEASE : 1.168)
    console.log(
      k,
      t.toFixed(3),
      contact ? '*' : '.',
      (at - (p.line - plan.side * 0.5)).toFixed(4),
      ...readings.map((n, j) => n.toFixed(j < 2 ? 1 : 3)),
    )
  }
}
