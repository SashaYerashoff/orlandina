import { initPhysics, Tumble } from '../src/smash/dynamics.js'
import { HZ, fallPlan } from '../src/smash/plan.js'
await initPhysics()
for (const key of process.argv.length > 2 ? process.argv.slice(2) : ['0', '1', '2', '3', 'all']) {
  const id = key === 'all' ? key : Number(key)
  const plan = fallPlan(id)
  const start = performance.now()
  const t = new Tumble(plan)
  let brk = 0
  let nf = 0,
    x = 0,
    y = 0,
    z = 0
  try {
    while (!t.done) {
      t.advance()
      const frame = t.snapshot()
      const p = frame.buf
      if (!t.dust) {
        if (t.frame % 12 === 1)
          console.log('at', t.frame, ...[p[0], p[1], p[6], t.groundDistance()].map((v) => v.toFixed(2)))
        continue
      }
      if (t.frame === t.split) {
        console.log('impact', t.split, t.contact)
        brk = performance.now()
      }
      const age = t.frame - t.split
      if (age % 30 > 0 && !t.done) continue
      const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
      let up = 0
      for (let i = 0; i < p.length; i += 7) {
        if (p[i + 1] > 0.45) up++
        for (let j = 0; j < 3; j++) {
          bounds[j] = Math.min(bounds[j], p[i + j])
          bounds[3 + j] = Math.max(bounds[3 + j], p[i + j])
        }
      }
      console.log(
        (age / HZ).toFixed(2),
        ...bounds.map((v) => +v.toFixed(2)),
        'up',
        up,
        'asleep',
        t.stats.asleep,
        'cost',
        Math.round(performance.now() - start),
      )
    }
    console.log(key, t.stats, Math.round(brk - start), Math.round(performance.now() - start), 'ms')
  } finally {
    t.free()
  }
}
