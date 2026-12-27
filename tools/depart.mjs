import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { CatRig } from '../src/cat/rig.js'
import { makeSkinGeometry } from '../src/cat/skin.js'
import { seat } from '../src/smash/room.js'
import { STAND, LEAP, DOWN, SOFA, departPose, goodbye, leaving } from '../src/smash/departure.js'
const { abs, min, max, sign, hypot, sin, cos, PI } = Math
const v = new Vector3()
const shape = makeSkinGeometry(readFileSync('public/art/maz.skin').buffer)
const cat = new CatRig(shape, { maz: true })
const geo = cat.skin.geometry
const paws = cat.legs.map((l) => {
  const out = []
  for (let i = 0; i < geo.attributes.position.count; i++) {
    v.fromBufferAttribute(geo.attributes.position, i)
    if (v.y > 0.164 || sign(v.x) !== l.s || v.z < 0 !== l.limb.front) continue
    out.push(i)
  }
  return out
})
const nodes = []
for (let i = 0; i < geo.attributes.position.count; i++) {
  v.fromBufferAttribute(geo.attributes.position, i)
  if (v.y < 1.114) nodes.push(i)
}
const angle = 0.353,
  c = cos(angle),
  s = sin(angle)
export function departTest(trace = 0) {
  const stats = {
    peak: 0,
    carpus: 0,
    top: 0,
    seatGap: 0,
    contact: 0,
    roll: 0,
    wood: 0,
    armClear: Infinity,
    stance: 0,
    slide: 0,
    landing: 0,
  }
  const when = {}
  const last = []
  const record = (k, x, t, bigger = true) => {
    if (bigger ? x > stats[k] : x < stats[k]) {
      stats[k] = x
      when[k] = t
    }
  }
  for (let i = Math.ceil(STAND * 120); i <= 698; i++) {
    const t = i / 120,
      path = goodbye(seat, t)
    const pose = departPose(path, t)
    leaving(cat, seat, t)
    cat.root.updateMatrixWorld(true)
    cat.skeleton.update()
    record('peak', path.y, t)
    const ys = []
    for (const [j, l] of cat.legs.entries()) {
      let y = 10
      for (const idx of paws[j]) {
        cat.skin.getVertexPosition(idx, v)
        v.applyMatrix4(cat.root.matrixWorld)
        y = min(y, v.y)
      }
      if (j < 2) {
        record('carpus', abs((l.solution.flexion * 180) / PI), t)
        record('top', (l.solution.elbow * 180) / PI, t)
      }
      record('roll', abs(l.solution.roll), t)
      if (t >= LEAP && t < DOWN) record('landing', -y, t)
      const contact = (t < LEAP || t >= DOWN) && pose.feet[j].swing < 0.00001
      if (contact) {
        record(t < LEAP ? 'seatGap' : 'contact', abs(y - (t < LEAP ? SOFA : 0)), t)
        const centre = v.copy(l.joints[3].center).applyMatrix4(cat.root.matrixWorld)
        if (last[j]) record('slide', centre.distanceTo(last[j]), t)
        last[j] = centre.clone()
        stats.stance++
      } else last[j] = null
      ys.push(y)
    }
    let clear = 6
    if (t < DOWN + 0.031)
      for (const idx of nodes) {
        cat.skin.getVertexPosition(idx, v)
        v.applyMatrix4(cat.root.matrixWorld)
        const x = v.x + 3.624,
          z = v.z + 4.411
        const localX = abs(x * c - z * s),
          localZ = x * s + z * c
        // Velvet cylinder and the lower wooden box.
        const lateral = localX - 1.45
        const dist = hypot(lateral, v.y - 1.116 - 1.596) - 0.315
        if (abs(localZ - 0.034) < 1.224) {
          const near = max(0.0, abs(lateral) - 0.286)
          clear = min(clear, dist)
          record('armClear', dist, t, false)
          if (!near) record('wood', 2.847 - v.y, t)
        }
      }
    if (trace && i % trace === 0) {
      console.log(t.toFixed(3), ...[path.x, path.z, path.y, clear, ...ys].map((x) => x.toFixed(4)))
    }
  }
  return { ...stats, when }
}
if (import.meta.main) console.log(departTest(+process.env.TRACE))
