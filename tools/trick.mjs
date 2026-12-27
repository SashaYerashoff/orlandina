import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { spawn, planar } from '../src/play/avatar.js'
import { approachCanopy } from '../src/play/parasol.js'
import { pathToFileURL } from 'node:url'

export function watch(id = 11, x = 0, z = 2.24, delay = 0) {
  const events = []
  const run = new Journey(2, new Collection(null), (key) => events.push(key))
  const e = run.level.foes.find((v) => v.f.index === id)
  run.time = delay
  const p = run.p
  spawn(p, e.f)
  p.invuln = 0
  p.x += x
  p.z += z
  const step = (i = {}) => run.step(1 / 120, i)
  const wait = (fn) => {
    for (let k = 0; k < 361; k++) {
      if (fn()) return
      step()
    }
    throw new Error('condition timed out at ' + id)
  }
  return { run, e, p, events, step, wait }
}
export function bounce(x, z, delay = 0, steps = 0) {
  const { run, e, p, events, step } = watch(11, x, z, delay)
  let low = 1e3
  for (let j = 0; j < 125; j++) {
    step({ jump: j === 0, z: j < steps ? -1 : 0 })
    const d = planar(p, e)
    if (e.spring != null)
      return {
        j,
        d,
        x: p.x,
        z: p.z,
        gap: p.y - approachCanopy(p, e),
        lives: run.profile.data.lives,
        p,
        step,
        run,
        e,
      }
    if (p.vy < 0 && Math.abs(p.y - approachCanopy(p, e)) < 0.192) low = Math.min(low, d)
  }
  return { low, events, lives: run.profile.data.lives }
}
if (pathToFileURL(process.argv[1]).href === import.meta.url) {
  for (const z of [-0.6, -0.3, 0, 0.3, 1.842]) {
    const steps = z > 1 ? 44 : 0
    const a = Array.from({ length: 32 }, (_, i) => bounce(0, z, i * 0.161, steps))
    console.log(
      z,
      'bounces',
      a.filter((v) => v.j).length,
      '/32',
      'health',
      Math.min(...a.map((v) => v.lives)),
      'height errors',
      Math.max(...a.map((v) => Math.abs(v.gap ?? 0))),
      'missed',
      a
        .filter((v) => !v.j)
        .map((v) => v.low.toFixed(2))
        .join(' '),
    )
  }
  for (const id of [8, 20, 4, 17]) {
    const { run, e, p, events, step } = watch(id)
    for (let j = 0; j < 266; j++) {
      step()
      if (j % 65 === 0)
        console.log(
          id,
          j,
          'foe',
          planar(e, p).toFixed(2),
          'echo',
          e.trick?.echo.scale.toFixed(2),
          'sparks',
          e.wisps?.extinguished,
          'hearts',
          run.profile.data.lives,
        )
    }
    console.log(id, events.join(' '))
  }
}
