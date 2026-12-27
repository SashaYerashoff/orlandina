import test from 'node:test'
import assert from 'node:assert/strict'
import { makeCourse, animatePlatforms } from '../src/play/routes.js'
import { createPlayer, movePlayer, spawn } from '../src/play/avatar.js'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { cat } from '../tools/rest.mjs'
import { stance } from '../tools/support.mjs'

const dt = 1 / 120
test('a passive ride on each conveyor ends before the gap even through a reversal', () => {
  for (const index of [19, 20, 21]) {
    const level = makeCourse(3)
    const f = level.route[index]
    const b = f.belt,
      p = createPlayer(f)
    const sign = b.drive
    p.x += b.x
    for (let i = 0; i < 2016; i++) {
      if (i === 798) b.drive *= -1
      animatePlatforms(level, p.t, dt, p)
      movePlayer(p, level, {}, dt)
      assert.equal(p.floor?.index, index)
      assert.ok(Math.abs(p.z - f.z) < f.d / 2 - 0.31)
      if (i === 784) assert.ok(sign * (p.z - f.z) > f.d / 2 - 0.429)
    }
    assert.ok(sign * (p.z - f.z) < -f.d / 2 + 0.427)
  }
})
test('on each belt the four resting paws and the slats translate together', () => {
  cat.root.scale.setScalar(0.605)
  for (const index of [19, 20, 21]) {
    const level = makeCourse(3)
    const f = level.route[index],
      p = createPlayer(f)
    const b = f.belt,
      base = []
    p.x += b.x
    for (let i = 0; i < 240; i++) {
      if (i === 79 || i === 167) b.drive *= -1
      animatePlatforms(level, p.t, dt, p)
      movePlayer(p, level, {}, dt)
      assert.ok(Math.abs(p.z - f.z - b.run) < 1e-8)
      const gaps = stance(cat, p, (v) => v.y - f.y)
      for (const [j, l] of cat.legs.entries()) {
        const at = l.joints[3].center.z
        if (i === 0) base[j] = at
        assert.ok(Math.abs(at - base[j]) < 0.0004)
        assert.ok(Math.abs(gaps[j]) < 0.001)
      }
    }
  }
})
test('turning a switch changes direction once, without affecting passengers on the boards', () => {
  for (const index of [19, 20, 21]) {
    const events = []
    const game = new Journey(3, new Collection(null), (n) => events.push(n))
    const { p, level } = game
    const f = level.route[index],
      sign = f.belt.drive
    const m = level.markers.find((m) => m.f === f && m.type === 'lever')
    for (const enemy of level.foes) enemy.dead = true
    spawn(p, f)
    p.x = m.x - Math.sign(m.u) * 0.981
    p.z = m.z
    const initial = p.z
    for (let j = 0; j < 57; j++) {
      game.step(dt, { use: j === 1 || j === 3 })
      assert.ok(Math.abs(p.z - initial) < 0.00001)
    }
    assert.equal(f.belt.drive, -sign)
    assert.equal(Math.sign(f.belt.rate), -sign)
    assert.equal(events.filter((n) => n === 'switchBelt').length, 1)
    for (let j = 0; j < 30; j++) game.step(dt, {})
    assert.equal(game.prompt?.m.type, 'lever')
    game.step(dt, { paw: true })
    assert.equal(f.belt.drive, sign)
  }
})
