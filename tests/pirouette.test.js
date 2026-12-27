import test from 'node:test'
import assert from 'node:assert/strict'
import { Loft } from '../src/play/loft.js'
import { Collection } from '../src/core/collection.js'
import { pirouette } from '../tools/pirouette.mjs'

test('both idle pivots alternately plant diagonal pairs, even for small changes in yaw', () => {
  for (const yaw of [-3.14, -2.62, -1.84, 0, 1.39, 2.77, 3.1, 3.13]) {
    const [turn, hunt] = pirouette(yaw, 3.1)
    for (const act of [turn, hunt]) {
      assert.ok(act.contact >= 2 && act.hold > 350)
      assert.ok(act.skip < 2)
      assert.equal(act.clamped, 0)
      assert.ok(act.clearance > -0.000001 && act.slide < 0.000012)
      assert.ok(act.elbow < 89 && act.flex < 3.41)
    }
    assert.equal(
      hunt.steps.every((n) => n === 9),
      true,
    )
    assert.ok(hunt.close > 0.055 && hunt.close < 0.112)
  }
})

test('the idle sequence follows the paws, then a single near miss and quiet purring', () => {
  const sounds = []
  const stage = new Loft(new Collection(null), (key, arg) => sounds.push({ key, age: stage.p.idle, arg }))
  stage.p.yaw = 0
  stage.p.viewer = Math.PI
  const dt = 1 / 120
  for (let j = 0; j < 3900; j++) stage.step(dt, {})
  const hits = (name) => sounds.filter((e) => e.key === name)
  assert.equal(hits('groom').length, 3)
  const steps = hits('tiptoe').filter((q) => q.age > 13.3 && q.age < 15.71)
  assert.equal(steps.length, 16)
  steps.forEach((v, j) => {
    assert.equal(v.arg, 1 - 2 * (j % 2))
    const landing = 13.349 + ((j + 1) * 2.325) / 17
    assert.ok(v.age >= landing - 0.0001 && v.age - landing < dt)
  })
  assert.equal(hits('pounce').length, 1)
  assert.equal(hits('settled').length, 1)
  for (let i = 0; i < 120; i++) stage.step(dt, { x: 1 })
  assert.equal(stage.p.idle, 0)
  assert.equal(stage.p.showOff, null)
})
