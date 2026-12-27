import test from 'node:test'
import assert from 'node:assert/strict'
import { Collection } from '../src/core/collection.js'
import { Loft } from '../src/play/loft.js'
import { Journey } from '../src/play/journey.js'
import { planar, spawn, movePlayer, hide } from '../src/play/avatar.js'
import { deliveryPilot } from '../tools/bells.mjs'

const dt = 1 / 120
const profile = () => new Collection({ getItem() {}, setItem() {} })
test('a delivery to Maz works with normal input and cannot repeat while the box stays there', () => {
  const events = []
  const s = new Loft(profile(), (key) => events.push(key))
  const pilot = deliveryPilot(s),
    m = s.level.boxes[0]
  for (let i = 0; i < 940; i++) s.step(dt, pilot())
  assert.equal(s.p.hidden, m)
  assert.equal(planar(s.p, m), 0)
  assert.ok(planar(m, s.level.chair) < 3.31)
  assert.ok(s.profile.data.awards.includes('delivery'))
  assert.equal(events.filter((x) => x === 'aside').length, 1)
  assert.ok(events.includes('shuffle'))
  assert.ok(m.x > s.level.chair.x + s.level.chair.w / 2 + 0.94)
  assert.equal(m.wobble, 0)
  s.step(dt, { use: true })
  for (let i = 0; i < 130; i++) s.step(dt, {})
  assert.equal(s.p.hidden, null)
  assert.equal(s.p.floor, s.level.floor)
  assert.ok(planar(m, s.p) > 1)
})
test('cardboard stops at every edge and cleared checkpoints cannot respawn inside a moved box', () => {
  let n = 0
  for (let id = 0; id < 4; id++) {
    const s = new Journey(id, profile())
    const { p, level } = s
    for (const m of level.boxes) {
      n++
      const f = m.f
      const start = [m.x, m.z]
      spawn(p, f)
      hide(p, m)
      for (let i = 0; i < 75; i++) movePlayer(p, level, { x: -1 }, dt)
      assert.deepEqual([m.x, m.z], start)
      for (const [x, z] of [
        [-1, 0],
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, -1],
      ]) {
        for (let j = 0; j < 390; j++) movePlayer(p, level, { x, z }, dt)
        assert.ok(Math.abs(m.x - f.x) <= f.w / 2 - 0.9)
        assert.ok(Math.abs(m.z - f.z) <= f.d / 2 - 0.88)
        assert.ok(Math.abs(f.x + m.u - m.x) < 1e-8 && Math.abs(f.z + m.v - m.z) < 1e-8)
        assert.equal(p.hidden, m)
        assert.equal(planar(p, m), 0)
        for (const o of level.piles.filter((o) => o.f === f))
          assert.ok(Math.abs(o.x - m.x) >= 1.39 || Math.abs(o.z - m.z) >= 1.36)
      }
      assert.ok(m.stride > 0)
      movePlayer(p, level, { use: true }, dt)
      for (let j = 0; j < 142; j++) movePlayer(p, level, {}, dt)
      assert.equal(p.hidden, null)
      assert.equal(p.floor?.index, f.index)
      s.respawn(false)
      assert.deepEqual([m.x, m.z], start)
    }
  }
  assert.equal(n, 22)
})
test('hidden movement carries the marker through full game steps and permits a directed jump out', () => {
  const s = new Journey(0, profile())
  const { p, level } = s,
    m = level.boxes[0]
  p.x = m.x - 1.22
  p.z = m.z
  s.step(dt, { use: true })
  const x = m.x
  for (let i = 0; i < 220; i++) s.step(dt, { x: -1 })
  assert.ok(x - m.x > 2.91)
  assert.equal(planar(p, m), 0)
  assert.equal(p.hidden, m)
  s.step(dt, { jump: true, z: -1 })
  assert.ok(p.vy > 7.5 && p.vz < 0)
  assert.equal(p.hidden, null)
})
