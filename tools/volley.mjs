import { cat } from './rest.mjs'
import { Vector3 } from 'three'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { spawn, posePlayer } from '../src/play/avatar.js'

const { min } = Math
const g = cat.skin.geometry
const vertex = new Vector3()
const paw = []
for (let j = 0; j < g.attributes.position.count; j++) {
  vertex.fromBufferAttribute(g.attributes.position, j)
  if (vertex.x > 0 && vertex.z < -0.31 && vertex.y < 0.199) paw.push(j)
}
cat.root.scale.setScalar(0.605)
export function inspectSnow({
  f = 1,
  yaw = -0.719,
  at = 109,
  x = -1.109,
  z = 1.316,
  trace = false,
  delay = 0,
  run = false,
} = {}) {
  const game = new Journey(3, new Collection({ setItem() {} }))
  const { p } = game
  const e = game.level.foes.find((v) => v.f.index === f)
  spawn(p, e.f)
  p.invuln = 0
  p.x += x
  p.z += z
  p.yaw = yaw
  p.t = 3.141 + delay
  game.time = delay
  const readings = []
  let hit
  for (let j = 0; j < 182; j++) {
    game.step(1 / 120, { paw: j === at, x: run && j > at ? 1 : 0 })
    const q = e.pitch
    if (!q || !q.from || j < at - 4 || e.dead) continue
    posePlayer(p, cat)
    cat.root.updateMatrixWorld(true)
    cat.skeleton.update()
    const leg = cat.legs[0]
    const solution = leg.solution
    let toes = 10,
      chin = 10
    for (const i of paw) {
      cat.skin.getVertexPosition(i, vertex)
      vertex.applyMatrix4(cat.root.matrixWorld)
      toes = min(toes, vertex.distanceTo(q.ball) - 0.214)
    }
    cat.face.node.traverse((obj) => {
      if (!obj.geometry || obj.isLine) return
      const a = obj.geometry.attributes.position
      for (let i = 0; i < a.count; i += 7) {
        vertex.fromBufferAttribute(a, i).applyMatrix4(obj.matrixWorld)
        chin = min(chin, vertex.distanceTo(q.ball) - 0.214)
      }
    })
    const v = {
      j,
      toes,
      chin,
      wrist: (solution.flexion * 180) / Math.PI,
      elbow: (solution.elbow * 180) / Math.PI,
      hit: q.reflected,
    }
    readings.push(v)
    if (trace)
      console.log(
        j,
        q.reflected ? 'hit' : '-',
        toes.toFixed(5),
        chin.toFixed(4),
        v.wrist.toFixed(1),
        v.elbow.toFixed(1),
      )
    if (q.reflected) hit ??= v
    if (hit && j > hit.j + 7) break
  }
  return {
    readings,
    hit,
    closestFace: min(...readings.map((x) => x.chin)),
    closestPaw: min(...readings.map((x) => x.toes)),
  }
}
if (import.meta.main) {
  console.log('launch, yaw, contact step, toe gap, head gap, wrist°, elbow°')
  for (const at of [89, 103, 109, 117, 127])
    for (const yaw of [-0.719, 0, -1.546]) {
      const {
        hit: v,
        closestFace,
        closestPaw,
      } = inspectSnow({ at, yaw, trace: at === 109 && yaw === -0.719 })
      console.log(
        at,
        yaw,
        v?.j,
        v?.toes.toFixed(5),
        closestPaw.toFixed(4),
        closestFace.toFixed(4),
        v?.wrist.toFixed(1),
        v?.elbow.toFixed(1),
      )
    }
}
