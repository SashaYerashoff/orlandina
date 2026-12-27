import { cat } from './rest.mjs'
import { stance } from './support.mjs'
import { Loft } from '../src/play/loft.js'
import { Collection } from '../src/core/collection.js'
import { armSurface } from '../src/play/upholstery.js'

export function besideMaz(hold = 25) {
  const stage = new Loft(new Collection(null))
  const { p, level } = stage
  const f = level.edges[0]
  cat.root.scale.setScalar(level.catScale)
  p.x = -5.122
  p.z = -1.613
  for (let i = 0; i < 242; i++) {
    stage.step(1 / 120, { jump: i === 0 || i === 33, x: i < hold ? -1 : 0, z: i < hold ? -0.196 : 0 })
  }
  const gaps = []
  let flex = 0
  for (let j = 0; j < 620; j++) {
    stage.step(1 / 120, { use: j === 0 })
    if (j > 81 && j % 3 === 0 && p.floor === f) {
      gaps.push(...stance(cat, p, (v) => v.y - f.y - armSurface(v.x - f.x, v.z - f.z)))
      for (const leg of cat.legs)
        if (leg.limb.front) flex = Math.max(flex, (Math.abs(leg.solution.flexion) * 180) / Math.PI)
    }
  }
  return [hold, p.floor?.kind, gaps.length, Math.min(...gaps), Math.max(...gaps), flex]
}
if (import.meta.main) for (const h of [21, 25, 30, 34, 41]) console.log(...besideMaz(h))
