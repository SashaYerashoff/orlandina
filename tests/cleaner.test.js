import test from 'node:test'
import assert from 'node:assert/strict'
import { riding } from '../tools/cleaner.mjs'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { spawn } from '../src/play/avatar.js'
import { cleanerScale } from '../src/play/cleaner.js'

for (const id of [12, 20]) {
  test('all four pads balance on a turning sweeper at ' + id, () => {
    const s = riding(id)
    assert.ok(s.held > 2500 && s.slip < 0.00001 && s.gap < 0.00001)
    assert.ok(s.maxReach < 0.442 * cleanerScale)
    assert.ok(s.wrist < 2)
    assert.ok(s.edge > 0.69)
    assert.ok(s.awards.includes('pilot'))
    assert.equal(s.hp, 9)
    if (id === 20) {
      assert.ok(s.inside > 90)
      assert.equal(s.dry, true)
    }
  })
}
function mission() {
  const run = new Journey(0, new Collection(null))
  const { p, level } = run
  const f = level.route[20]
  const e = level.foes.find((v) => v.f === f)
  spawn(p, f)
  p.z += 1.76
  p.x -= 1.61
  p.invuln = 0
  const tick = (i = {}) => run.step(1 / 120, i)
  tick()
  assert.equal(run.prompt?.m, e)
  return { p, e, f, tick, run }
}
test('a friendly machine lets go on jump and leaves a second jump available', () => {
  const { p, e, tick } = mission()
  tick({ use: true })
  for (let n = 0; n < 75; n++) tick()
  assert.equal(e.taken, true)
  tick({ z: -1, jump: true })
  assert.equal(p.clean, null)
  assert.equal(p.floor, null)
  assert.equal(p.remaining, 1)
  assert.ok(p.vy > 7.5 && p.vz < 0)
  assert.ok(!e.taken && e.rest > 1)
  for (let n = 0; n < 31; n++) tick()
  tick({ jump: true })
  assert.equal(p.remaining, 0)
  assert.ok(p.vy > 6)
})
test('using a brush extends the pickup radius without spending a dash or striking the machine', () => {
  const { p, e, tick, run } = mission()
  tick({ use: true })
  for (let n = 0; n < 70; n++) tick({ walk: true })
  const n = run.profile.total
  tick({ paw: true })
  assert.ok(p.clean.spin > 0.5)
  assert.equal(e.dead, false)
  assert.ok(run.profile.total > n)
  tick({ use: true })
  assert.ok(!p.clean && !e.taken)
})
test('a spin can still knock the machine out before the rider gets on', () => {
  const { p, e, tick } = mission()
  tick({ spin: true })
  assert.equal(p.clean, null)
  assert.ok(e.dead)
})
