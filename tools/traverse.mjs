import { order, glyphX, liveMirror } from '../src/play/temple.js'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { planar } from '../src/play/avatar.js'
const clamp = (v, b = 1) => Math.max(-b, Math.min(v, b))
export function steer(p, x, z) {
  const dx = x - p.x,
    dz = z - p.z
  return { x: clamp(dx * 2.7 - p.vx * 0.085), z: clamp(dz * 3 - p.vz * 0.066) }
}
export function destination(g) {
  return g.type === 'riddle' ? { x: g.x + glyphX(order[g.progress]), z: g.z } : liveMirror(g)
}
export class Pilot {
  constructor(run, trace = false) {
    this.run = run
    this.trace = trace
    this.current = 0
    this.jumpTo = 0
    this.prev = 0
    this.start = 0
    this.nextUse = 0
  }
  getInput() {
    const { run } = this
    const { p, level, boss: b, time } = run
    if (p.lastGround.index !== this.current) {
      const n = p.lastGround.index
      this.current = n
      this.jumpTo = 0
      this.start = time
      if (this.trace)
        console.log('arrived', time.toFixed(2), n, p.lastGround.kind, p.x.toFixed(1), p.z.toFixed(1))
    }
    if (b.fighting || (b.dead && p.lastGround === level.last)) return this.fight()
    const f = level.route[this.current],
      next = level.route[this.current + 1]
    if (!next) return {}
    if (f.locked) {
      const gate = destination(f.gate)
      const i = steer(p, gate.x, gate.z)
      if (planar(gate, p) < 2 && time > this.nextUse && p.floor) {
        this.nextUse = time + 0.21
        i.use = true
      }
      return i
    }
    const i = steer(p, next.x, next.z)
    if (this.jumpTo || !p.floor) {
      if (
        p.remaining === 1 &&
        p.vy < 0.35 &&
        p.vy > -0.5 &&
        (p.y < next.y + 1.1 || p.z - next.z > next.d / 2 + 1.47)
      )
        i.jump = true
      if (planar(p, next) < 2.79 && !p.attackCD) i.spin = true
      return i
    }
    if (f.tags.includes('train') && f.ride < 0.99) return steer(p, f.x, f.z)
    if (f.tags.includes('swing') || f.tags.includes('wind')) return steer(p, f.x, f.z - 1)
    const edge = p.z - (f.z - f.d / 2)
    const d = next.x - f.x
    const offset = clamp(d * 0.52, f.radial ? 0.36 : f.w / 2 - 0.79)
    const x = f.x + offset
    const steerTo = steer(p, x, p.z - 3)
    const target = next.x
    if (edge < 0.94 && Math.abs(target - p.x) < 3.64) {
      steerTo.jump = true
      this.jumpTo = next.index
    } else if (edge < 1.38 && Math.abs(target - p.x) > 3.6) steerTo.z = 0
    if (!p.attackCD && level.foes.some((e) => !e.dead && planar(e, p) < 2.36)) steerTo.spin = true
    return steerTo
  }
  fight() {
    const { boss: b, p, time } = this.run
    if (b.dead) {
      const i = steer(p, 0, b.arena.z - 5)
      if (this.run.prompt?.m?.type === 'exit') i.use = true
      return i
    }
    let i = {}
    if (b.phase === 'dizzy') {
      if (b.id === 1) {
        if (b.rope.held) {
          const u = p.z >= b.z ? 1 : -1
          i = steer(p, 0, b.z + u * 4.3)
          i.dash = true
        } else {
          i = steer(p, b.rope.x, b.rope.z)
          if (planar(p, b.rope) < 1.51) i.use = true
        }
      } else {
        i = steer(p, b.x, b.z)
        if (planar(p, b) < 2.36) i.spin = true
      }
    } else if (b.phase === 'warn' || b.phase === 'charge') {
      const side = b.impact.x >= 0.1 ? -1 : 1
      const evading = b.phase === 'charge' || b.time > 0.55
      i = steer(p, evading ? side * 3.59 : 0, b.arena.z + 1.25)
      if (b.phase === 'charge' && b.time > b.duration - 0.21 && p.floor) i.jump = true
    } else i = steer(p, 0, b.arena.z + 1.22)
    return i
  }
}
export function travel(id, { trace = false, fps = 120, offset = 0, limit = 148 } = {}) {
  const data = new Collection({ setItem() {} })
  const events = []
  const run = new Journey(id, data, (tag, arg) => {
    if (['reset', 'hurt', 'grip', 'bossIntro', 'bossHit', 'victory', 'solve'].includes(tag)) {
      events.push([tag, run.time, run.p.lastGround.index])
      if (trace) console.log(tag, run.time.toFixed(2), run.p.lastGround.index)
    }
  })
  const pilot = new Pilot(run, trace)
  let idle = 0
  while (run.time < limit && !run.ended) {
    const i = run.time < offset ? {} : pilot.getInput()
    run.step(1 / fps, i)
    if (pilot.current === run.p.lastFloor) idle++
    else idle = 0
    if (!run.boss.fighting && idle > 23 * fps) break
  }
  return { run, data, pilot, events }
}
if (import.meta.main)
  for (const id of process.argv.length > 2 ? process.argv.slice(2).map(Number) : [0, 1, 2, 3]) {
    const { run, data, pilot, events } = travel(id, { trace: !!process.env.TRACE })
    console.log(
      run.level.site.place,
      run.ended ? 'OK' : 'STOP',
      run.time.toFixed(2),
      'last',
      pilot.current,
      'hp',
      run.boss.hp,
      'falls',
      data.data.stats.falls,
      'pieces',
      data.total,
      'rescues',
      events.filter((e) => e[0] === 'grip').length,
    )
    if (!run.ended) console.log('events', events.slice(-9), 'location', run.p.x, run.p.y, run.p.z)
  }
