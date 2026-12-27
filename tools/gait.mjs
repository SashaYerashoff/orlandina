import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { CatRig } from '../src/cat/rig.js'
import { makeSkinGeometry } from '../src/cat/skin.js'
const cat = new CatRig(makeSkinGeometry(readFileSync('public/art/orlandina.skin').buffer))
const geo = cat.skin.geometry
const paws = cat.legs.map((l) => {
  let out = [],
    v = new Vector3()
  for (let i = 0; i < geo.attributes.position.count; i++) {
    v.fromBufferAttribute(geo.attributes.position, i)
    if (v.y > 0.05 || Math.sign(v.x) !== l.s || v.z < 0 !== l.limb.front) continue
    out.push(i)
  }
  return out
})
const v = new Vector3()
for (let [name, s] of Object.entries({
  rest: {},
  stride: { speed: 2.1 },
  run: { speed: 5 },
  dash: { speed: 9 },
  crouch: { crouch: 1 },
  bat: { paw: 0.99, swing: 1 },
  high: { vY: 9, air: 1 },
})) {
  const rec = cat.legs.map(() => [10, -10, 180, -180, 0])
  for (let i = 0; i < 36; i++) {
    const phase = i / 36
    cat.pose({ ...s, phase, t: phase * 2 })
    cat.root.updateMatrixWorld(true)
    cat.skeleton.update()
    for (const [j, l] of cat.legs.entries()) {
      const r = rec[j]
      if (l.step.swing > 0.002) continue
      let min = 10
      for (const idx of paws[j]) {
        cat.skin.getVertexPosition(idx, v)
        min = Math.min(min, v.y)
      }
      r[0] = Math.min(r[0], min)
      r[1] = Math.max(r[1], min)
      r[2] = Math.min(r[2], (l.solution.flexion * 180) / Math.PI)
      r[3] = Math.max(r[3], (l.solution.flexion * 180) / Math.PI)
      r[4] += 1
    }
  }
  console.log(
    name,
    rec.map((a) => a.map((v) => +v.toFixed(5))),
  )
}
