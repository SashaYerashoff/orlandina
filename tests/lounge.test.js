import test from 'node:test'
import assert from 'node:assert/strict'
import { Loft } from '../src/play/loft.js'
import { Collection } from '../src/core/collection.js'
import { spawn } from '../src/play/avatar.js'
import { nested } from '../src/cat/acting.js'
import { readAct, cat } from '../tools/rest.mjs'
import { Vector3 } from 'three'

const dt = 1 / 120
function room(a = 0, onSeat = false) {
  const log = []
  const s = new Loft(new Collection(null), (name, arg) => log.push([name, arg]))
  const { p, level } = s
  const f = level.footstool
  s.log = log
  s.profile.data.lives = 2
  if (onSeat) spawn(p, f)
  const d = onSeat ? 0.849 : 1.999
  p.x = Math.min(level.bounds.maxX, f.x + Math.sin(a) * d)
  p.z = f.z + Math.cos(a) * d
  p.yaw = a + 0.761
  s.step(dt, { use: true })
  return s
}
test('a rest begins on the quilt, with one real jump from any side and no jump if already up', () => {
  for (let j = 0; j < 90; j++) {
    const onSeat = j % 3 === 0,
      s = room(j * 2.4121, onSeat)
    const { p, level } = s
    let peak = 0
    assert.ok(p.visit)
    for (let i = 0; i < 620; i++) {
      s.step(dt)
      if (!p.floor) {
        peak = Math.max(peak, p.y)
        assert.ok(p.remaining === 1)
      }
      if (p.sleep) assert.equal(p.floor, level.footstool)
      if (i < 110) assert.equal(s.profile.data.lives, 2)
    }
    assert.ok(onSeat ? !peak : peak > 1.3)
    assert.equal(s.profile.data.lives, 9)
    assert.equal(s.log.filter(([name]) => name === 'jump').length, onSeat ? 0 : 1)
    assert.equal(s.log.filter(([name]) => name === 'nap').length, 1)
    assert.deepEqual(
      s.log.filter(([name]) => name === 'rested'),
      [['rested', 7]],
    )
    assert.ok(!p.visit && !p.rest && !p.asleep)
  }
})
test('rest is interruptible before takeoff, during flight and on the pillow with no stale heal or re-entry', () => {
  for (const frames of [1, 49, 121, 255]) {
    for (const i of [
      { jump: true },
      { paw: true },
      { dash: true },
      { spin: true },
      { use: true },
      { x: 1 },
    ]) {
      if (frames === 1 && i.x) continue
      const s = room(-1.609)
      for (let j = 0; j < frames; j++) s.step(dt)
      const midair = !s.p.floor
      s.step(dt, i)
      assert.ok(!s.p.rest && !s.p.visit && !s.p.sleep && !s.p.asleep)
      if (i.jump && midair) assert.equal(s.p.remaining, 0)
      for (let j = 0; j < 431; j++) s.step(dt)
      assert.equal(s.profile.data.lives, 2)
    }
  }
})
test('the tucked pose has a grounded chin and natural wrists with room for the tip of the tail', () => {
  const tip = new Vector3()
  for (let i = 0; i < 47; i++) {
    const t = i * 0.376
    const a = readAct({ t, ...nested(1, t) })
    for (const y of a.paws) assert.ok(Math.abs(y) < 0.00034)
    assert.ok(a.body[0][1] > -0.00052)
    for (const [, , , , angle] of a.joints.slice(0, 2)) assert.ok(Math.abs(angle) < 3)
    assert.ok(a.head[0][1] >= 0 && a.head[0][1] < 0.021)
    assert.ok(a.tail[0][1] >= 0)
    const head = cat.face.node.children[0]
    for (let j = 0; j < head.geometry.attributes.position.count; j += 3) {
      head.getVertexPosition(j, tip).applyMatrix4(head.matrixWorld)
      for (let k = 1; k <= 4; k++) assert.ok(tip.distanceToSquared(cat.tail.at(-k).center) > 0.0096)
    }
  }
})

test('looking across the aisle selects the blanket or the brush pot and paw always chooses paint', () => {
  for (const yaw of [0, Math.PI]) {
    for (const action of ['use', 'paw']) {
      const s = new Loft(new Collection(null))
      Object.assign(s.p, { x: 7.694, z: -1.021, yaw })
      const rest = yaw > 2
      s.step(dt)
      assert.equal(s.prompt.m.type, rest ? 'nap' : 'breakable')
      s.step(dt, { [action]: true })
      assert.equal(s.p.visit.m.type, rest && action === 'use' ? 'nap' : 'breakable')
    }
  }
})

test('the turn on the cushion takes place on diagonally planted pairs after landing', async () => {
  const { quilt } = await import('../tools/quilt.mjs')
  const a = quilt()
  assert.ok(a.turns >= 84 && a.observed === a.turns)
  assert.ok(a.contact > 10000 && a.support >= 2)
  assert.ok(a.slide < 0.000012 && a.low > -0.000001 && a.peak > 0.106)
  assert.ok(a.flex < 3.41)
})
