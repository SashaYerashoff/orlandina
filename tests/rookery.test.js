import test from 'node:test'
import assert from 'node:assert/strict'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { spawn, planar } from '../src/play/avatar.js'
import { floorAt } from '../src/play/contour.js'
import { waterArc, throwAt, billReach } from '../src/play/rookery.js'

const dt = 1 / 120
function encounter(n, offset = 1.328) {
  const events = []
  const run = new Journey([10, 21].includes(n) ? 2 : 0, new Collection(null), (key) => events.push(key))
  const e = run.level.foes.find((v) => v.f.index === n)
  const p = run.p
  spawn(p, e.f)
  p.invuln = 0
  p.z += offset
  const step = (i = {}) => run.step(dt, i)
  const wait = (fn) => {
    for (let k = 0; k < 301; k++) {
      if (fn()) return
      step()
    }
    assert.fail('attack never reached at ' + n)
  }
  return { run, e, p, events, step, wait }
}
test('a faltering gargoyle hits the marked spot, spares all nine lives and the dry run', () => {
  for (const id of [9, 22]) {
    const { p, e, wait, run, events } = encounter(id)
    wait(() => e.jet)
    const q = e.jet
    assert.ok(q.due > 1)
    assert.ok(planar(p, q) < 0.001)
    assert.equal(waterArc(q, q.start - 0.001), undefined)
    for (let i = 0; i < 20; i++) {
      const delay = i * 0.011
      const src = waterArc(q, q.start + delay + 0.000001, delay)
      const dst = waterArc(q, q.due + delay - 0.000001, delay)
      assert.ok(planar(src, q.mouth) < 0.00001)
      assert.ok(Math.abs(src.y - q.mouth.y) < 0.00001)
      assert.ok(planar(dst, q) < 0.00001)
      assert.ok(Math.abs(dst.y - q.y) < 0.00001)
    }
    wait(() => q.age >= q.due - dt)
    assert.equal(p.shake, 0)
    wait(() => !e.jet)
    assert.equal(events.filter((k) => k === 'splash').length, 1)
    assert.equal(run.profile.data.lives, 9)
    assert.ok(run.tryDry)
  }
})
test('sidestepping the jet or jumping across its landing point avoids the spray', () => {
  for (const jump of [true, false]) {
    const { e, step, wait, events } = encounter(9)
    wait(() => e.jet)
    const q = e.jet
    wait(() => q.age >= q.due - 0.288)
    for (let j = 0; j < 110; j++) step({ x: !jump && j < 34 ? -1 : 0, jump: jump && j === 0 })
    assert.equal(q.splashed, true)
    assert.ok(!events.includes('splash'), jump ? 'jump' : 'sidestep')
  }
})
test('the fish and acorn leave the bill and land at the right height on every roof', () => {
  for (const id of [5, 18, 24, 10, 21]) {
    const { e, p, step, wait, run, events } = encounter(id)
    const crow = e.kind === 'crow'
    wait(() => e.cargo)
    const q = e.cargo
    assert.ok(q.due - q.start > 0.599)
    wait(() => q.released)
    const a = throwAt(q, q.start)
    assert.ok(Math.abs(planar(a, e) - billReach(crow)) < 0.00001)
    assert.ok(Math.abs(a.y - e.y - 0.91 * 1.04) < 0.00001)
    const b = throwAt(q, q.due)
    assert.ok(planar(b, q) < 0.00001)
    assert.ok(Math.abs(b.y - floorAt(e.f, b.x, b.z) - 0.128) < 0.00001)
    wait(() => q.age >= q.due - dt)
    assert.equal(run.profile.data.lives, 9)
    assert.equal(p.shake, 0)
    step()
    assert.equal(run.profile.data.lives, crow ? 8 : 9)
    assert.ok(crow ? p.stagger > 0 : p.shake > 0)
    assert.ok(events.includes(crow ? 'nutfall' : 'sprat'))
  }
})
test('a crow cannot steer the acorn once thrown, and a paw can swat it', () => {
  for (const walk of [true, false]) {
    const { e, p, step, wait, run } = encounter(21)
    wait(() => e.cargo?.released)
    const q = e.cargo
    while (q.age < q.due + 0.126) {
      step({ x: walk && q.age < q.due - 0.391 ? 1 : 0, paw: !walk && Math.abs(q.due - q.age - 0.081) < dt })
    }
    assert.ok(q.hit)
    assert.ok(walk ? planar(p, q) > q.radius : planar(p, q) < 0.03)
    assert.equal(run.profile.data.lives, 9)
  }
})
test('the pigeon commits to a single jump and is open to a counterattack', () => {
  for (const id of [2, 16]) {
    const { p, e, step, wait, run } = encounter(id)
    wait(() => e.peck)
    const q = e.peck
    assert.ok(q.due > 0.67 && planar(p, q) < 0.001)
    wait(() => q.age > 0.553)
    assert.ok(e.y > floorAt(e.f, e.x, e.z) + 0.49)
    assert.equal(run.profile.data.lives, 9)
    step({ spin: true })
    wait(() => e.dead)
    assert.equal(run.profile.data.lives, 9)
  }
})
