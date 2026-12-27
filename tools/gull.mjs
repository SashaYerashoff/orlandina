import { Group, Vector3, Box3 } from 'three'
import { larus } from '../src/creatures/larus.js'
import { span, alignGull, beakPitch, protrusion, stoop, landTime } from '../src/play/swoop.js'
import { Pilot } from './traverse.mjs'
import { Collection } from '../src/core/collection.js'
import { Journey } from '../src/play/journey.js'
import { spawn } from '../src/play/avatar.js'
const { min, max, sin, cos, abs, PI } = Math
const v = new Vector3()
function lowest(mesh, trace = false) {
  const p = mesh.geometry.attributes.position
  let y = 10,
    at
  for (let j = 0; j < p.count; j++) {
    v.fromBufferAttribute(p, j).applyMatrix4(mesh.matrixWorld)
    if (v.y < y) {
      y = v.y
      if (trace) at = v.toArray()
    }
  }
  return trace ? at : y
}
export function landTest(trace = false) {
  const scene = new Group(),
    gull = larus(scene),
    boss = gull.root
  const run = new Journey(0, new Collection({ setItem() {} }))
  const { boss: b, p } = run
  const { arena } = b
  spawn(p, arena)
  p.z += 3.83
  const pilot = new Pilot(run)
  const stats = { wing: 10, low: 10, gap: 0, depth: 0, centre: 0, frames: 0, bricks: 0, dives: 0, life: 0 }
  let phase
  const parts = gull.wings.flatMap((w) => w.parts)
  for (let n = 0; n < 3030 && !b.dead; n++) {
    run.step(1 / 120, pilot.fight())
    if (trace && phase !== b.phase)
      console.log(
        n,
        b.phase,
        b.hp,
        ...[b.x, b.y - b.base, b.z - arena.z, b.yaw, p.x, p.z - arena.z].map((x) => x.toFixed(2)),
      )
    if (phase !== b.phase && b.phase === 'charge') stats.dives++
    phase = b.phase
    boss.position.set(b.x, b.y, b.z)
    boss.rotation.set(0, b.yaw, b.roll, 'YXZ')
    boss.scale.setScalar(span * (1 + b.flash * 0.25))
    gull.pose(run.time, b)
    scene.updateMatrixWorld(true)
    if (b.y > b.base + 2.03) continue
    for (const obj of parts) stats.wing = min(stats.wing, lowest(obj) - b.base)
    const [x, y, z] = lowest(gull.prize, true)
    stats.low = min(stats.low, y - b.base)
    stats.frames++
    if (b.phase === 'dizzy') {
      if (!stats.bricks && trace) console.log('First contact', x, y - b.base, z - b.impact.z)
      stats.bricks++
      stats.depth = max(stats.depth, b.base - y)
      stats.gap = max(stats.gap, y - b.base)
      stats.centre = max(stats.centre, abs(sin(b.yaw) * (x - b.impact.x) + cos(b.yaw) * (z - b.impact.z)))
    }
  }
  stats.life = run.profile.data.lives
  stats.hp = b.hp
  return stats
}
if (import.meta.main) console.log(landTest(true))
