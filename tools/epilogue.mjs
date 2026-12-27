import { footfalls } from '../src/smash/footfalls.js'
import { initPhysics, Tumble } from '../src/smash/dynamics.js'
import { fallPlan } from '../src/smash/plan.js'
import { seat } from '../src/smash/room.js'
import { padsAt } from '../src/smash/departure.js'
import { Vector3, Quaternion } from 'three'
import { reach } from '../src/smash/fracture.js'
export function compute(sim, frame) {
  const before = performance.now()
  const g = footfalls(sim, frame, seat)
  let r
  do {
    r = g.next()
  } while (!r.done)
  return [r.value, { dt: Math.round(performance.now() - before) }]
}
export function check(plan, steps) {
  const { begin, count, tracks, taps, peak } = steps
  let minY = Infinity,
    top = 0,
    shift = 0,
    closest = Infinity,
    speed = 0,
    first = Infinity,
    maxZ = -20
  for (const { start, j, buf } of tracks) {
    const { w, h, d } = plan.parts[j]
    const q = new Quaternion(),
      p = new Vector3(),
      from = p.fromArray(buf).clone(),
      last = from.clone()
    let lo = Infinity
    first = Math.min(first, start)
    for (let k = start + 1; k <= count; k++) {
      const i = (k - start) * 7
      const t = begin + k / 60
      q.fromArray(buf, i + 3)
      p.fromArray(buf, i)
      maxZ = Math.max(maxZ, p.z)
      speed = Math.max(speed, p.distanceTo(last) * 60)
      last.copy(p)
      minY = Math.min(minY, p.y - reach(plan.parts[j], q))
      top = Math.max(top, p.y)
      shift = Math.max(shift, p.distanceTo(from))
      q.invert()
      for (const v of padsAt(seat, t)) {
        const a = new Vector3().copy(v).sub(p).applyQuaternion(q)
        const diff = Math.hypot(
          ...[w, h, d].map((s, ix) => Math.max(0, Math.abs(a.getComponent(ix)) - 0.5 * s)),
        )
        lo = Math.min(lo, diff)
      }
    }
    closest = Math.min(lo, closest)
    if (process.env.TRACE && lo < 0.24)
      console.log(
        j,
        [w, h, d].map((x) => x.toFixed(3)),
        from.toArray().map((x) => x.toFixed(2)),
        p.toArray().map((x) => x.toFixed(2)),
        lo.toFixed(3),
      )
  }
  return { n: tracks.length, taps: taps.length, peak, minY, top, shift, speed, first, closest, maxZ }
}
if (import.meta.main) {
  await initPhysics()
  for (const seed of process.argv.slice(2)) {
    const plan = fallPlan('all', Number(seed)),
      sim = new Tumble(plan)
    try {
      while (!sim.done) sim.advance()
      const frame = sim.snapshot()
      const [steps, { dt }] = compute(sim, frame)
      console.log(seed, dt, check(plan, steps))
    } finally {
      sim.free()
    }
  }
}
