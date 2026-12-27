import { cat } from './rest.mjs'
import { Loft } from '../src/play/loft.js'
import { Collection } from '../src/core/collection.js'
import { posePlayer } from '../src/play/avatar.js'
import { redButton, pressDepth } from '../src/play/cabinet.js'
import { Vector3 } from 'three'

const toe = new Vector3()
const ids = []
const geo = cat.skin.geometry.attributes.position
for (let j = 0; j < geo.count; j++) {
  toe.fromBufferAttribute(geo, j)
  if (toe.x > 0 && toe.z < -0.31 && toe.y < 0.199) ids.push(j)
}

export function approachShelf(x = 7.701, z = 4.31, yaw = 0) {
  const profile = new Collection(null)
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) profile.chair(i, j)
  const s = new Loft(profile)
  Object.assign(s.p, { x, z, yaw })
  cat.root.scale.setScalar(s.level.catScale)
  return s
}
export function reach(s) {
  const { p } = s
  posePlayer(p, cat)
  cat.root.updateMatrixWorld(true)
  cat.skeleton.update()
  const b = redButton
  const age = p.caper?.age ?? -1
  const fore = cat.legs[0]
  let gap = 5
  let point
  for (const j of ids) {
    cat.skin.getVertexPosition(j, toe).applyMatrix4(cat.skin.matrixWorld)
    const d = Math.hypot(toe.z - b.z, toe.y - b.y)
    const x = b.x + pressDepth(s.chairsDown) - toe.x
    const dist = Math.max(x, d - b.r)
    if (dist < gap) {
      gap = dist
      point = [x, toe.y - b.y, toe.z - b.z]
    }
  }
  return [age, s.chairsDown, gap, (fore.solution.flexion * 180) / Math.PI, ...point]
}
if (import.meta.main) {
  const s = approachShelf()
  for (let n = 0; n < 234; n++) {
    s.step(1 / 120, { use: n === 0 })
    const t = s.p.caper?.age ?? 0
    if (t > 0.439 && t < 0.687) console.log(n, ...reach(s).map((x) => x.toFixed(5)))
  }
}
