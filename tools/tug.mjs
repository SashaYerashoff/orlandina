import { readFileSync } from 'node:fs'
import { Group, Vector3 } from 'three'
import { CatRig } from '../src/cat/rig.js'
import { makeSkinGeometry } from '../src/cat/skin.js'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { pharaoh } from '../src/creatures/pharaoh.js'
import { kingScale } from '../src/play/spool.js'
import { loop } from '../src/creatures/linen.js'
import { spawn, posePlayer, planar } from '../src/play/avatar.js'
import { Pilot } from './traverse.mjs'

const shape = makeSkinGeometry(readFileSync('public/art/orlandina.skin').buffer)
const { min, max, abs, round, PI } = Math
export function testTug(trace = false, offset = 0) {
  const scene = new Group(),
    cat = new CatRig(shape)
  scene.add(cat.root)
  cat.root.scale.setScalar(0.605)
  const king = pharaoh(scene),
    tail = king.tail
  king.root.scale.setScalar(kingScale)
  const events = []
  const run = new Journey(1, new Collection({ setItem() {} }), (tag) => events.push(tag), true)
  const { boss: b, p } = run
  const { arena } = b
  spawn(p, arena)
  p.z += 3.93
  p.x = offset
  const pilot = new Pilot(run)
  const stats = {
    events,
    life: 0,
    layers: 0,
    carpus: 0,
    frames: 0,
    cloth: 0,
    sample: 0,
    min: 10,
    angle: 0,
    peak: 0,
    time: 0,
  }
  let phase,
    held,
    last = 0
  const v = new Vector3()
  for (let n = 0; n < 4100 && !b.dead; n++) {
    run.step(1 / 120, pilot.fight())
    if (trace && (phase !== b.phase || held !== b.rope?.held || (b.rope && n % 20 === 0))) {
      console.log(
        n,
        b.phase,
        b.rope?.held ? '*' : ' ',
        b.hp,
        ...[p.x, p.z - arena.z, p.y - b.base, b.x, b.z - arena.z, p.yaw, b.rope?.turn ?? 0].map((x) =>
          x.toFixed(2),
        ),
      )
    }
    phase = b.phase
    held = b.rope?.held
    if (!b.rope) {
      last = 0
      continue
    }
    const r = b.rope
    king.root.position.set(b.x, b.y, b.z)
    king.root.rotation.set(0, b.yaw, b.roll, 'YXZ')
    king.pose(run.time, b)
    posePlayer(p, cat)
    king.effects(b, run.time, p, cat)
    if (r.turn < last - 1e-8) throw Error('spool reversed')
    last = r.turn
    const pos = tail.cloth.geometry.attributes.position
    if (tail.cloth.visible) {
      for (let j = 5; j < pos.count; j += 11) {
        v.fromBufferAttribute(pos, j)
        stats.min = min(stats.min, v.y - b.base)
        stats.peak = max(stats.peak, v.y - b.base)
      }
      stats.cloth = max(
        stats.cloth,
        v.fromBufferAttribute(pos, 5).add(tail.cloth.position).distanceTo(tail.start),
      )
      stats.sample++
    }
    if (!r.held || r.age < 0.12) continue
    for (const l of cat.legs.slice(0, 2))
      stats.carpus = max(stats.carpus, abs((l.solution.flexion * 180) / PI))
    const end = v.fromBufferAttribute(pos, pos.count - 6).add(tail.cloth.position)
    stats.frames++
    stats.angle = max(stats.angle, end.distanceTo(tail.mouth))
  }
  stats.life = run.profile.data.lives
  stats.layers = 3 - b.hp
  stats.time = run.time
  return stats
}
if (import.meta.main) console.log(testTug(true))
