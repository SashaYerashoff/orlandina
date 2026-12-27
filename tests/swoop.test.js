import test from 'node:test'
import assert from 'node:assert/strict'
import { landTest } from '../tools/gull.mjs'
import { Collection } from '../src/core/collection.js'
import { Journey } from '../src/play/journey.js'
import { spawn } from '../src/play/avatar.js'
import { gale, gust, ridge } from '../src/play/swoop.js'

test('three swoops leave wing clearance, plant the actual gold brick on the red tiles, and finish the fight', () => {
  const s = landTest()
  assert.ok(s.frames > 1000 && s.bricks > 100)
  assert.ok(s.low >= ridge - 0.00001 && s.wing > 0.27)
  assert.ok(s.centre < 0.00001 && s.gap <= ridge + 0.00001)
  assert.deepEqual([s.dives, s.life, s.hp], [3, 9, 0])
})
const dt = 1 / 120
function storm(hp = 2) {
  const events = []
  const run = new Journey(0, new Collection({ setItem() {} }), (msg) => events.push(msg))
  const { boss: b, p } = run
  spawn(p, b.arena)
  b.hp = hp
  p.z += 2
  b.duration = gale(run, b)
  return { events, b, p, run }
}
test('first breeze or a double fan. The fronts travel outward on fixed, independent bearings', () => {
  for (const hits of [1, 2]) {
    const { events, b, p, run } = storm(3 - hits)
    const waves = b.breaths
    assert.equal(waves.length, hits)
    if (hits === 2) assert.ok(waves[0].dx < 0 && waves[1].dx > 0)
    p.x -= 4
    for (let n = 0; n < 3 / dt; n++) {
      b.time += dt
      gust(run, b, {}, dt)
      for (const a of waves) {
        const expected = Math.max(0, (b.time - a.start) * 8.116)
        assert.ok(Math.abs(expected - a.r) < 1e-6)
      }
    }
    assert.equal(events.filter((x) => x === 'flap').length, hits)
  }
})
test('a low stance brakes the push, and jumping or dashing avoids it entirely', () => {
  function push(input, y = 0, burst = 0) {
    const { b, p, run } = storm()
    p.y += y
    p.burst = burst
    p.spin = input.spin ? 0.33 : 0
    const z = p.z
    for (let k = 0; k < 200; k++) {
      b.time += dt
      gust(run, b, input, dt)
    }
    return p.z - z
  }
  const force = push({})
  assert.ok(force > 0.75 && force < 2.7)
  assert.ok(push({ walk: true }) < force * 0.1 && push({ walk: true }) > 0.01)
  assert.ok(push({}) > 4 * push({ spin: true }))
  assert.equal(push({}, 1.31), 0)
  assert.equal(push({}, 0, 0.24), 0)
})
test('a stationary cat at the roof edge cannot be pushed off the arena', () => {
  const { b, p, run } = storm()
  p.z = b.arena.z + b.arena.d * 0.5 - 0.36
  const z = p.z
  for (let k = 0; k < 230; k++) {
    b.time += dt
    gust(run, b, {}, dt)
  }
  assert.ok(p.gust > 0.61)
  assert.equal(p.z, z)
})

test('Orlandina turns to the prize on alternating planted paws in each season', async () => {
  const { turn } = await import('../tools/triumph.mjs')
  for (const [id, yaw] of [0, 0.38, -2.889, 1.94].entries()) {
    const q = turn(yaw, id)
    assert.ok(q.held > 800 && q.peak > 0.095)
    assert.ok(q.wrist < 5 && q.slide < 0.00001 && q.turn < 0.00001)
  }
})
