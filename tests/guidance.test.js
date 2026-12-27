import test from 'node:test'
import assert from 'node:assert/strict'
import { Guidance } from '../src/ui/guidance.js'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
const sim = 1 / 120
function training(profile = new Collection(null), id = 0) {
  const guide = new Guidance()
  const run = new Journey(id, profile, (key, arg) => guide.record(key, arg))
  guide.start(run)
  const step = (input = {}, busy = false) => {
    run.step(sim, input)
    return guide.suggestion(run, sim, busy)
  }
  return { run, step, guide }
}
test('first jump and recovery prompts only explain moves the player has not used yet', () => {
  for (let id = 0; id < 4; id++) {
    const { run, step } = training(new Collection(null), id)
    assert.match(step(), /\{jump\}/)
    assert.equal(step({}, true), '')
    assert.match(step({ jump: true }), /\{jump\}/)
    assert.doesNotMatch(step({ jump: true }), /\{jump\}/)
    run.respawn()
    assert.match(step(), /\{dash\}/)
    assert.doesNotMatch(step({ dash: true }), /\{dash\}/)
    run.respawn()
    assert.doesNotMatch(step(), /\{dash\}/)
  }
})
test('on the way to the first pigeon spinning retires its explanation', () => {
  const { run, step } = training()
  const f = run.level.route[2]
  Object.assign(run.p, { x: f.x, z: f.z + 3.073, y: f.y, floor: f })
  assert.match(step(), /\{spin\}/)
  assert.doesNotMatch(step({ spin: true }), /\{spin\}/)
})
test('returning users get a short explanation of scent, with no unsolicited search', () => {
  const p = new Collection(null)
  p.win(0)
  const { step, guide } = training(p)
  assert.doesNotMatch(step(), /\{jump\}/)
  let prompted = false
  for (let j = 0; j < 800; j++) if (step().includes('{sense}')) prompted = true
  assert.ok(prompted)
  guide.record('sense')
  assert.doesNotMatch(step(), /\{sense\}/)
})
