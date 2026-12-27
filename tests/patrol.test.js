import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Group } from 'three'
import { Journey } from '../src/play/journey.js'
import { spawn, planar } from '../src/play/avatar.js'
import { contains } from '../src/play/routes.js'
import { Collection } from '../src/core/collection.js'
import { desertPatrol, chain, barbLength, barb, links } from '../src/play/patrol.js'
import { beetle } from '../src/creatures/nile.js'

function setup(n, x = 0, z = 0.945) {
  const events = []
  const run = new Journey(1, new Collection({ setItem() {} }), (key) => events.push(key))
  const e = run.level.foes.find((v) => v.f.index === n)
  const p = run.p
  spawn(p, e.f)
  p.invuln = 0
  p.z += z
  p.x += x
  const step = (count, keys = {}) => {
    for (let i = 0; i < count; i++) desertPatrol(run, e, 1 / 120, keys)
  }
  return { run, e, p, events, step }
}

test('curved tail reaches the marked point without stretching a single link', () => {
  const body = beetle(new Group(), true)
  let samples = 0
  for (const f of [7, 17])
    for (let i = 0; i < 24; i++) {
      const { p, e, run, step } = setup(f, 0.38, 0.508)
      p.yaw = (i * Math.PI) / 12
      step(1)
      const q = e.sting
      assert.ok(q)
      assert.ok(contains(e.f, q.x, q.z))
      assert.ok(planar(q, p) > 0.49 && planar(q, p) < q.radius)
      for (let k = 0; k < 131; k++) {
        step(1)
        const t = k / 120
        const { y, z } = barb(e, t)
        let v = chain(0, y, z)
        for (let j = 1; j <= links; j++) {
          const a = chain(j / links, y, z)
          assert.ok(Math.abs(Math.hypot(a.y - v.y, a.z - v.z) - barbLength) < 0.000003)
          v = a
        }
        if (q.age >= q.due && q.age <= 0.86) {
          body.root.position.set(e.x, e.y, e.z)
          body.root.rotation.y = e.turn
          body.root.scale.setScalar(1.04)
          body.pose(t, e)
          const tip = body.tip.getWorldPosition(new Vector3())
          assert.ok(Math.hypot(tip.x - q.x, tip.y - e.y - 0.043, tip.z - q.z) < 0.00003)
          samples++
        }
      }
      assert.equal(run.profile.data.lives, 8)
    }
  assert.ok(samples > 460)
})
test('sidestepping the visible sting circle costs no life', () => {
  const { p, e, step, events, run } = setup(7, 0.38, 0.508)
  step(45)
  p.x -= 1.113
  p.z += 0.682
  step(89)
  assert.ok(e.sting.struck && events.includes('sting'))
  assert.equal(run.profile.data.lives, 9)
})
test('a quiet walk leaves the guardian sleeping, a running step wakes a single wave', () => {
  const { p, e, step, run } = setup(14, 0, 0.446)
  p.moveAmount = 2.16
  step(361, { walk: true })
  assert.ok(!e.quake)
  p.moveAmount = 4.5
  step(42)
  assert.ok(e.quake && !e.quake.started)
  step(165)
  assert.equal(run.profile.data.lives, 8)
})
test('the golden sun can be batted back or used as a spring', () => {
  for (const mode of ['paw', 'spin', 'jump']) {
    const { p, e, step, run } = setup(3, 0, 1.591)
    step(90)
    if (mode === 'jump') {
      p.y = e.y + 0.592
      p.vy = -2.9
      p.floor = null
    } else p[mode] = 0.288
    for (let j = 0; j < 110 && !e.dead; j++) step(1)
    assert.ok(e.dead && e.sun.returning)
    assert.equal(run.profile.data.lives, 9)
    if (mode === 'jump') assert.ok(p.vy > 7)
  }
})
test('the mummy pulls an idle cat in, but a paw, jump, dash or spin breaks the loop', () => {
  for (const key of ['jump', 'paw', 'spin', 'burst']) {
    const { p, e, step, run } = setup(9)
    step(96)
    assert.ok(e.band.hold)
    const before = planar(e, p)
    step(27)
    assert.ok(planar(e, p) < before - 0.38)
    if (key === 'jump') p.floor = null
    else p[key] = 0.22
    step(1)
    assert.ok(!e.band.hold)
    assert.equal(run.profile.data.lives, 9)
  }
})
