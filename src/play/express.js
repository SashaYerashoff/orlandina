import { Collection, BUILT } from '../core/collection.js'
import { CHAIR_COUNT, CLOTHES } from '../core/catalog.js'
import { hz, scoreTicks, tape, tier } from '../core/records.js'
import { setMirrors, restoreScript } from './temple.js'
import { Journey } from './journey.js'

// The trial has its own transient state. A fall, a puzzle, collectibles,
// lives and flags can never overwrite the story's progress.
export function express(id, profile, emit = () => {}, withEcho = true) {
  const local = new Collection({ setItem() {} })
  const d = local.data,
    w = d.worlds[id]
  w.boss = w.finished = true
  w.opened.push('bell')
  w.parts.fill(BUILT)
  w.chairs = Array.from({ length: CHAIR_COUNT }, (_, i) => i)
  d.outfit = profile.data.outfit
  d.clothes = Object.keys(CLOTHES)
  local.recount()
  const run = new Journey(id, local, emit, true)
  run.level.door.f.disabled = true
  if (run.level.ferry) run.level.ferry.f.disabled = true
  for (const m of run.level.markers) {
    if (m.type === 'mirror' || m.type === 'riddle') {
      m.solved = true
      m.f.locked = false
      m.angle = m.code
      if (m.type === 'mirror') setMirrors(m, w)
      else restoreScript(m, w)
    }
    if (m.type === 'exit') m.gone = true
  }
  run.sprint = new Stopwatch(run, profile, withEcho)
  return run
}

class Stopwatch {
  constructor(s, profile, echo) {
    this.owner = profile
    this.best = profile.data.races[s.id]
    this.echo = echo
    this.ticks = 0
    this.bonus = 0
    this.flights = new Set()
    this.splits = []
    this.sample = tape()
    this.sample.add(s.p, 0)
    this.done = false
    this.running = false
    this.note = null
    this.falls = 0
  }
  get score() {
    return Math.max(0, scoreTicks(this))
  }
  start(i) {
    if (this.done) return false
    if (!this.running)
      this.running = Math.hypot(i.x || 0, i.z || 0) > 0.08 || !!(i.jump || i.dash || i.paw || i.spin || i.use)
    return this.running
  }
  reward(lane) {
    if (this.flights.has(lane.n)) return
    const amount = 3 + lane.n
    this.flights.add(lane.n)
    this.bonus += amount
    this.note = { at: this.ticks, amount }
  }
  update(s) {
    this.ticks = Math.round(s.time * hz)
    this.sample.add(s.p, this.ticks)
    this.falls = s.profile.data.stats.falls
    const arena = s.level.last
    while (this.splits.length < 3 && s.p.z <= arena.z * (this.splits.length + 1) * 0.25) {
      const index = this.splits.length
      this.splits.push(this.score)
      this.note = {
        at: this.ticks,
        percent: (index + 1) * 25,
        delta: this.best ? this.score - this.best.splits[index] : null,
      }
    }
    if (s.p.floor !== arena) return
    this.done = true
    const record = { ticks: this.ticks, bonus: this.bonus, splits: this.splits, ...this.sample.finish() }
    this.faster = !this.best || this.score < scoreTicks(this.best)
    if (this.faster) {
      this.owner.data.races[s.id] = record
      if (this.owner.data.races.every(Boolean)) this.owner.award('sprinter')
      if (this.owner.data.races.every((r, i) => r && tier(i, scoreTicks(r)) === 0)) this.owner.award('comet')
      this.owner.touch(true)
    }
    s.emit('finishRace', this)
  }
}
