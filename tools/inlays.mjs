import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { glassFound, starFound } from '../src/play/inlay.js'
import { spawn } from '../src/play/avatar.js'
import { steer } from './traverse.mjs'

export function chamberPilot(s, star = true) {
  let a,
    prev = null,
    arrival = 0,
    jump,
    again,
    path
  return () => {
    const { p, room } = s,
      now = room?.time ?? s.time
    if (a !== room) {
      a = room
      if (a) {
        path = a.level.route.slice()
        if (star) path.splice(5, 1, ...a.side)
      } else path = [s.level.door.from, s.level.door.f]
    }
    if (!path) path = [s.level.door.from, s.level.door.f]
    const f = p.lastGround,
      j = path.indexOf(f)
    if (j < 0) throw Error('wrong floor ' + p.lastFloor)
    const b = path[j + 1]
    if (!b) return { use: true }
    if (prev !== f) {
      prev = f
      arrival = now
      jump = null
      again = false
    }
    const t = now - arrival
    const i = steer(p, b.x, b.z)
    if (p.floor) {
      if (f.socket && !a.switches.has(f.index)) return { paw: true }
      if (a?.id === 3 && !a.recharge && a.time > 0.42 && j > 0) i.use = true
      const edge = Math.min(f.w / 2 - Math.abs(p.x - f.x), f.d / 2 - Math.abs(p.z - f.z))
      if (t < 0.291 && j && !a?.pendulums.some((m) => m.f === f)) return { ...steer(p, f.x, f.z), use: i.use }
      const m = a?.pendulums.find((m) => m.f === b)
      if (m && edge < 0.76) {
        const angle = (now + 1.295) * (b.index < 5 ? 2.16 : 2.45) + b.index * 2.1
        if (Math.abs(Math.sin(angle)) < 0.903) return {}
      }
      if (edge < 0.626 && t > 0.13) {
        jump = now
        i.jump = true
      }
    } else if (jump !== null && !again && now - jump > 0.331) {
      i.jump = true
      again = true
    }
    return i
  }
}
export function chamberTrial(
  id,
  { star = true, trace = false, delay = 0, profile = new Collection(null) } = {},
) {
  const events = []
  const s = new Journey(id, profile, (k) => events.push(k))
  const { door } = s.level
  spawn(s.p, door.from)
  const pilot = chamberPilot(s, star)
  let a
  for (let tick = 0; tick < 6000; tick++) {
    if (s.room) {
      if (!a) {
        a = s.room
        for (let t = 0; t < delay * 120; t++) s.step(1 / 120, {})
      }
      if (a.falls > 4) break
    } else if (a) break
    const i = pilot()
    if (trace && (tick % 40 === 0 || i.jump || i.paw || i.use))
      console.log(
        tick,
        s.p.lastFloor,
        s.p.floor?.index,
        ...[s.p.x, s.p.y, s.p.z].map((x) => x.toFixed(2)),
        i.jump ? 'jump' : i.paw ? 'paw' : i.use ? 'use' : '',
      )
    s.step(1 / 120, i)
  }
  return { s, a, events }
}
if (import.meta.main)
  for (let id = 0; id < 4; id++)
    for (const star of [false, true]) {
      const trace = !!process.argv[2]
      if (trace && (id !== +process.argv[2] || !star)) continue
      const { s, a, events } = chamberTrial(id, { trace, star })
      console.log(
        id,
        star,
        a?.time.toFixed(2),
        s.p.lastFloor,
        a?.falls,
        glassFound(s.w),
        starFound(s.w),
        events.slice(-4).join(' '),
      )
    }
