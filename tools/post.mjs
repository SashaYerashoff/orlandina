import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { spawn } from '../src/play/avatar.js'
import { mailPoint } from '../src/play/airmail.js'
import { steer } from './traverse.mjs'
import { pathToFileURL } from 'node:url'

export function pilotMail(s, lane, collect = true) {
  const path = [lane.from, ...lane.pads, lane.to]
  const { p } = s
  let prev = path[0],
    arrive = s.time,
    leap = null,
    again = false
  return () => {
    if (s.flight) {
      const ring = lane.rings.find((r) => !r.state)
      if (!collect || !ring) return {}
      const shift = ring.x - mailPoint(lane, ring.t).x
      const error = shift - lane.shift - 0.067 * lane.speed
      return { x: Math.abs(error) < 0.13 ? 0 : Math.sign(error) }
    }
    if (lane.returnAt || p.floor === lane.to) return {}
    if (p.floor && p.floor !== prev) {
      prev = p.floor
      arrive = s.time
      leap = null
      again = false
    }
    if (prev === lane.plane) return { use: true }
    const k = path.indexOf(prev)
    if (k < 0) return {}
    const b = path[k + 1]
    if (p.floor && k && s.time - arrive < 0.35) return steer(p, prev.x, prev.z)
    const i = steer(p, b.x, b.z)
    if (p.floor) {
      const edge = Math.min(prev.w * 0.5 - Math.abs(p.x - prev.x), prev.d * 0.5 - Math.abs(p.z - prev.z))
      if (edge < 0.6 && s.time - arrive > 0.14) {
        leap = s.time
        i.jump = true
      }
    } else if (!again && leap !== null && s.time - leap > 0.336) {
      if (Math.hypot(p.x - b.x, p.z - b.z) > 1.17 || b.y > p.y - 0.65) i.jump = true
      again = true
    }
    return i
  }
}
export function airmail(
  id,
  n,
  { delay = 0, collect = true, profile = new Collection(null), trace = false } = {},
) {
  const events = []
  const s = new Journey(id, profile, (key, arg) => {
    events.push(key)
    if (trace && ['reset', 'paperFlight', 'postage', 'hurt', 'missedPost', 'frank'].includes(key))
      console.log('event', key, s.time)
  })
  const { p } = s,
    lane = s.level.lanes[n]
  spawn(p, lane.from)
  s.time = delay
  const get = pilotMail(s, lane, collect)
  const visited = []
  for (let tick = 0; tick < 1500; tick++) {
    const i = get()
    if (p.floor && p.floor.index !== visited.at(-1)) visited.push(p.floor.index)
    if (trace && (!(tick % 24) || i.jump || i.use))
      console.log(
        tick,
        p.lastFloor,
        [p.x, p.y, p.z, p.vy, lane.shift].map((n) => n.toFixed(2)).join(' '),
        p.floor?.index,
        i.jump ? 'jump' : i.use ? 'use' : '',
      )
    if (p.floor === lane.to || events.includes('reset') || s.ended) break
    s.step(1 / 120, i)
  }
  return { s, events, lane, visited }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (let id = 0; id < 4; id++)
    for (let n = 0; n < 3; n++) {
      if (process.argv[2] && +process.argv[2] !== id * 3 + n) continue
      const { s, events, lane, visited } = airmail(id, n, {
        trace: !!process.argv[2],
        delay: +process.argv[3] || 0,
      })
      console.log(
        id,
        n,
        visited.join(' → '),
        lane.rings.map((r) => r.state).join(','),
        s.time.toFixed(2),
        events.filter((e) => ['postage', 'reset', 'hurt'].includes(e)).join(' '),
      )
    }
}
