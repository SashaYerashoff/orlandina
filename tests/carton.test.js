import test from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { spawn, planar } from '../src/play/avatar.js'
import {
  cartonRadius as r,
  strapWidth,
  alignCarton,
  risk,
  wrapHeight,
  escapeTime,
} from '../src/play/carton.js'
import { wrapping } from '../src/creatures/unfold.js'
import { wriggle } from '../tools/wrapCheck.mjs'
import { Pilot } from '../tools/traverse.mjs'
const { abs } = Math
const dt = 1 / 120
function fight(x = 0.371, z = 2.313, hp = 3) {
  const events = []
  const run = new Journey(3, new Collection(null), (what) => events.push(what))
  const { boss: b, p } = run
  spawn(p, b.arena)
  b.hp = hp
  p.x += x
  p.z += z
  p.invuln = 0
  function waitFor(condition, input, max = 6) {
    for (let i = 0; i < max * 120; i++) {
      run.step(dt, input?.() ?? {})
      if (condition()) return
    }
    throw Error('Timed out at ' + run.time.toFixed(2) + ' in ' + run.boss.phase)
  }
  return { run, p, b, events, waitFor }
}
test('the crease is a square, the wrap lanes cross its centre even at the edges of the carpet', () => {
  const scene = new Group(),
    view = wrapping(scene, () => 'paint')
  const { run, b, p } = fight(0, 0, 1)
  const f = b.arena
  for (let x = -7; x <= 7; x++)
    for (let z = -7; z <= 7; z++) {
      p.x = x
      p.z = f.z + z
      alignCarton(b, p)
      assert.ok(abs(b.landing.x) < f.w / 2 - 1.77)
      assert.ok(abs(b.landing.z - f.z) < f.d / 2 - 1.77)
      assert.ok(abs(planar(b.landing, b.impact) - 3.786) < 1e-6)
      b.phase = 'charge'
      b.launchYaw = 0
      b.fromX = b.x
      b.fromY = b.y
      b.fromZ = b.z
      b.time = b.duration
      view.apply(b, run.time, p)
      scene.updateMatrixWorld(true)
      const [across, along] = view.straps
      assert.ok(across.visible && along.visible)
      assert.ok(abs(across.position.z - b.impact.z) < 0.00001)
      assert.ok(abs(along.position.x - b.impact.x) < 0.00001)
      assert.ok(abs(across.position.x) < 0.00001)
      assert.ok(abs(along.position.z - f.z) < 0.00001)
      assert.equal(across.scale.x, f.w)
      assert.equal(along.scale.x, f.d)
      assert.equal(view.sides.length, 4)
      for (const o of view.sides) {
        assert.equal(o.rotation.x, -Math.PI / 2)
        assert.equal(o.position.z, r)
      }
      const at = (a, c, h = 0) => risk(b, { x: b.impact.x + a, z: b.impact.z + c, y: b.base + h })
      for (const s of [-1, 1]) {
        assert.equal(at(s * (r - 0.01), r - 0.01), 'box')
        assert.equal(at(r + 0.01, s * (r - 0.01)), '')
        assert.equal(at(0, 0, wrapHeight + 0.001), '')
        assert.equal(at(s * (strapWidth - 0.01), 3), 'strap')
        assert.equal(at(3, s * (strapWidth - 0.01)), 'strap')
        assert.equal(at(3, s * (strapWidth + 0.01)), '')
        assert.equal(at(s * (strapWidth + 0.01), 3), '')
      }
    }
})
test('the helper fires once, and the next intact parcel must be opened by the player', () => {
  const { run, b, p, events, waitFor } = fight()
  run.helper = { ready: true }
  waitFor(() => b.phase === 'dizzy')
  assert.equal(run.helper.ready, false)
  assert.ok(!p.pack)
  assert.ok(p.jumpArc)
  assert.equal(run.profile.data.lives, 9)
  waitFor(() => run.profile.data.lives < 9, null, 11)
  assert.equal(run.profile.data.lives, 8)
  assert.equal(events.filter((x) => x === 'rescue').length, 1)
  assert.equal(events.filter((x) => x === 'hurt').length, 1)
})
test('any action can open a parcel and a timeout cannot charge twice', () => {
  for (const button of ['paw', 'spin', 'jump', 'dash', 'use', '']) {
    const { run, p, b, events, waitFor } = fight(-2.093, -1.47, 1)
    waitFor(() => p.pack?.delay > 0.731)
    assert.equal(run.prompt.id, 'attack')
    assert.ok(abs(p.x - b.impact.x) < 0.01)
    waitFor(
      () => b.weak,
      () => (button ? { [button]: true } : {}),
    )
    assert.ok(!p.pack)
    assert.equal(run.profile.data.lives, button ? 9 : 8)
    assert.equal(events.filter((x) => x === 'unwrap').length, 1)
    const k = b.pack
    assert.ok(k.burst - k.at >= (button ? 0.731 : escapeTime))
    if (button) assert.ok(p.jumpArc)
    for (let i = 0; i < 167; i++) run.step(dt, {})
    assert.equal(run.profile.data.lives, button ? 9 : 8)
  }
})
test('a late jump clears the closing flaps and both extended tapes', () => {
  const { run, p, b, events, waitFor } = fight(0.647, 1.97, 1)
  waitFor(() => b.phase === 'charge' && b.time > b.duration - 0.363)
  run.step(dt, { jump: true })
  waitFor(() => b.phase === 'dizzy')
  assert.ok(!p.pack && b.pack.clear)
  assert.ok(!events.includes('hurt'))
  assert.ok(!events.includes('wrapped'))
})
test('running out of lives inside the box returns to a playable checkpoint', () => {
  const { run, p, b, events, waitFor } = fight(-2.68, -3.69)
  run.checkpoint = 21
  run.profile.data.lives = 1
  waitFor(() => run.boss !== b)
  assert.equal(run.profile.data.lives, 9)
  assert.ok(!p.pack && !p.encounter)
  assert.equal(p.floor.index, 21)
  assert.equal(run.boss.phase, 'wait')
  assert.equal(events.filter((x) => x === 'hurt').length, 1)
})
test('ear and face surfaces stay below the lid, with feet planted and wrists neutral inside the parcel', () => {
  for (let i = 0; i < 6; i++) {
    const m = wriggle({ yaw: i * 1.399, when: 0.167 + 0.221 * i })
    assert.ok(m.seen > 0)
    assert.ok(m.flex < 6)
    assert.ok(m.foot < 0.00012)
    assert.ok(m.gap > 0.037)
    assert.ok(m.low > 0.037)
  }
})
test('three rounds can be won by dodging and leaping without the courier or damage', () => {
  const { run, b, events, waitFor } = fight()
  const pilot = new Pilot(run)
  waitFor(
    () => b.dead,
    () => pilot.fight(),
    33,
  )
  assert.equal(events.filter((x) => x === 'bossHit').length, 3)
  assert.ok(!events.includes('hurt'))
  assert.ok(!events.includes('wrapped'))
  assert.equal(run.profile.data.lives, 9)
})
test('the lid leaves four rubber grips without changing position, scale or orientation', async () => {
  const { continuity } = await import('../tools/grasp.mjs')
  for (let x = -6; x <= 6; x += 2)
    for (let z = -7; z <= 7; z += 2) {
      const c = continuity(x, z)
      assert.ok(c.error < 1e-8)
      assert.equal(c.gaps.length, 4)
      for (const gap of c.gaps) assert.ok(abs(gap) < 0.00025)
    }
})
