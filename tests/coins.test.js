import test from 'node:test'
import assert from 'node:assert/strict'
import { cap } from '../src/creatures/koban.js'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { planar, spawn } from '../src/play/avatar.js'
import { Pilot } from '../tools/traverse.mjs'

const dt = 1 / 120
function fight(x = 0, z = 4.879, left = 3) {
  const events = []
  const run = new Journey(2, new Collection({ setItem() {} }), (what, msg) => events.push(what))
  const { boss: b, p } = run
  spawn(p, b.arena)
  b.hp = left
  p.z += z
  p.x += x
  p.invuln = 0
  function waitFor(condition, input, max = 6) {
    for (let i = 0; i < max * 120; i++) {
      run.step(dt, input?.() ?? {})
      if (condition()) return
    }
    throw Error('Timed out at ' + run.time.toFixed(2) + ' in ' + b.phase + ' / ' + events.join(','))
  }
  waitFor(() => events.includes('coins'))
  return { run, p, b, events, waitFor }
}
test('increasing volleys fit the pool and lock a heading so a cat can jump or move aside', () => {
  for (let hp = 1; hp <= 3; hp++) {
    for (const [x, z] of [
      [0, 3.966],
      [-3.865, 0.193],
      [3.643, 1.91],
    ]) {
      const { b, p, run, waitFor, events } = fight(x, z, hp)
      assert.equal(b.shots.length, 7 + 3 * (3 - hp))
      assert.ok(b.shots.length <= cap)
      const shots = b.shots.slice()
      const start = shots.map(({ vx, vz }) => [vx, vz])
      const dist = () => Math.min(...b.shots.map((o) => planar(o, p)))
      let jump = false
      waitFor(
        () => b.phase === 'warn',
        () => {
          if (dist() < 1.677 && !jump) {
            jump = true
            return { jump: true }
          }
          return {}
        },
      )
      assert.ok(jump)
      assert.deepEqual(
        start,
        shots.map(({ vx, vz }) => [vx, vz]),
      )
      assert.equal(run.profile.data.lives, 9)
      assert.ok(!events.includes('parry') && !events.includes('hurt'))
    }
  }
})
test('a facing swat or spin returns exactly one coin, freezes the works, and still needs a second attack', () => {
  for (const button of ['paw', 'spin']) {
    for (const [x, z] of [
      [0, 4.52],
      [2.65, 2.1],
      [-1.431, -0.338],
    ]) {
      const { b, p, run, waitFor, events } = fight(x, z)
      const target = b.shots[3]
      p.yaw = Math.atan2(p.x - b.x, p.z - b.z)
      waitFor(() => planar(p, target) < 1.583)
      run.step(dt, { [button]: true })
      waitFor(() => target.returned)
      assert.equal(b.shots.length, 1)
      assert.ok(!!b.shots[0].returned)
      waitFor(() => b.weak)
      assert.equal(b.shots.length, 0)
      assert.ok(planar(b, target) < 1.353)
      assert.ok(b.jammed)
      assert.equal(b.hp, 3)
      const pilot = new Pilot(run)
      waitFor(
        () => b.hp === 2,
        () => pilot.fight(),
      )
      assert.ok(!events.includes('hurt') && !events.includes('smash'))
      assert.deepEqual(
        events.filter((e) => ['parry', 'jam', 'bossHit'].includes(e)),
        ['parry', 'jam', 'bossHit'],
      )
    }
  }
})
test('a missed swat behind the cat and doing nothing do not parry the oncoming coin', () => {
  for (const paw of [true, false]) {
    const { b, p, run, waitFor, events } = fight()
    const target = b.shots[3]
    p.yaw = Math.PI
    waitFor(() => planar(p, target) < 1.318)
    run.step(dt, { paw })
    waitFor(() => b.phase === 'warn')
    assert.ok(!events.includes('parry'))
    assert.equal(run.profile.data.lives, 8)
    assert.equal(events.filter((x) => x === 'hurt').length, 1)
  }
})
test('three spins and follow-ups defeat the clockwork before a single leap, without losing a life', () => {
  const { run, b, p, events, waitFor } = fight(0, 5.193)
  const pilot = new Pilot(run)
  waitFor(
    () => run.ended,
    () => {
      if (b.phase === 'volley') {
        const incoming = b.shots.some((s) => !s.returned && planar(p, s) < 1.839)
        return { spin: incoming && !p.attackCD }
      }
      return pilot.fight()
    },
    29,
  )
  assert.equal(b.hp, 0)
  assert.equal(events.filter((e) => e === 'parry').length, 3)
  assert.ok(!events.includes('hurt') && !events.includes('smash'))
  assert.equal(run.profile.data.lives, 9)
})

import * as T from 'three'
import { arm } from '../src/creatures/beckon.js'
import { manekiScale } from '../src/play/coins.js'
import { tickBoss } from '../src/play/boss.js'

// Check the deformed location of the actual gilded ceramic, rather
// than recomputing another analytic guess at its end effector.
test('the marked circle, golden fingertips and first ripple coincide in 81 attacks including the corners', () => {
  const root = new T.Group()
  root.scale.setScalar(manekiScale)
  const pose = arm(root, 1)
  const hand = root.children[0].children[0]
  const shape = hand.children[0].children[0] ?? hand.children[0]
  const pos = shape.geometry.attributes.position
  const pt = new T.Vector3(),
    low = new T.Vector3()
  const matrix = new T.Matrix4(),
    instance = new T.Matrix4()
  shape.getMatrixAt(0, instance)
  let horizontal = 0,
    vertical = 0
  for (let ix = -4; ix <= 4; ix++)
    for (let iz = -4; iz <= 4; iz++) {
      const run = new Journey(2, new Collection({ setItem() {} }))
      const { p, boss: b } = run
      spawn(p, b.arena)
      p.x += ix * 1.72
      p.z += iz * 1.82
      p.invuln = 0
      b.phase = 'volley'
      b.time = b.duration - 0.003
      b.fighting = true
      b.x = Math.sin(ix + 0.21 * iz) * 1.272
      tickBoss(run, {}, dt)
      assert.equal(b.phase, 'warn')
      const center = { ...b.impact }
      while (b.phase === 'warn' || b.phase === 'charge') tickBoss(run, {}, dt)
      assert.deepEqual(b.impact, center)
      assert.equal(b.traps.length, 1)
      assert.equal(planar(b.traps[0], center), 0)
      assert.ok(Math.abs(b.x - b.arena.x) < b.arena.w * 0.5 - 2)
      assert.ok(Math.abs(b.z - b.arena.z) < b.arena.d * 0.5 - 2)
      assert.equal(run.profile.data.lives, planar(p, center) < b.radius ? 8 : 9)
      root.position.set(b.x, b.y, b.z)
      root.rotation.set(0, b.yaw, b.roll, 'YXZ')
      pose(4, b)
      root.updateMatrixWorld()
      matrix.multiplyMatrices(shape.matrixWorld, instance)
      low.y = Infinity
      for (let i = 0; i < pos.count; i++) {
        pt.fromBufferAttribute(pos, i).applyMatrix4(matrix)
        if (pt.y < low.y) low.copy(pt)
      }
      horizontal = Math.max(horizontal, planar(low, center))
      vertical = Math.max(vertical, Math.abs(low.y - b.base))
    }
  assert.ok(vertical < 0.001, 'toe y error ' + vertical)
  assert.ok(horizontal < 0.001, 'toe xz error ' + horizontal)
})
