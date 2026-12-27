import { Collection } from '../src/core/collection.js'
import { Library } from '../src/play/library.js'
import { localDay } from '../src/core/dreams.js'
import { steer } from './traverse.mjs'

export function dreamPilot(run, collect = 15) {
  const path = run.level.route.slice()
  for (const c of run.level.chapters) if (collect & (1 << c.ch)) path.splice(c.base + 4, 3, ...c.side)
  let jump = null,
    second = false,
    arrival = 0,
    prev
  return () => {
    const { p, time } = run
    const f = p.lastGround,
      k = path.indexOf(f)
    if (k < 0) throw Error('unplanned floor ' + f.index)
    const b = path[k + 1]
    if (!b) return {}
    if (prev !== f) {
      prev = f
      arrival = time
      jump = null
      second = false
    }
    const age = time - arrival
    const i = steer(p, b.x, b.z)
    if (p.floor) {
      if (age < 0.32 && k) return steer(p, f.x, f.z)
      const edge = Math.min(f.w / 2 - Math.abs(p.x - f.x), f.d / 2 - Math.abs(p.z - f.z))
      if (edge < 0.635 && age > 0.147) {
        jump = time
        i.jump = true
      }
    } else if (jump !== null && !second && time - jump > 0.329) {
      second = true
      i.jump = true
    }
    return i
  }
}

export function readNight(day, mask = 15, profile = new Collection(null)) {
  const s = new Library(profile, () => {}, day)
  const input = dreamPilot(s, mask)
  const misses = []
  for (let i = 0; i < 13700 && !s.done && misses.length < 4; i++) {
    const f = s.p.lastFloor
    s.step(1 / 120, input())
    if (s.falls > misses.length) misses.push(f)
  }
  return { s, misses }
}
if (import.meta.main) {
  let total = 0,
    fail = 0
  for (let d = 0; d < Number(process.argv[2] || 8); d++)
    for (const mask of [0, 15]) {
      const { s, misses } = readNight(localDay() - d, mask)
      const success = s.done && !s.falls && s.mask === mask
      total++
      if (!success) fail++
      if (!success || d < 8)
        console.log(
          s.day,
          s.level.word,
          mask,
          s.time.toFixed(2),
          success ? 'OK' : ['FAIL', s.p.lastFloor, misses],
        )
    }
  console.log(total - fail, '/', total)
  process.exitCode = Number(!!fail)
}
