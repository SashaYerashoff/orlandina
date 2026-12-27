import { cat } from './rest.mjs'
import { posePlayer } from '../src/play/avatar.js'
import { bounce, watch } from './trick.mjs'
import { cloth } from '../src/play/parasol.js'
import { Vector3 } from 'three'
import { pathToFileURL } from 'node:url'

const { min, max, abs } = Math
const v = new Vector3()
const paw = []
for (let j = 0; j < cat.skin.geometry.attributes.position.count; j++) {
  v.fromBufferAttribute(cat.skin.geometry.attributes.position, j)
  if (v.y < 0.193) paw.push(j)
}
cat.root.scale.setScalar(0.605)
export function metrics(e, p) {
  const f = cloth(e)
  posePlayer(p, cat)
  cat.root.updateMatrixWorld(true)
  cat.skeleton.update()
  let gap = Infinity
  for (const j of paw) {
    cat.skin.getVertexPosition(j, v).applyMatrix4(cat.root.matrixWorld)
    gap = min(gap, v.y - f(v.x, v.z))
  }
  const angles = cat.legs.slice(0, 2).map((l) => (l.solution.flexion * 180) / Math.PI)
  return { gap, wrist: max(...angles.map(abs)), angles }
}

export function approach(n = 16, log = false) {
  let count = 0,
    gap = 0,
    under = 0,
    wrist = 0
  for (const z of [-0.61, 0, 1.842]) {
    for (let i = 0; i < n; i++) {
      const { p, e, j, d } = bounce(0.154 * Math.sin(i), z, i * 0.168, z > 1 ? 44 : 0)
      if (!p) continue
      const a = metrics(e, p)
      if (log) console.log(z, i, j, d.toFixed(2), a.gap.toFixed(5), a.wrist.toFixed(2))
      count++
      gap = max(gap, a.gap)
      under = min(under, a.gap)
      wrist = max(wrist, a.wrist)
    }
  }
  return { count, gap, under, wrist }
}
if (pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log(approach(32, process.env.TRACE))
  const { e, p, step } = watch(11, 0, 1.842)
  for (let j = 0; j < 76; j++) {
    step({ jump: j === 0, z: j < 44 ? -1 : 0 })
    if (p.rebound || j === 51) {
      const { gap, wrist, angles } = metrics(e, p)
      console.log(
        j,
        p.y.toFixed(3),
        p.rebound?.load.toFixed(2),
        gap.toFixed(4),
        angles.map((v) => v.toFixed(1)),
      )
    }
  }
}
