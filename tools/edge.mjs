import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { CatRig } from '../src/cat/rig.js'
import { makeSkinGeometry } from '../src/cat/skin.js'
import { fallPlan } from '../src/smash/plan.js'
import { SCALE, followBuild, actorPose } from '../src/smash/performance.js'
const { abs, min, max, sign, hypot } = Math
const v = new Vector3()
const shape = makeSkinGeometry(readFileSync('public/art/orlandina.skin').buffer)
const cat = new CatRig(shape)
const geo = cat.skin.geometry
const paws = cat.legs.map((l) => {
  const out = []
  for (let i = 0; i < geo.attributes.position.count; i++) {
    v.fromBufferAttribute(geo.attributes.position, i)
    if (v.y > 0.166 || sign(v.x) !== l.s || v.z < 0 !== l.limb.front) continue
    out.push(i)
  }
  return out
})
const arm = []
for (let i = 0; i < geo.attributes.position.count; i++) {
  v.fromBufferAttribute(geo.attributes.position, i)
  if (v.x > 0 && v.z < 0 && v.y < 0.91) arm.push(i)
}
const degrees = (q) => (q * 180) / Math.PI
export function edgeTest(id = 'all', trace = 0) {
  const plan = fallPlan(id)
  const metrics = {
    id,
    minCarpus: 100,
    maxCarpus: -90,
    elbow: 0,
    minElbow: 200,
    minArm: 100,
    wood: 0,
    depth: 0,
    slide: 0,
    contacts: 0,
    floating: 0,
    reach: 0,
  }
  const when = {}
  const last = []
  const record = (k, x, t, bigger = true) => {
    if (bigger ? x > metrics[k] : x < metrics[k]) {
      metrics[k] = x
      when[k] = t
    }
  }
  for (let i = 0; i <= 564; i++) {
    const t = i / 120
    const p = followBuild(plan, t)
    actorPose(cat, p)
    cat.root.updateMatrixWorld(true)
    cat.skeleton.update()
    const ys = []
    let supports = 0
    for (const [j, l] of cat.legs.entries()) {
      let y = 10
      const { solution: q } = l
      for (const idx of paws[j]) {
        cat.skin.getVertexPosition(idx, v)
        y = min(y, v.y * SCALE)
      }
      if (j < 2) {
        record('minCarpus', degrees(q.flexion), t, false)
        record('maxCarpus', degrees(q.flexion), t)
        record('elbow', degrees(q.elbow), t)
        record('minElbow', degrees(q.elbow), t, false)
      }
      const endpoint = l.joints[3].center
      const x = p.x - endpoint.z * SCALE
      const z = p.z + endpoint.x * SCALE
      const stance = abs(p.pose.feet[j].y - 0.09092) < 0.00001
      if (stance) {
        supports++
        metrics.contacts++
        record('floating', abs(y), t)
        if (last[j]) record('slide', hypot(x - last[j][0], z - last[j][1]), t)
        last[j] = [x, z]
      } else last[j] = null
      ys.push(y)
    }
    let inside = 0
    for (const idx of arm) {
      cat.skin.getVertexPosition(idx, v)
      const x = p.x - v.z * SCALE
      const y = v.y * SCALE
      if (y < 0) inside = max(inside, min(-x, -y))
      record('reach', x, t)
      record('depth', -y, t)
    }
    record('wood', inside, t)
    const wrist = cat.legs[0].joints[2].center
    record('minArm', wrist.y * SCALE, t, false)
    if (trace && i % trace === 0) {
      console.log(
        t.toFixed(3),
        ...[
          p.x,
          p.x - wrist.z * SCALE,
          wrist.y * SCALE,
          p.x - cat.legs[0].joints[3].center.z * SCALE,
          degrees(cat.legs[0].solution.flexion),
          degrees(cat.legs[0].solution.elbow),
          inside,
          ...ys,
          supports,
        ].map((x) => x.toFixed(4)),
      )
    }
  }
  return { ...metrics, when }
}
if (import.meta.main) for (const id of ['all', 0]) console.log(edgeTest(id, +process.env.TRACE))
