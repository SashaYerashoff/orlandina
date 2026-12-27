import test from 'node:test'
import assert from 'node:assert/strict'
import { travel, changes } from '../tools/walkCycle.mjs'

test('at steady speed, the planted skeleton and the ground have matching velocities', () => {
  for (const scale of [0.605, 0.654]) {
    for (const strength of [0.25, 'quiet', 0.56, 0.74, 0.87, 1]) {
      const r = travel(scale, strength === 'quiet' ? 1 : strength, strength === 'quiet')
      assert.ok(r.hold > 440)
      assert.ok(r.slip < 0.000002 && r.net < 0.000005)
      assert.ok(r.bend < 0.000001)
      assert.ok(r.flex < 30 && r.minAngle > 34)
    }
  }
})
test('speed changes and moderate continuous turns keep the paw in its reachable arc', () => {
  for (const scale of [0.605, 0.654]) {
    const r = travel(scale, changes)
    assert.ok(r.slip < 0.002 && r.bend < 0.0019 && r.minAngle > 21)
    assert.ok(r.flex < 30 && r.peak < 21)
    for (const k of [0.005, -0.011, 0.021, -0.021]) {
      const turn = travel(scale, (j) => ({ x: -Math.sin(k * j), z: -Math.cos(k * j) }))
      assert.ok(turn.slip < 0.000001 && turn.bend < 0.000001)
      assert.ok(turn.peak < 18 && turn.flex < 30 && turn.minAngle > 32)
    }
  }
})
