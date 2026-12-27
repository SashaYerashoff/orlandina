import { Tumble, initPhysics } from '../src/smash/dynamics.js'
import { fallPlan } from '../src/smash/plan.js'
import { Vector3, Quaternion } from 'three'
import { pathToFileURL } from 'node:url'

export function follow(key = 'all', seed = 7) {
  const plan = fallPlan(key, seed)
  const sim = new Tumble(plan)
  const times = {}
  try {
    while (!sim.done) {
      sim.advance()
      if (sim.split < 0) continue
      const t = sim.frame - sim.split
      const { buf } = sim.snapshot()
      for (const [name, b] of Object.entries(sim.modules)) {
        const { anchor, members } = b
        const v = new Vector3(),
          centre = new Vector3(),
          rotation = new Quaternion()
        for (const j of members) centre.add(v.fromArray(buf, 7 * j))
        centre.multiplyScalar(1 / members.length)
        rotation.fromArray(buf, anchor * 7 + 3)
        const a = (times[name] ??= [])
        a.push({ centre, rotation, t: t / 60 })
      }
      if (t > 86) break
    }
    return { times, ledger: sim.modules }
  } finally {
    sim.free()
  }
}
if (import.meta.main) {
  await initPhysics()
  const k = process.argv[2] ?? 'all'
  const { times, ledger } = follow(k === 'all' ? k : +k, Number(process.argv[3] ?? 7))
  for (const [name, b] of Object.entries(ledger)) {
    console.log(name, b.members.length, b.launch.toFixed(2), '-', b.breakup.toFixed(2), b.hard)
    console.log(
      times[name]
        .filter((f, i) => i % 12 === 0 && f.t < b.breakup)
        .map((f) =>
          f.centre
            .toArray()
            .map((n) => n.toFixed(1))
            .join(),
        )
        .join(' / '),
    )
  }
}
