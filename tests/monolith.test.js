import test from 'node:test'
import assert from 'node:assert/strict'
import { inspectOrbit, enterStone } from '../tools/orbit.mjs'
import { contains } from '../src/play/routes.js'
const dt = 1 / 120

test('paw pads hold their places in both directions around the monolith', () => {
  for (const a of [-1.17, 1.34]) {
    const { lo, hi, n, maxDrift, wrist, award, events } = inspectOrbit(a)
    assert.ok(n > 1200)
    assert.ok(maxDrift < 0.0014)
    assert.ok(lo > -0.0005 && hi < 0.0005)
    assert.ok(wrist < 5)
    assert.equal(award, true)
    assert.equal(events, 1)
  }
})
test('walk-up from every direction remains on dry land and leaves a single calling card', () => {
  for (let j = 0; j < 20; j++) {
    const a = (2 * Math.PI * j) / 20
    const { stage, m, p, log } = enterStone(a, 1.119 + (j % 3) * 0.327)
    let last = a
    for (let i = 0; i < 1510; i++) {
      stage.step(dt, {})
      assert.equal(p.floor, m.f)
      assert.ok(contains(m.f, p.x, p.z, p.inspect?.time > 0.58 ? -0.241 : -0.105))
      if (!p.inspect) continue
      const now = Math.atan2(p.x - m.x, p.z - m.z)
      last += Math.atan2(Math.sin(now - last), Math.cos(now - last))
    }
    assert.ok(Math.abs(Math.abs(last - a) - 2 * Math.PI) < 1e-4)
    assert.equal(log.filter((k) => k === 'stoneWakes').length, 1)
    assert.equal(p.inspect, null)
  }
})
test('movement on the first frame after interrupting the inspection is safe and immediate', () => {
  for (const action of ['jump', 'paw', 'spin', 'dash', 'x', 'z', 'use']) {
    const { stage, m, p, log } = enterStone()
    stage.step(dt, { use: true })
    for (let j = 0; j < 276; j++) stage.step(dt, {})
    assert.ok(p.inspect)
    stage.step(dt, { [action]: 1 })
    assert.equal(p.inspect, null)
    if (action === 'jump') assert.ok(p.vy > 5)
    if (action === 'x' || action === 'z') assert.ok(p['v' + action] > 0)
    if (action === 'paw') assert.ok(p.paw > 0)
    if (action === 'spin') assert.ok(p.spin > 0)
    if (action === 'dash') assert.ok(p.burst > 0)
    assert.ok(!log.includes('stoneWakes'))
  }
})
test('a direct line to the next jump brushes past both edges of the slab', () => {
  for (let j = -10; j <= 10; j++) {
    const { p, stage, m } = enterStone()
    p.z = m.z + 2.644
    p.x = m.x + j * 0.1
    p.yaw = 0
    for (let i = 0; i < 241 && p.z >= m.z - 2.6; i++) stage.step(dt, { z: -1 })
    assert.equal(p.floor, m.f)
    assert.ok(p.z < m.z - 2.6)
  }
})
