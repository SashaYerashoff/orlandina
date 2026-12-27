import { Vector3, Quaternion } from 'three'
import { Loft } from '../src/play/loft.js'
import { Collection } from '../src/core/collection.js'
import { trajectory } from '../src/play/china.js'
import { posePlayer } from '../src/play/avatar.js'
import { cat } from './rest.mjs'

const g = cat.skin.geometry
const vertex = new Vector3()
const paw = [[], []]
for (let j = 0; j < g.attributes.position.count; j++) {
  vertex.fromBufferAttribute(g.attributes.position, j)
  if (vertex.z < -0.31 && vertex.y < 0.199) paw[vertex.x > 0 ? 0 : 1].push(j)
}

export function inspectChina(index, a = 0, trace = false) {
  const game = new Loft(new Collection(null))
  const m = game.level.trinkets[index]
  const { p } = game
  cat.root.scale.setScalar(game.level.catScale)
  p.x = m.x + Math.sin(a) * 1.383
  p.z = m.z + Math.cos(a) * 1.383
  p.yaw = a
  const pos = new Vector3(),
    rot = new Quaternion(),
    axis = new Vector3()
  const readings = []
  function distance(point) {
    point.sub(pos).applyQuaternion(rot)
    const r = Math.hypot(point.x, point.z)
    const profile = m.profile
    let i = 1
    while (i < profile.length - 1 && profile[i][1] < point.y) i++
    const [ra, ha] = profile[i - 1],
      [rb, hb] = profile[i]
    const t = Math.max(0, Math.min(1, (point.y - ha) / (hb - ha)))
    return Math.max(point.y - profile.at(-1)[1], -point.y, r - (ra + (rb - ra) * t))
  }
  for (let frame = 0; frame < 360; frame++) {
    game.step(1 / 120, { use: frame === 0 })
    if (!p.caper || p.caper.age < 0.167 || p.caper.age > 0.744) continue
    posePlayer(p, cat)
    cat.root.updateMatrixWorld(true)
    cat.skeleton.update()
    const f = trajectory(m, Math.max(0, m.falling))
    pos.set(f.x, f.y, f.z)
    rot.setFromAxisAngle(axis.set(-m.dz, 0, m.dx), f.angle)
    const index = m.side === 1 ? 0 : 1
    const leg = cat.legs[index]
    const q = leg.solution
    let toes = 10,
      chin = 10,
      tip
    for (const j of paw[index]) {
      cat.skin.getVertexPosition(j, vertex)
      vertex.applyMatrix4(cat.root.matrixWorld)
      const gap = distance(vertex)
      if (gap < toes) {
        tip = vertex.toArray()
        toes = gap
      }
    }
    const head = cat.face.node.children[0]
    for (let j = 0; j < head.geometry.attributes.position.count; j += 43) {
      vertex.fromBufferAttribute(head.geometry.attributes.position, j).applyMatrix4(head.matrixWorld)
      chin = Math.min(chin, distance(vertex))
    }
    readings.push({
      age: p.caper.age,
      fall: m.falling,
      toes,
      chin,
      wrist: (q.flexion * 180) / Math.PI,
      elbow: (q.elbow * 180) / Math.PI,
      tip,
    })
  }
  const closest = readings.slice().sort((a, b) => a.toes - b.toes)[0]
  if (trace)
    for (const r of readings)
      if (r.age > 0.407 && r.age < 0.59)
        console.log(...[r.age, r.fall, r.toes, r.tip[1], r.wrist, r.elbow].map((v) => v.toFixed(5)))
  return { kind: m.kind, closest, chin: Math.min(...readings.map((v) => v.chin)), p, m, game }
}
if (import.meta.main)
  for (let j = 0; j <= 2; j++) {
    const { kind, closest, chin } = inspectChina(j, 0, !!process.env.TRACE)
    console.log(kind, JSON.stringify({ closest, chin }).replace(/(\.\d{5})\d+/g, '$1'))
  }
