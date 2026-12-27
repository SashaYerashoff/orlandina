import test from 'node:test'
import assert from 'node:assert/strict'
import { Journey } from '../src/play/journey.js'
import { spawn } from '../src/play/avatar.js'
import { Collection } from '../src/core/collection.js'
import { FollowCamera } from '../src/core/camera.js'
import { rescue } from '../src/play/helper.js'
const dt = 1 / 120
function setup() {
  const events = []
  const run = new Journey(3, new Collection(null), (n) => events.push(n))
  const { p, level } = run,
    station = level.route[20]
  for (const e of level.foes) e.dead = true
  spawn(p, station)
  p.z += 0.15
  p.x += 1.633
  p.yaw = -1.482
  return { events, run, p, station, bot: level.markers.find((m) => m.type === 'helper') }
}

test('the porter can be wound at his key or by reversing the middle belt', () => {
  for (const key of [true, false]) {
    const { events, run, p, station } = setup()
    if (!key) {
      p.z = station.z + 1.24
      p.x = station.x - 1.771
    }
    for (let i = 0; i < 149; i++) run.step(dt, {})
    assert.equal(run.prompt.m.type, key ? 'helper' : 'lever')
    assert.ok(!run.helper)
    run.step(dt, { use: true })
    for (let i = 0; i < 391; i++) run.step(dt, { use: i % 30 === 0 })
    assert.ok(run.helper.ready)
    assert.equal(run.helper.lift, 1)
    assert.equal(events.filter((x) => x === 'wakeHelper').length, 1)
    assert.ok(run.profile.data.awards.includes('ally'))
    assert.equal(p.friend, null)
  }
})
test('spring boots clear both gaps, and one charge survives a trip to the checkpoint', () => {
  const { run, p, events } = setup()
  run.step(dt, { use: true })
  for (const index of [21, 22]) {
    const f = run.level.route[index]
    spawn(p, f)
    let top = 0
    for (let j = 0; j < 193; j++) {
      if (run.helper.f.index === index) break
      const { x, y, z } = run.helper
      run.step(dt, {})
      const b = run.helper
      assert.ok(Math.hypot(b.x - x, b.y - y, b.z - z) < 0.162)
      top = Math.max(b.y, top)
    }
    const b = run.helper
    assert.ok(top > f.y + 1.811)
    assert.equal(b.f, f)
    assert.ok(Math.abs(b.y - f.y) < 0.029)
    assert.ok(b.x > f.x + f.w / 2 && b.x < f.x + f.w / 2 + 1.04)
  }
  run.respawn(false)
  assert.ok(run.helper.ready)
  assert.ok(rescue(run, p.x, p.z))
  assert.ok(!rescue(run, p.x, p.z))
  assert.equal(events.filter((x) => x === 'rescue').length, 1)
  assert.equal(events.filter((x) => x === 'helperLand').length, 2)
})
test('meeting the porter keeps the player in control and honours reduced motion', () => {
  for (const motion of [true, false]) {
    const { run, p } = setup()
    const c = new FollowCamera()
    for (let j = 0; j < 172; j++) {
      run.step(dt, { use: j === 1 })
      c.step(run, dt, {}, motion)
    }
    assert.ok(motion ? c.friend > 0.98 : !c.friend)
    for (let i = 0; i < 30; i++) {
      run.step(dt, { z: -1 })
      c.step(run, dt, {}, motion)
    }
    assert.equal(p.friend, null)
    assert.ok(c.friend < 0.067)
    assert.ok(p.moveAmount > 5)
  }
})

test('the porter plants both boots on each moving load and reaches the tree on his own berth', () => {
  const { run, p } = setup()
  run.step(dt, { use: true })
  for (const f of run.level.route.slice(21)) {
    spawn(p, f)
    for (let t = 0; t < 247 && run.helper.f !== f; t++) run.step(dt, {})
    const b = run.helper
    assert.equal(b.f.index, f.index)
    for (let t = 0; t < 87; t++) {
      run.step(dt, {})
      assert.ok(Math.abs(b.y - f.y) < 0.029)
      if (f.kind === 'snow' || f.kind === 'freight') {
        assert.ok(Math.abs(b.x - f.x) + 0.45 < f.w / 2)
        assert.ok(Math.abs(b.z - f.z) + 0.45 < f.d / 2)
        assert.ok(Math.abs(b.x - f.x - f.w / 2 + 0.54) < 0.001)
      }
      if (f.kind === 'sorting') {
        assert.ok(Math.abs(Math.abs(b.x - f.x) - f.w / 2 - 0.456) < 0.001)
        if (f.fork) assert.equal(Math.sign(b.x - f.x), -f.fork.dir)
      }
    }
  }
})

test('the porter keeps up when the cat takes all three postal flights', async () => {
  const { pilotMail } = await import('../tools/post.mjs')
  const { run, p } = setup()
  run.step(dt, { use: true })
  for (const lane of run.level.lanes) {
    spawn(p, lane.from)
    const control = pilotMail(run, lane)
    for (let i = 0; i < 1700 && p.floor !== lane.to; i++) run.step(dt, control())
    assert.equal(p.floor?.index, lane.to.index)
    assert.ok(lane.to.index - run.helper.f.index <= 2, 'more than two stops behind')
    for (let i = 0; i < 258; i++) run.step(dt, {})
    assert.equal(run.helper.f.index, lane.to.index)
  }
  assert.ok(run.helper.ready)
})
