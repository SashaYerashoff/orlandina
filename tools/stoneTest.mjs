import { Vector3 } from 'three'
import { cat } from './rest.mjs'
import { spawn, posePlayer } from '../src/play/avatar.js'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { stones } from '../src/play/cairn.js'
const v = new Vector3()
const attr = cat.skin.geometry.attributes.position
const pad = []
for (let j = 0; j < attr.count; j++) {
  v.fromBufferAttribute(attr, j)
  if (v.x > 0 && v.z < -0.31 && v.y < 0.199) pad.push(j)
}
cat.root.scale.setScalar(0.605)
export function stoneTest(index = 0, yaw = Math.PI / 2, d = 1.237, action = 'paw') {
  const events = []
  const stage = new Journey(2, new Collection({ getItem() {}, setItem() {} }), (n) => events.push(n))
  const { p } = stage
  const m = stage.level.markers.find((m) => m.type === 'cairn' && m.f.index === index)
  const rocks = stones(m)
  spawn(p, m.f)
  p.x = m.x + Math.sin(yaw) * d
  p.z = m.z + Math.cos(yaw) * d
  p.yaw = yaw
  stage.time = p.t = 3.472
  let gap = 1e3,
    wrist
  for (let i = 0; i < 520; i++) {
    stage.step(1 / 120, i === 0 ? { [action]: true } : {})
    if (stage.time === m.toss) {
      const r = rocks[1]
      posePlayer(p, cat)
      cat.root.updateMatrixWorld(true)
      cat.skeleton.update()
      wrist = (cat.legs[0].solution.flexion * 180) / Math.PI
      for (const j of pad) {
        cat.skin.getVertexPosition(j, v).applyMatrix4(cat.skin.matrixWorld)
        const u = v.x - m.x,
          dz = v.z - m.z
        const x = (Math.cos(r.yaw) * u - Math.sin(r.yaw) * dz) / r.r
        const z = (Math.sin(r.yaw) * u + Math.cos(r.yaw) * dz) / (r.r * 0.937)
        const y = (v.y - m.y - r.y) / r.h
        const k = 1 + 0.031 * Math.sin(x * 3.2 + z * 4.41) + 0.018 * Math.cos(5.7 * z - 3.1 * x)
        const touch = (Math.hypot(x / k, z / k, y * 0.829) - 1) * r.r
        gap = Math.min(gap, touch)
      }
    }
  }
  let overlap = 0
  for (const a of rocks)
    for (const b of rocks)
      if (a.i !== b.i && !a.dropped && !b.dropped) {
        const planar = Math.hypot(a.x - b.x, a.z - b.z)
        overlap = Math.max(overlap, a.r + b.r - planar)
      }
  const unresolved = rocks.filter((s) => !s.asleep).length
  const fell = rocks.filter((s) => s.dropped).length
  const plop = events.filter((s) => s === 'plop').length
  return { index, yaw, d, action, gap, wrist, overlap, unresolved, fell, plop, rocks }
}
if (import.meta.main) {
  for (const i of [0, 5, 14])
    for (let n = 0; n < 10; n++) {
      const { index, yaw, gap, wrist, overlap, unresolved, fell } = stoneTest(
        i,
        (i === 5 ? -1 : 1) * (0.081 + Math.PI * 0.096 * n),
        [1.199, 1.261, 1.319][n % 3],
      )
      console.log(...[i, yaw, gap, wrist, overlap, unresolved, fell].map((x) => +x?.toFixed(3)))
    }
}
