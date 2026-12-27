import test from 'node:test'
import assert from 'node:assert/strict'
import { readAct, cat } from '../tools/rest.mjs'
import { sleeping, washing, stretching, balancing, prowl } from '../src/cat/acting.js'
import { Collection } from '../src/core/collection.js'
import { Loft } from '../src/play/loft.js'
import { Journey } from '../src/play/journey.js'
import { posePlayer, spawn, planar, movePlayer } from '../src/play/avatar.js'

const dt = 1 / 120
const profile = () => new Collection({ getItem() {}, setItem() {} })
function legal() {
  for (const { limb, solution, joints } of cat.legs) {
    function within(v, [lo, hi]) {
      assert.ok(v >= lo && v <= hi)
    }
    within(solution.elbow, limb.bend)
    within(solution.flexion, limb.wrist)
    for (let i = 0; i < 3; i++) {
      const len = joints[i].center.distanceTo(joints[i + 1].center)
      assert.ok(Math.abs(len - limb.length[i]) < 0.00001)
    }
  }
}

test('chin, tail, tongue and toes respect their contacts while sleeping or grooming', () => {
  for (const act of [sleeping, washing, stretching]) {
    for (let i = 0; i < 32; i++) {
      const t = i * 0.4141
      const hold = readAct({ t, ...act(1, t, 1) })
      legal()
      assert.ok(hold.head[0][1] > 0)
      assert.ok(hold.tail[0][1] > 0)
      assert.ok(hold.body[0][1] > -0.001)
      if (act === sleeping) assert.ok(hold.head[0][1] < 0.02)
      if (act === washing) {
        assert.ok(Math.abs(hold.clearance) < 0.006)
        assert.ok(hold.paws.shift() > 0.284)
      }
      for (const y of hold.paws) assert.ok(Math.abs(y) < 0.001)
      const mid = readAct({ t, ...act(i / 32, t, 0.8) }, true)
      assert.ok(mid.paws.filter((y) => y < 0.002).length >= 2)
      legal()
    }
  }
})
test('rest sequence stays in place, responding to the first tick of input through each act', () => {
  const room = new Loft(profile())
  const p = room.p
  const { x, z } = p
  const examine = [4.3, 7.83, 9.3, 14.31, 18.48, 21.349, 23.77, 25.79]
  for (let i = 0; i < 3200; i++) {
    room.step(dt)
    assert.equal(p.x, x)
    assert.equal(p.z, z)
    if (i % 5 === 0) {
      posePlayer(p, cat)
      legal()
      for (const bone of cat.bones) assert.ok(Number.isFinite(bone.center.length()))
    }
    if (examine.length && p.idle >= examine[0]) {
      assert.ok(p.showOff)
      const clone = { ...p, showOff: { ...p.showOff } }
      movePlayer(clone, room.level, { jump: true, x: 1 }, dt)
      assert.ok(clone.vy > 7.5 && clone.y > 0 && clone.vx > 0)
      for (let j = 0; j < 20; j++) {
        movePlayer(clone, room.level, { x: 1 }, dt)
        posePlayer(clone, cat)
        legal()
      }
      assert.equal(clone.showOff, null)
      examine.shift()
    }
  }
  assert.equal(examine.length, 0)
})
test('boxes stop feet, catch a top-down jump and release from every platform', () => {
  for (let id = -1; id < 4; id++) {
    const stage = id === -1 ? new Loft(profile()) : new Journey(id, profile())
    const { p, level } = stage
    for (const box of level.boxes) {
      const f = box.f ?? level.floor
      spawn(p, f)
      p.x = box.x - 1.42
      p.z = box.z
      for (let i = 0; i < 45; i++) movePlayer(p, level, { x: 1 }, dt)
      assert.ok(planar(p, box) > 1 && planar(p, box) < 1.17)
      if (id < 0) stage.step(dt, { use: true })
      else stage.marks(dt, { use: true })
      assert.equal(p.hidden, box)
      for (let i = 0; i < 121; i++) {
        movePlayer(p, level, {}, dt)
        if (i % 5 === 0) {
          posePlayer(p, cat)
          legal()
          if (i === 45) assert.ok(cat.root.position.y > box.y + 1.246)
        }
      }
      movePlayer(p, level, { use: true }, dt)
      assert.ok(!p.hidden && p.vy > 6)
      for (let i = 0; i < 120; i++) movePlayer(p, level, {}, dt)
      assert.equal(p.floor, f)
      assert.ok(planar(p, box) > 1.04)
      assert.equal(p.hidden, null)
      p.x = box.x
      p.z = box.z
      p.y = box.y + 1.32
      p.floor = null
      p.vy = -3
      for (let i = 0; i < 39; i++) movePlayer(p, level, {}, dt)
      assert.equal(p.hidden, box)
      movePlayer(p, level, { jump: true }, dt)
      assert.ok(!p.hidden && p.vy > 8)
    }
  }
})
test('clothesline brace keeps all four skinned paws planted throughout compression', () => {
  for (let n = 0; n < 21; n++) {
    const turn = n / 20
    const ride = {
      turn,
      firm: 1,
      load: Math.sin(Math.PI * turn) ** 0.905,
      push: Math.sin((turn - 0.38) * Math.PI * 1.653),
    }
    const t = n * 0.0892
    const { paws } = readAct({ t, ...balancing(ride, t) }, true)
    legal()
    for (const y of paws) assert.ok(Math.abs(y) < 0.001, `off by ${y} at ${turn}`)
  }
})
test('both lines swing, hold and release into a safe landing without steering', () => {
  for (const index of [4, 13]) {
    for (const mode of ['auto', 'hold', 'short']) {
      const events = []
      const stage = new Journey(0, profile(), (key) => events.push(key))
      const { p, level } = stage
      const wire = level.route[index]
      const next = level.route[index + 1]
      spawn(p, wire)
      p.x += 0.32
      p.z += 0.174
      const hold = mode === 'hold' ? 193 : 0
      let dip = 0,
        air = 0,
        left = 0,
        right = 0
      for (let frame = 0; frame < 500; frame++) {
        stage.step(dt, { z: frame < hold ? 1 : 0, jump: frame === 7 && mode === 'short' })
        if (frame % 6 === 0) {
          posePlayer(p, cat)
          legal()
        }
        if (p.sling) {
          assert.equal(p.floor, wire)
          assert.ok(Math.abs(p.y - wire.y - wire.line.height) < 0.00001)
          dip = Math.min(dip, wire.line.height)
          right = Math.max(right, wire.line.travel)
          left = Math.min(left, wire.line.travel)
        } else if (!p.floor) {
          air++
          if (frame < hold) assert.fail('line released despite hold input')
        } else if (p.floor === next) break
      }
      assert.equal(p.floor, next)
      assert.ok(air > 60 && air < 139)
      assert.ok(dip < -0.59 && left < -0.61 && right > 0.48)
      assert.equal(events.filter((x) => x === 'swing').length, 1)
      const arc = level.items.find((it) => it.prev === wire)
      assert.ok(arc.collected)
      for (let i = 0; i < 118; i++) movePlayer(p, level, {}, dt)
      assert.equal(p.floor, next)
    }
  }
})

test('prowl opens into a walk with three planted paws and little wrist flexion', () => {
  for (let direction = 0; direction < 2; direction++) {
    for (let j = 0; j <= 81; j++) {
      const t = j / 32,
        w = Math.min(1, Math.max(0, 1 - (t - 1.42) * 1.02))
      const report = readAct({ t, ...prowl(t, w, direction) }, true)
      legal()
      const planted = report.paws.filter((y) => Math.abs(y) < 0.001)
      assert.ok(planted.length >= (t < 1.42 ? 4 : 3))
      for (const leg of cat.legs.slice(0, 2)) assert.ok(Math.abs(leg.solution.flexion) < (13 * Math.PI) / 180)
    }
  }
})
