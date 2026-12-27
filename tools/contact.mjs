import { readFileSync } from 'node:fs'
import { Vector3, Quaternion } from 'three'
import { CatRig } from '../src/cat/rig.js'
import { makeSkinGeometry } from '../src/cat/skin.js'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { spawn, posePlayer } from '../src/play/avatar.js'
import { profile, tipPose } from '../src/play/earthenware.js'

const cat = new CatRig(makeSkinGeometry(readFileSync('public/art/orlandina.skin').buffer))
const g = cat.skin.geometry
const vertex = new Vector3()
const paw = []
for (let j = 0; j < g.attributes.position.count; j++) {
  vertex.fromBufferAttribute(g.attributes.position, j)
  if (vertex.x > 0 && vertex.z < -0.31 && vertex.y < 0.199) paw.push(j)
}
cat.root.scale.setScalar(0.605)
export function inspectVase(index = 0, side = 1, gap = 1.204, trace = false) {
  const game = new Journey(1, new Collection({ setItem() {} }))
  const m = game.level.markers.find((m) => m.type === 'amphora' && m.f.index === index && m.side === side)
  const { p } = game
  spawn(p, m.f)
  p.x = m.x - side * gap
  p.z = m.z
  p.yaw = (-side * Math.PI) / 2
  p.t = 3.141
  game.time = 2.731
  const pos = new Vector3(),
    rot = new Quaternion(),
    axis = new Vector3()
  const readings = []
  function distance(point) {
    point.sub(pos).applyQuaternion(rot).divideScalar(m.size)
    const r = Math.hypot(point.x, point.z)
    let i = 1
    while (i < profile.length - 1 && profile[i][1] < point.y) i++
    const [ra, ha] = profile[i - 1],
      [rb, hb] = profile[i]
    const t = Math.max(0, Math.min(1, (point.y - ha) / (hb - ha)))
    return Math.max(point.y - profile.at(-1)[1], -point.y, r - (ra + (rb - ra) * t)) * m.size
  }
  for (let frame = 0; frame < 43; frame++) {
    game.step(1 / 120, frame === 1 ? { paw: true } : {})
    posePlayer(p, cat)
    cat.root.updateMatrixWorld(true)
    cat.skeleton.update()
    pos.set(m.x, m.y + 0.002, m.z)
    const fall = m.toss
    const age = fall ? game.time - fall.at : null
    if (fall) {
      const result = tipPose(m, age)
      pos.add(new Vector3(result.x, result.y, result.z))
      rot.setFromAxisAngle(axis.set(-fall.dz, 0, fall.dx), result.angle)
    }
    const leg = cat.legs[0]
    const q = leg.solution
    let toes = 10,
      chin = 10
    for (const j of paw) {
      cat.skin.getVertexPosition(j, vertex)
      vertex.applyMatrix4(cat.root.matrixWorld)
      toes = Math.min(toes, distance(vertex))
    }
    cat.face.node.traverse((obj) => {
      if (!obj.geometry || obj.isLine) return
      const a = obj.geometry.attributes.position
      for (let j = 0; j < a.count; j += 2) {
        vertex.fromBufferAttribute(a, j).applyMatrix4(obj.matrixWorld)
        chin = Math.min(chin, distance(vertex))
      }
    })
    readings.push({
      age,
      frame,
      toes,
      chin,
      wrist: (q.flexion * 180) / Math.PI,
      elbow: (q.elbow * 180) / Math.PI,
    })
    if (trace && frame % 2 === 0)
      console.log(
        frame,
        age === null ? '-' : age.toFixed(3),
        toes.toFixed(4),
        chin.toFixed(4),
        readings.at(-1).wrist.toFixed(1),
        readings.at(-1).elbow.toFixed(1),
      )
  }
  return readings
}
if (import.meta.main) {
  console.log('frame, age, toe gap, head gap, wrist°, elbow°')
  const r = inspectVase(
    Number(process.argv[2] ?? 0),
    Number(process.argv[3] ?? 1),
    Number(process.argv[4] ?? 1.204),
    true,
  )
  console.log(
    'touch',
    r.find((e) => e.age === 0),
  )
}
