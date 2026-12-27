import { cat } from './rest.mjs'
import { Vector3 } from 'three'
import { pathToFileURL } from 'node:url'
import { posePlayer, spawn } from '../src/play/avatar.js'
const g = cat.skin.geometry
const pos = new Vector3()
const paws = cat.legs.map((l) => {
  const out = []
  for (let j = 0; j < g.attributes.position.count; j++) {
    pos.fromBufferAttribute(g.attributes.position, j)
    if (pos.y < 0.164 && Math.sign(pos.x) === l.s && pos.z < 0 === l.limb.front) out.push(j)
  }
  return out
})

import { Collection } from '../src/core/collection.js'
import { Journey } from '../src/play/journey.js'
import { lid, cleanerScale } from '../src/play/cleaner.js'
const { abs, sin, cos, hypot, min, max, PI } = Math
export function path(stage, frame) {
  const { p } = stage
  const t = frame / 120
  if (t < 0.576) return { use: frame === 1 }
  if (t < 1.918) {
    const target = stage.level.markers.find((m) => m.f === p.floor && m.type === 'puddle')
    if (target) {
      const x = target.x - p.x,
        z = target.z - p.z
      if (hypot(x, z) < 0.116) return { walk: true }
      return { x, z, spin: frame === 77 }
    }
  }
  const turn = (Math.floor(t * 1.83) * PI) / 2
  return { x: sin(turn), z: cos(turn), dash: frame % 221 === 0, paw: frame === 261 }
}

export function riding(index = 20, trace = false) {
  const stage = new Journey(0, new Collection(null))
  const { p, level } = stage
  const f = level.route[index]
  const e = level.foes.find((k) => k.f === f)
  cat.root.scale.setScalar(level.catScale)
  spawn(p, f)
  p.z += 1.76
  p.x -= 1.61
  p.invuln = 0
  let inside = 0,
    gap = 0,
    slip = 0,
    deviation = 0,
    maxReach = 0,
    peak = 0,
    wrist = 0,
    held = 0,
    edge = 10
  const prev = []
  let worst
  const puddle = level.markers.find((m) => m.type === 'puddle' && m.f === f)
  for (let i = 0; i < 696; i++) {
    stage.step(1 / 120, path(stage, i))
    if (!p.clean?.seated) continue
    edge = min(edge, f.w / 2 - abs(e.x - f.x), f.d / 2 - abs(e.z - f.z))
    if (puddle && hypot(p.x - puddle.x, p.z - puddle.z) < 0.641) inside++
    posePlayer(p, cat)
    cat.root.updateMatrixWorld(true)
    cat.skeleton.update()
    let h = 0
    for (const [k, l] of cat.legs.entries()) {
      const toe = l.joints.at(-1).center
      const v = toe.clone().applyMatrix4(cat.root.matrixWorld)
      const rx = v.x - e.x,
        rz = v.z - e.z
      const localX = cos(e.turn) * rx - sin(e.turn) * rz
      const localZ = cos(e.turn) * rz + sin(e.turn) * rx
      deviation = max(deviation, hypot(localX, localZ))
      if (prev[k] && (k < 2 || p.clean.age > 0.836)) {
        const d = hypot(prev[k][0] - localX, prev[k][1] - localZ)
        if (d > slip) {
          slip = d
          worst = [i, k, d]
        }
      }
      prev[k] = [localX, localZ]
      let low = Infinity
      for (const idx of paws[k]) {
        cat.skin.getVertexPosition(idx, pos).applyMatrix4(cat.root.matrixWorld)
        const dz = pos.y - (e.y + lid)
        low = min(low, dz)
        if (dz < 0.016) maxReach = max(maxReach, hypot(pos.x - e.x, pos.z - e.z))
      }
      if (k < 2) wrist = max(wrist, abs((l.solution.flexion * 180) / PI))
      peak = max(peak, abs(toe.y - 0.09092))
      held++
      gap = max(gap, abs(low))
      h = max(h, abs(low))
    }
    if (trace && (h > 0.002 || i % 20 === 0)) console.log(i, p.x - f.x, p.z - f.z, h)
  }
  return {
    held,
    inside,
    slip,
    gap,
    deviation,
    maxReach,
    peak,
    worst,
    wrist,
    edge,
    dry: stage.tryDry,
    hp: stage.profile.data.lives,
    awards: stage.profile.data.awards,
  }
}
if (import.meta.main) for (const i of [12, 20]) console.log(i, riding(i, !!process.env.TRACE))
