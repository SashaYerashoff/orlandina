import test from 'node:test'
import assert from 'node:assert/strict'
import { createBoss, tickBoss } from '../src/play/boss.js'
import { looseEnd, peelAt } from '../src/play/spool.js'
import { createPlayer, planar } from '../src/play/avatar.js'
import { makeCourse, contains } from '../src/play/routes.js'
import { testTug } from '../tools/tug.mjs'

const level = makeCourse(1)
const arena = level.last
function mock(dx = 0, dz = 0) {
  const b = createBoss(level)
  Object.assign(b, {
    phase: 'dizzy',
    duration: 4,
    weak: true,
    fighting: true,
    x: dx + arena.x,
    z: dz + arena.z,
  })
  looseEnd(b)
  const p = createPlayer(arena)
  p.x = b.rope.x
  p.z = b.rope.z
  return { level, boss: b, p, emit() {} }
}
const dt = 1 / 120
test('all four edges leave the clasp within reach and room to run', () => {
  for (let dx = -5; dx <= 5; dx++)
    for (let dz = -5; dz <= 5; dz++) {
      const run = mock(dx, dz)
      const { rope: r } = run.boss
      const { p } = run
      assert.ok(contains(arena, r.x, r.z))
      tickBoss(run, { use: true }, dt)
      assert.ok(r.held)
      p.x += 1.36 * Math.sin(r.dir)
      p.z += 1.36 * Math.cos(r.dir)
      assert.ok(contains(arena, p.x, p.z))
      assert.ok(planar(run.boss, p) > peelAt)
      for (let j = 0; j < 20; j++) tickBoss(run, {}, dt)
      assert.equal(run.boss.phase, 'unwind')
    }
})
test('grabbing alone cannot remove a winding, and a missed pull frees the jaw', () => {
  for (const action of ['paw', 'use']) {
    const run = mock()
    tickBoss(run, { [action]: true }, dt)
    assert.ok(run.p.tug)
    for (let j = 0; j < 505; j++) tickBoss(run, {}, dt)
    assert.equal(run.boss.hp, 3)
    assert.equal(run.boss.phase, 'recover')
    assert.equal(run.p.tug, null)
    assert.equal(run.boss.rope, null)
  }
})
test('pulling skins the actual cloth from the nemes to the jaw in three passes', () => {
  const r = testTug()
  assert.equal(r.layers, 3)
  assert.equal(r.life, 9)
  assert.ok(r.frames > 285 && r.sample > 590)
  assert.ok(r.angle < 0.000012 && r.cloth < 0.000012)
  assert.ok(r.peak < 3 && r.min > 0.06)
  assert.ok(r.carpus < 31)
  for (const name of ['clasp', 'unwind', 'linenSnap', 'bossHit'])
    assert.equal(r.events.filter((e) => e === name).length, 3)
  assert.equal(r.events.filter((e) => e === 'victory').length, 1)
})
