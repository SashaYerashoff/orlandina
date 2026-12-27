import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { spawn } from '../src/play/avatar.js'
import { steer } from './traverse.mjs'

export function deliveryPilot(stage) {
  const m = stage.level.boxes[0]
  stage.p.x = m.x - 1.24
  stage.p.z = m.z
  let tick = 0
  return () => {
    const i = tick++
    return i === 0 ? { use: true } : i < 102 ? {} : i < 251 ? { z: -1 } : i < 686 ? { x: -1 } : {}
  }
}

export function walkPilot(stage, trace = false) {
  const {
    p,
    level: { walk },
  } = stage
  const path = [walk.from, ...walk.pads, walk.to]
  let index = 0,
    ring = false,
    leap = -1,
    again = false,
    arrival = stage.time
  const say = () =>
    trace &&
    console.log('at', stage.time.toFixed(2), p.lastFloor, p.x.toFixed(2), p.y.toFixed(2), p.z.toFixed(2))
  const input = () => {
    if (p.floor && p.floor !== path[index]) {
      say()
      if (p.floor !== path[index + 1])
        throw new Error('landing ' + p.floor.index + ' from ' + path[index].index + ' at ' + stage.time)
      index++
      leap = -1
      again = false
      arrival = stage.time
    }
    const a = path[index],
      b = path[index + 1]
    if (!b) return null
    if (a === walk.bell.f && !ring) {
      const i = steer(p, a.x, a.z + 0.32)
      if (Math.hypot(p.x - a.x, p.z - a.z - 0.32) < 0.28 && p.floor) {
        i.paw = true
        ring = true
      }
      return i
    }
    if (a === walk.bell.f && stage.time - walk.bell.at < 0.55) return {}
    const i = steer(p, b.x, b.z)
    if (p.floor) {
      const edge = Math.min(a.w / 2 - Math.abs(p.x - a.x), a.d / 2 - Math.abs(p.z - a.z))
      if (stage.time - arrival < 0.36 && index > 0) {
        return steer(p, a.x, a.z)
      }
      if (edge < 0.6 && stage.time - arrival > 0.13) {
        leap = stage.time
        i.jump = true
      }
      if (stage.id === 1 && index === 0) i.walk = true
      if (stage.id === 2 && index === 0) i.spin = true
    } else if (!again && leap >= 0 && stage.time - leap > 0.336) {
      const left = Math.hypot(p.x - b.x, p.z - b.z)
      if (left > 1.17 || b.y > p.y - 0.65) {
        i.jump = true
        again = true
      }
    }
    return i
  }
  return input
}
export function across(id, delay = 0, profile = new Collection(null), trace = false) {
  const ev = []
  const stage = new Journey(id, profile, (key, arg) => {
    if (['keepsake', 'hurt', 'reset', 'bell'].includes(key)) ev.push(key)
  })
  const {
    level: { walk },
    p,
  } = stage
  spawn(p, walk.from)
  stage.time = delay
  const input = walkPilot(stage, trace)
  for (let tick = 0; tick < 2000; tick++) {
    const keys = input()
    if (!keys) return { stage, ev }
    stage.step(1 / 120, keys)
  }
  throw new Error('timed out ' + JSON.stringify([p.x, p.y, p.z, p.lastFloor, ev]))
}
if (import.meta.main)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 12; j++) {
      try {
        const { stage, ev } = across(i, j * 0.347, undefined, !!process.env.DEBUG)
        if (j === 0 || ev.length !== 2) console.log(i, j, ev, stage.p.lastFloor)
      } catch (e) {
        console.log('failed', i, j, e.message)
      }
    }
