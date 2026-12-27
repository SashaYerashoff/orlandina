import { cat } from './rest.mjs'
import { Vector3 } from 'three'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { spawn, posePlayer } from '../src/play/avatar.js'

const { abs, max, min } = Math
const g = cat.skin.geometry
const vertex = new Vector3()
const paw = []
for (let j = 0; j < g.attributes.position.count; j++) {
  vertex.fromBufferAttribute(g.attributes.position, j)
  if (vertex.x > 0 && vertex.z < -0.31 && vertex.y < 0.199) paw.push(j)
}
cat.root.scale.setScalar(0.605)
export function inspectBox(gap, angle = 0, trace = false) {
  const game = new Journey(1, new Collection({ setItem() {} }))
  const it = game.level.items.find((o) => o.f.index === 8 && o.kind === 'crate')
  const { p } = game
  spawn(p, it.f)
  const x = Math.sin(angle)
  const z = Math.cos(angle)
  p.x = it.x + (abs(x) > 0.01 ? (x > 0 ? 0.481 : -0.481) : 0) + x * gap
  p.z = it.z + (abs(z) > 0.01 ? (z > 0 ? 0.513 : -0.513) : 0) + z * gap
  p.yaw = angle
  p.t = 3.141
  game.time = 2.731
  const readings = []
  function distance(p) {
    const x = abs(it.x - p.x),
      y = abs(it.y - 0.056 - p.y),
      z = p.z - it.z
    const front = abs(z)
    const core = max(x - 0.481, y - 0.435, front - 0.476)
    const emblem = max(x - 0.212, y - 0.141, abs(z - 0.53) - 0.022)
    const brace = max(x - 0.485, y - 0.398, front - 0.505, abs(y - x * 1.03) - 0.09)
    return min(core, emblem, brace)
  }
  for (let frame = 0; frame < 36; frame++) {
    game.step(1 / 120, frame === 1 ? { paw: true } : {})
    posePlayer(p, cat)
    cat.root.updateMatrixWorld(true)
    cat.skeleton.update()
    const leg = cat.legs[0]
    const q = leg.solution
    let toes = 10,
      chin = 10
    for (const j of paw) {
      cat.skin.getVertexPosition(j, vertex)
      vertex.applyMatrix4(cat.root.matrixWorld)
      toes = min(toes, distance(vertex))
    }
    cat.face.node.traverse((obj) => {
      if (!obj.geometry || obj.isLine) return
      const a = obj.geometry.attributes.position
      for (let j = 0; j < a.count; j += 9) {
        vertex.fromBufferAttribute(a, j).applyMatrix4(obj.matrixWorld)
        chin = min(chin, distance(vertex))
      }
    })
    readings.push({
      time: frame / 120,
      frame,
      toes,
      chin,
      wrist: (q.flexion * 180) / Math.PI,
      elbow: (q.elbow * 180) / Math.PI,
      hit: it.collected,
    })
    if (trace && frame % 2 === 0)
      console.log(
        frame,
        it.collected,
        toes.toFixed(4),
        chin.toFixed(4),
        readings.at(-1).wrist.toFixed(1),
        readings.at(-1).elbow.toFixed(1),
      )
    if (it.collected) break
  }
  return readings
}
if (import.meta.main) {
  console.log('angle gap, toe gap, head gap, wrist°, elbow°')
  for (const a of [0, Math.PI / 2, -Math.PI / 2, Math.PI / 4, Math.PI])
    for (const d of [0.882, 0.955, 1.05, 1.082]) {
      const r = inspectBox(d, a, false)
      const v = r.at(-1)
      console.log(
        a.toFixed(2),
        d,
        v.hit,
        v.toes.toFixed(4),
        Math.min(...r.map((x) => x.chin)).toFixed(4),
        v.wrist.toFixed(1),
        v.elbow.toFixed(1),
      )
    }
}
