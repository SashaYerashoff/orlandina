import test from 'node:test'
import assert from 'node:assert/strict'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { spawn } from '../src/play/avatar.js'
import { contour, underWater } from '../src/play/oasis.js'
import { readAct } from '../tools/rest.mjs'
import { manner } from '../src/cat/acting.js'

const dt = 1 / 120
function attempt(id, a, settings = {}) {
  const events = []
  const run = new Journey(1, new Collection({ setItem() {} }), (key) => events.push(key))
  const pool = run.level.pools[id]
  const { p } = run
  const { f } = pool
  const shore = run.level.route[settings.previous ?? f.index]
  spawn(p, shore)
  p.x = shore.x + Math.sin(a) * (shore.w * 0.5 + 0.73)
  p.z = shore.z + Math.cos(a) * (shore.d * 0.5 + 0.71)
  p.y = pool.y + 0.006
  p.floor = null
  p.vy = -6.93
  p.idle = 1
  run.time = 7.712
  run.heat = 0.278
  events.length = 0
  run.step(dt, {})
  return { run, p, events, pool }
}
test('either spring returns the cat to the dry bank in one bounce, with full cooling', () => {
  for (let id = 0; id < 2; id++)
    for (let i = 0; i < 16; i++) {
      const { run, p, events, pool } = attempt(id, (i * Math.PI) / 8)
      assert.ok(p.wading)
      assert.ok(run.heat > 0.999)
      for (let j = 0; j < 135 && p.wading; j++) {
        run.step(dt, {})
        if (p.wading && i === 0 && j % 3 === 0) {
          const { paws } = readAct(manner(p, { t: p.t, air: p.airAmount, vY: p.vy }), true)
          assert.ok(paws.every((y) => y > -0.01))
        }
      }
      assert.equal(events.filter((k) => k === 'splash').length, 1)
      assert.equal(run.profile.data.stats.falls, 0)
      assert.ok(p.floor === pool.f)
      assert.ok(p.shake > 0.78)
      assert.equal(p.wading, null)
    }
})
test('a sunken slab is excluded from rescues and a voluntary second jump cancels the arc', () => {
  const { run, p, pool } = attempt(1, Math.PI, { previous: 16 })
  assert.equal(p.wading.f, pool.f)
  for (let j = 0; j < 35; j++) run.step(dt, {})
  run.step(dt, { jump: true, x: -1 })
  assert.equal(p.wading, null)
  assert.ok(p.vy > 7)
})
test('the rendered shoreline and water trigger use the same irregular curve', () => {
  const { pool } = attempt(0, 0)
  for (let i = 0; i < 156; i++) {
    const a = (i / 156) * Math.PI * 2
    for (const mult of [0.997, 1.003]) {
      const r = contour(a) * mult
      const x = pool.x + pool.rx * r * Math.cos(a),
        z = pool.z + pool.rz * r * Math.sin(a)
      assert.equal(underWater(pool, { x, z, y: pool.y }), mult < 1)
    }
  }
})

test('the cat turns gradually over the wet edge and looks towards the shore first', () => {
  const { run, p } = attempt(0, Math.PI)
  let yaw = p.yaw,
    peak = 0,
    gaze = 0
  for (let j = 0; j < 90 && p.wading; j++) {
    run.step(dt, {})
    peak = Math.max(peak, Math.abs((p.yaw - yaw) / dt))
    yaw = p.yaw
    if (p.wading) gaze = Math.max(gaze, Math.abs(manner(p, { t: p.t }).look || 0))
  }
  assert.ok(peak < 14.2)
  assert.ok(gaze > 0.67)
  assert.ok(Math.cos(yaw) < -0.99)
  assert.ok(p.shake)
})

test('stepping on a fully sinking block transfers support to the spring then the next dry bank', () => {
  const run = new Journey(1, new Collection({ setItem() {} }))
  const lake = run.level.pools[1]
  const slab = run.level.route[16]
  spawn(run.p, slab)
  let dips = 0
  for (let i = 0; i < 420; i++) {
    const wasWet = !!run.p.wading
    run.step(dt, {})
    if (!wasWet && run.p.wading) {
      assert.equal(run.p.floor, null)
      assert.equal(run.p.wading.f, lake.f)
      dips++
    }
  }
  assert.equal(dips, 1)
  assert.equal(run.profile.data.stats.falls, 0)
  assert.equal(run.p.floor?.index, lake.f.index)
})
