import { Vector3 } from 'three'
import { pathToFileURL } from 'node:url'
import { makeCourse } from '../src/play/routes.js'
import { createPlayer, posePlayer } from '../src/play/avatar.js'
import { floorAt, padStep } from '../src/play/contour.js'
import { cat } from './rest.mjs'

const g = cat.skin.geometry
const v = new Vector3()
const soles = cat.legs.map((l) => {
  const out = []
  for (let i = 0; i < g.attributes.position.count; i++) {
    v.fromBufferAttribute(g.attributes.position, i)
    if (v.y > 0.056 || Math.sign(v.x) !== l.s || v.z < 0 !== l.limb.front) continue
    out.push(i)
  }
  return out
})
export function stance(cat, p, probe) {
  posePlayer(p, cat)
  cat.root.updateMatrixWorld(true)
  cat.skeleton.update()
  return cat.legs.map((l, i) => {
    if (p.moveAmount > 0.001 && l.step.swing > 0.002) return NaN
    let gap = Infinity
    for (const j of soles[i]) {
      cat.skin.getVertexPosition(j, v).applyMatrix4(cat.skin.matrixWorld)
      gap = Math.min(gap, probe(v))
    }
    return gap
  })
}
export function footprint(index, speed, steps = 77) {
  const stage = makeCourse(2)
  const f = stage.route[index]
  const p = createPlayer(f)
  cat.root.scale.setScalar(stage.catScale ?? 0.605)
  const stats = { index, speed, min: 10, max: -10, n: 0, carpus: 0 }
  for (let i = 0; i < steps; i++) {
    p.t = i * 0.4137
    p.phase = (i * 0.417) % 1
    p.moveAmount = speed
    p.yaw = i * 2.131
    p.x = f.x + Math.sin(i * 0.421) * 0.806
    p.z = f.z + Math.cos(i * 0.623) * 0.348 * f.d
    if (f.radial) for (let k = 0; k < 57; k++) padStep(f, p, p.t + k / 120, 1 / 120)
    p.y = floorAt(f, p.x, p.z)
    const result = stance(cat, p, (v) => v.y - floorAt(f, v.x, v.z))
    for (const [j, gap] of result.entries()) {
      if (!Number.isFinite(gap)) continue
      stats.min = Math.min(stats.min, gap)
      stats.max = Math.max(stats.max, gap)
      stats.n++
      if (j <= 1)
        stats.carpus = Math.max(stats.carpus, (Math.abs(cat.legs[j].solution.flexion) * 180) / Math.PI)
    }
  }
  return stats
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.table([4, 17, 1].flatMap((f) => [0, 2.1, 5.55, 9].map((v) => footprint(f, v, 361))))
}
