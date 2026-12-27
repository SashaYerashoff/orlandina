import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { CatRig } from '../src/cat/rig.js'
import { makeSkinGeometry } from '../src/cat/skin.js'
import { temptation, TABLE_ANGLE, RIM } from '../src/cat/temptation.js'
const bytes = readFileSync('public/art/orlandina.skin')
const cat = new CatRig(
  makeSkinGeometry(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)),
)
const geo = cat.skin.geometry
const point = new Vector3()
const paws = cat.legs.map((l) => {
  let out = []
  for (let i = 0; i < geo.attributes.position.count; i++) {
    point.fromBufferAttribute(geo.attributes.position, i)
    if (point.y > 0.143 || Math.sign(point.x) !== l.s || point.z < 0 !== l.limb.front) continue
    out.push(i)
  }
  return out
})
cat.root.rotation.y = TABLE_ANGLE
const rad = 180 / Math.PI
const fmt = (x) => x.toFixed(5)
export function readings(t) {
  const { pose, toy, u, touch } = temptation(t)
  cat.pose(pose)
  cat.root.updateMatrixWorld(true)
  cat.skeleton.update()
  let minClearance = 100
  let d = 100
  const c = Math.cos(toy.yaw),
    s = Math.sin(toy.yaw)
  const ys = paws.map((indices, leg) => {
    let min = 100
    for (const i of indices) {
      cat.skin.getVertexPosition(i, point)
      min = Math.min(min, point.y)
      if (toy.size < 0.01 || toy.tilt < -0.023) continue
      point.applyQuaternion(cat.root.quaternion)
      const x = point.x - toy.x,
        z = point.z - toy.z
      const localX = (c * x - s * z) / toy.size,
        localZ = (s * x + c * z) / toy.size
      const height = (point.y - toy.y) / toy.size
      if (Math.abs(localX) > 1.5 || Math.abs(localZ) > 1) continue
      const stud = Math.hypot(localX - Math.round(localX), Math.abs(localZ) - 0.5)
      const gap = (height - (stud < 0.29 ? 0.818 : 0.58)) * toy.size
      minClearance = Math.min(minClearance, gap)
      if (leg === 1 && stud < 0.295) d = Math.min(d, Math.abs(point.y - RIM))
    }
    return min
  })
  const l = cat.legs[1]
  return { u, touch, ys, gap: minClearance, d, elbow: l.solution.elbow * rad, flex: l.solution.flexion * rad }
}
if (import.meta.main) {
  const set = Array.from({ length: 612 }, (_, j) => readings(j / 60 - 2.486))
  for (const [j, row] of set.entries()) {
    if (j % 15 === 0 && j < 450)
      console.log(
        row.u.toFixed(2),
        row.touch ? '*' : ' ',
        ...row.ys.map(fmt),
        'bend',
        row.elbow.toFixed(1),
        row.flex.toFixed(1),
        'on',
        row.gap.toFixed(4),
        row.d.toFixed(4),
      )
  }
  for (const [name, fn] of Object.entries({
    gap: (r) => r.gap,
    sole: (r) => Math.min(r.ys[0], r.ys[2], r.ys[3]),
    air: (r) => -Math.max(r.ys[0], r.ys[2], r.ys[3]),
    hover: (r) => (r.touch ? -r.d : 0),
  })) {
    console.log(
      name,
      set.reduce((a, b) => (fn(a) < fn(b) ? a : b)),
    )
  }
}
