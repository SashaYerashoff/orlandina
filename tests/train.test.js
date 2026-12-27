import test from 'node:test'
import assert from 'node:assert/strict'
import { makeCourse, animatePlatforms, resetTrain } from '../src/play/routes.js'
import { createPlayer, spawn } from '../src/play/avatar.js'
const frame = 1 / 120
test('Carriage takes passengers in either direction and waits for them to disembark', () => {
  const level = makeCourse(3)
  const f = level.surfaces.find((s) => s.kind === 'carriage')
  const start = level.route[f.index - 1],
    end = level.route[f.index + 1]
  const p = createPlayer(start)
  function advance(n) {
    for (let j = 0; j < n; j++) animatePlatforms(level, j * frame, frame, p)
  }
  advance(30)
  assert.equal(f.z, f.origin.z)
  spawn(p, f)
  advance(90)
  assert.ok(f.z < f.origin.z)
  p.floor = null
  advance(43)
  p.floor = f
  advance(1400)
  assert.equal(f.ride, 1)
  assert.equal(f.z, f.origin.z - f.distance)
  spawn(p, end)
  advance(120)
  spawn(p, f)
  advance(750)
  assert.equal(f.ride, 0)
  assert.equal(f.z, f.origin.z)
})
test('Restoring either train station also restores the carriage next to the correct platform', () => {
  const level = makeCourse(3)
  const f = level.surfaces.find((s) => s.kind === 'carriage')
  for (const d of [1, -1, 1, 1]) {
    const p = createPlayer(level.route[f.index + d])
    resetTrain(f, p.floor.index)
    animatePlatforms(level, 0, frame, p)
    assert.equal(f.ride, d > 0 ? 1 : 0)
    assert.ok(Math.abs(f.z - p.z) < 10.3)
    assert.equal(f.dz, 0)
  }
})

import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import {
  driver,
  wheelAngle,
  crankPosition,
  mainRod,
  driverY,
  drive,
  axleHeight,
  railTop,
  coach,
  wheelY,
} from '../src/play/rail.js'

function railway(sign) {
  const sound = []
  const game = new Journey(3, new Collection(null), (name, arg) => sound.push({ name, arg }))
  const f = game.level.route[13]
  resetTrain(f, 13 - sign)
  spawn(game.p, f)
  return { game, f, sound, p: game.p }
}
test('in-place jumps stay above the same patch of roof as the train speeds up or brakes', () => {
  for (const sign of [-1, 1])
    for (const offset of [-3.491, 0.271, 3.713])
      for (const at of [31, 254, 462])
        for (const double of [false, true]) {
          const { game, p, f } = railway(sign)
          p.z += offset
          p.x = 0.73
          let rise = 0,
            flight = 0
          for (let i = 0; i < 646; i++) {
            game.step(frame, { jump: i === at || (double && i === at + 33) })
            assert.ok(Math.abs(p.z - f.z - offset) < 1e-8)
            assert.equal(p.x, 0.73)
            rise = Math.max(rise, p.y - f.y)
            if (!p.floor) flight++
          }
          assert.ok(rise > (double ? 2.45 : 1.47))
          assert.ok(flight > 78)
          assert.equal(p.floor?.index, 13)
          assert.equal(f.ride, sign > 0 ? 1 : 0)
        }
})

test('running against each rolled rim keeps the cat aboard while the coach is moving', () => {
  for (const sign of [-1, 1])
    for (const x of [-1, 0, 1])
      for (const z of [-1, 0, 1]) {
        const { game, p } = railway(sign)
        for (let i = 0; i < 540; i++) {
          game.step(frame, { x, z })
          assert.equal(p.floor?.index, 13)
        }
      }
})

test('two steam whistles and quarter turns while running the route in both directions', () => {
  for (const sign of [-1, 1]) {
    const { game, f, sound } = railway(sign)
    const gap = f.z
    let omega = 0
    for (let i = 0; i < 626; i++) {
      const angle = wheelAngle(f)
      game.step(frame, { use: i === 153 || i === 169 })
      const delta = wheelAngle(f) - angle
      assert.ok(Math.abs(driver * delta - f.dz) < 1e-12)
      omega += delta
    }
    assert.ok(Math.abs(f.z - gap - omega * driver) < 1e-9)
    assert.equal(sound.filter((q) => q.name === 'whistle').length, 2)
    assert.equal(sound.filter((q) => q.name === 'brakes').length, 1)
    assert.ok(Math.abs(sound.filter((q) => q.name === 'chuff').length - (Math.abs(omega) * 2) / Math.PI) <= 1)
  }
})
test('rigid piston rods, quartered cranks and both kinds of tyre touching the rail', () => {
  assert.ok(Math.abs(railTop - (axleHeight + driverY - driver)) < 1e-10)
  assert.ok(Math.abs(railTop - (axleHeight + wheelY - coach)) < 1e-10)
  for (let j = 0; j < 320; j++) {
    const angle = (j / 320) * Math.PI * 2
    const left = crankPosition(angle, -1),
      right = crankPosition(angle, 1)
    assert.ok(Math.abs(left.y * right.y + left.z * right.z) < 1e-10)
    for (const c of [left, right]) {
      assert.ok(Math.abs(Math.hypot(c.y, c.anchor - c.slider) - mainRod) < 1e-10)
      assert.ok(Math.abs(c.anchor - drive[1] - c.z) < 1e-10)
    }
  }
})

test('a guest whistle summons one courier and restores at most one life', () => {
  const { game, p, f, sound } = railway(1)
  game.heat = 0.611
  game.profile.data.lives = 7
  for (let k = 0; k < 910; k++) {
    game.step(frame, { use: k === 145 || k === 556 || k === 668 })
  }
  assert.ok(game.profile.data.awards.includes('contact'))
  assert.equal(game.profile.data.lives, 8)
  assert.equal(sound.filter((q) => q.name === 'ejectParcel').length, 1)
  assert.equal(sound.filter((q) => q.name === 'gift').length, 1)
  assert.equal(f.parcel.drops, 1)
  assert.equal(p.floor?.index, 13)
  assert.ok(game.heat > 0.63)
})
test('a courier never places the gift beyond the roof or at the centre of the body', () => {
  for (const sign of [-1, 1])
    for (const x of [-2.504, 0.04, 2.489])
      for (const z of [-3.881, 0, 3.876])
        for (let n = 0; n < 6; n++) {
          const { game, p, f } = railway(sign)
          p.x = x
          p.z = f.z + z
          p.yaw = (n * Math.PI) / 3
          for (let i = 0; i < 352; i++) game.step(frame, { use: i === 131 })
          const m = f.parcel
          assert.ok(m?.taken > 1.5)
          assert.equal(game.profile.data.lives, 9)
          const b = m.box
          assert.ok(Math.abs(b.x) < f.w / 2 - 0.549 && Math.abs(b.z) < f.d / 2 - 0.587)
          const near = Math.hypot(b.x - x, b.z - z)
          assert.ok(near > 0.759 && near < 1.239, 'gift separation ' + near)
        }
})
test('the parcel stays on the moving roof if the rider walks away before the toss lands', () => {
  const { game, p, f } = railway(1)
  for (let i = 0; i < 538; i++) game.step(frame, { use: i === 142, z: i > 296 && i < 369 ? 1 : 0 })
  const m = f.parcel
  assert.equal(m.drops, 3)
  assert.ok(m.taken == null)
  assert.ok(Math.abs(m.box.y - 0.012) < 1e-8)
  assert.ok(Math.abs(p.z - f.z - m.box.z) > 1.23)
  for (let i = 0; i < 116; i++) {
    game.step(frame, { z: -1 })
    if (m.taken != null) break
  }
  assert.ok(m.taken != null)
})
