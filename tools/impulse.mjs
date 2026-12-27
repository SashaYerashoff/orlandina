import { Tumble, initPhysics } from '../src/smash/dynamics.js'
import { FENCE, fallPlan, HZ } from '../src/smash/plan.js'
import { reach } from '../src/smash/fracture.js'
import { Quaternion, Vector3 } from 'three'

const { abs, max, min } = Math
export function measure(id, seed = 7) {
  const plan = fallPlan(id, seed)
  const sim = new Tumble(plan)
  const t0 = performance.now()
  let minHeight = 100,
    maxHeight = 0,
    under = 0,
    escaped = 0,
    awake = 0,
    peak = 0,
    hop = 0,
    missing = 0
  let start,
    half,
    crest,
    last,
    trace = [],
    prePeak,
    late = 0
  const v = new Vector3(),
    q = new Quaternion()
  try {
    while (!sim.done) {
      sim.advance()
      const current = sim.snapshot()
      if (sim.split < 0) continue
      const { buf, released } = current
      const n = sim.frame - sim.split
      if (!n) start = released
      if (!half && released > plan.parts.length * 0.5) half = n
      for (const [j, p] of plan.parts.entries()) {
        const at = 7 * j
        v.fromArray(buf, at)
        q.fromArray(buf, at + 3)
        if (!Number.isFinite(v.x + v.y + v.z + q.lengthSq())) missing++
        if (v.x < FENCE.minX || v.x > FENCE.maxX || v.z < FENCE.minZ || v.z > FENCE.maxZ) escaped++
        if (v.y > maxHeight) {
          maxHeight = v.y
          crest = [j, n]
        }
        const h = v.y - reach(p, q)
        minHeight = min(minHeight, h)
        if (h < -0.004) under++
        if (!last) continue
        const distance = Math.hypot(
          buf[at] - last[at],
          buf[at + 1] - last[at + 1],
          buf[at + 2] - last[at + 2],
        )
        const jump = HZ * (buf[at + 1] - last[at + 1])
        if (distance * HZ > peak) {
          peak = distance * HZ
          prePeak = [j, n]
        }
        if (jump > hop) {
          hop = jump
          trace = [j, n, sim.dust[j].release]
        }
        if (n > 214) late = max(late, distance)
      }
      last = buf
    }
    awake = plan.parts.length - sim.stats.asleep
    return {
      id,
      seed,
      start,
      half,
      last: sim.stats.lastBreak,
      shocks: sim.stats.shocks,
      awake,
      missing,
      escaped,
      minHeight,
      maxHeight,
      crest,
      under,
      hop,
      trace,
      peak,
      prePeak,
      late,
      ms: performance.now() - t0,
    }
  } finally {
    sim.free()
  }
}
if (import.meta.main) {
  await initPhysics()
  const args = process.argv.slice(2)
  for (const seed of args.length ? args.map(Number) : [7, 257, 4131]) {
    for (const id of process.env.FULL ? ['all'] : [0, 1, 2, 3, 'all']) {
      console.log(JSON.stringify(measure(id, seed), (_, x) => (typeof x === 'number' ? +x.toFixed(5) : x)))
    }
  }
}
