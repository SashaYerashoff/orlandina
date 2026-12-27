import { Group, Matrix4, Vector3 } from 'three'
import { pathToFileURL } from 'node:url'
import { cat } from './rest.mjs'
import { stance } from './support.mjs'
import { wrapping } from '../src/creatures/unfold.js'
import { cartonRadius as radius } from '../src/play/carton.js'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { spawn } from '../src/play/avatar.js'
const { abs, min, max } = Math
const sc = new Group()
const parcel = wrapping(sc, () => 'paint')
const mask = [cat.face.node.children[0], ...cat.face.ears.map((e) => e.children[0])]
cat.root.scale.setScalar(0.605)
const inverse = new Matrix4(),
  v = new Vector3()
export function wriggle({ yaw = 0, button = 'paw', when = 0.839, trace = false } = {}) {
  const run = new Journey(3, new Collection(null))
  const { p, boss: b } = run
  spawn(p, b.arena)
  p.invuln = 0
  p.z += 2.219
  p.yaw = yaw
  let gap = Infinity,
    at = -1,
    low = Infinity,
    flex = 0,
    foot = 0,
    seen = 0,
    frames = 0
  let breakTime
  for (let j = 0; j < 722; j++) {
    const step = p.pack && p.pack.delay >= when ? { [button]: true } : {}
    run.step(1 / 120, step)
    if (!b.pack) continue
    if (!breakTime && !p.pack) breakTime = run.time
    if (breakTime != null && run.time - breakTime > 0.539) break
    parcel.apply(b, run.time, p)
    sc.updateMatrixWorld(true)
    const cap = parcel.top
    inverse.copy(cap.matrixWorld).invert()
    const gaps = stance(cat, p, (pt) => pt.y - b.base - 0.0585)
    let space = Infinity
    for (const shape of mask) {
      const g = shape.geometry.attributes.position
      for (let i = 0; i < g.count; i++) {
        shape.getVertexPosition(i, v).applyMatrix4(shape.matrixWorld).applyMatrix4(inverse)
        const dist = max(abs(v.x) - radius - 0.103, abs(v.z) - radius - 0.103, abs(v.y - 0.053) - 0.182)
        space = min(space, dist)
      }
    }
    const age = run.time - b.pack.at
    if (trace && j % 3 === 0)
      console.log(
        age.toFixed(3),
        space.toFixed(4),
        p.pack ? 'in' : 'out',
        gaps.map((v) => v.toFixed(3)).join(' '),
      )
    if (space < gap) {
      gap = space
      at = age
    }
    if (p.pack && age > 0.238) {
      seen++
      foot = max(foot, ...gaps.map(abs))
      for (const leg of cat.legs.slice(0, 2)) flex = max(flex, (abs(leg.solution.flexion) * 180) / Math.PI)
    }
    if (!p.pack) low = min(low, space)
    frames++
  }
  return { frames, seen, gap, low, at, foot, flex }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log(wriggle({ trace: !!process.env.TRACE }))
}
