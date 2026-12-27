import { CatRig } from '../src/cat/rig.js'
import { makeSkinGeometry } from '../src/cat/skin.js'
import * as acts from '../src/cat/acting.js'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { pathToFileURL } from 'node:url'
const buf = readFileSync(new URL('../public/art/orlandina.skin', import.meta.url))
const geo = makeSkinGeometry(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))
export const cat = new CatRig(geo)
const pos = new Vector3()
const tongue = cat.face.node.children.find(
  (m) => m.geometry?.attributes.position.count === 29 * 25 && m.morphTargetInfluences,
)
const pawSets = cat.legs.map((l) => {
  const out = []
  for (let i = 0; i < geo.attributes.position.count; i++) {
    pos.fromBufferAttribute(geo.attributes.position, i)
    if (pos.y < 0.164 && Math.sign(pos.x) === l.s && pos.z < 0 === l.limb.front) out.push(i)
  }
  return out
})
function measures(obj) {
  const low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < obj.geometry.attributes.position.count; i++) {
    obj.getVertexPosition(i, pos).applyMatrix4(obj.matrixWorld)
    for (let j = 0; j < 3; j++) {
      low[j] = Math.min(low[j], pos.getComponent(j))
      high[j] = Math.max(high[j], pos.getComponent(j))
    }
  }
  return [low, high]
}
export function readAct(state, brief = false) {
  cat.pose(state)
  cat.root.updateMatrixWorld(true)
  cat.skeleton.update()
  const paws = pawSets.map((subset) => {
    let min = Infinity
    for (const i of subset) min = Math.min(min, cat.skin.getVertexPosition(i, pos).y)
    return min
  })
  const tip = tongue.getVertexPosition(24 * 29, new Vector3()).applyMatrix4(tongue.matrixWorld)
  let contact = Infinity,
    top = -Infinity
  for (const i of pawSets[0]) {
    cat.skin.getVertexPosition(i, pos)
    contact = Math.min(contact, pos.distanceTo(tip))
    if (Math.hypot(pos.x - tip.x, pos.z - tip.z) < 0.022) top = Math.max(top, pos.y)
  }
  const mid = cat.legs[0].joints.at(-1).center
  const delta = tip.clone().sub(mid)
  const footPoints = cat.legs.map((l) => l.joints.at(-1).center.toArray())
  const result = {
    paws,
    footPoints,
    contact,
    clearance: tip.y - top,
    tip: tip.toArray(),
    delta: delta.toArray(),
    lengths: cat.legs.map((l) => l.limb.length),
  }
  if (!brief) {
    result.body = measures(cat.skin)
    result.head = measures(cat.face.node.children[0])
    result.tail = measures(cat.tailSkin)
    result.joints = cat.legs.map((l) => [
      l.joints[0].center.y,
      l.joints[1].center.y,
      l.joints[2].center.y,
      (l.solution.elbow * 180) / Math.PI,
      (l.solution.flexion * 180) / Math.PI,
    ])
  }
  return result
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [, , key = 'washing', weight = '1', rub = '1', time = '1.04'] = process.argv
  const k = +weight,
    r = +rub,
    t = +time
  const result = readAct({ t, ...acts[key](k, t, r) })
  delete result.lengths
  for (const [key, val] of Object.entries(result))
    console.log(
      key,
      JSON.stringify(val, (_, v) => (typeof v === 'number' ? +v.toFixed(4) : v)),
    )
}
