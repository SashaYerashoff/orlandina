import test from 'node:test'
import assert from 'node:assert/strict'
import { makeCourse, animatePlatforms } from '../src/play/routes.js'
import { floorAt, gradeZ } from '../src/play/contour.js'
import { boardingPoint, downhill, downhillGrade, lineAt } from '../src/play/downhill.js'
import { createPlayer, movePlayer } from '../src/play/avatar.js'
import { rideStudy } from '../tools/sledge.mjs'

const dt = 1 / 120
test('all four paw pads sit flush on the planks through the slalom, braking and steering to each side', () => {
  let contacts = 0
  for (let mode = 0; mode < 5; mode++) {
    const s = rideStudy(mode)
    assert.ok(s.n > 1280)
    assert.ok(s.low > 0.11)
    assert.ok(s.elbow < 110 && s.flex < 5)
    assert.ok(s.hi < 0.00001 && s.lo > -0.00001)
    assert.ok(s.speed > 12 && s.lean > 0.41)
    if (mode === 1) assert.ok(s.brake > 0.95)
    contacts += s.n
  }
  assert.ok(contacts > 8500)
})

test('height, slope and seat tangent agree, including both ends of the launch ramp', () => {
  const f = makeCourse(3).route[7]
  for (let j = 0; j <= 1000; j++) {
    const z = f.z + f.d * (j / 1000 - 0.5)
    const d = 0.00001
    const grad = (downhill(f, z - f.z + d) - downhill(f, z - f.z - d)) / (2 * d)
    assert.ok(Math.abs(downhillGrade(f, z) - grad) < 0.000001)
    assert.equal(gradeZ(f, z), downhillGrade(f, z))
  }
})

function trip(offset, x, hop, doubled = false) {
  const level = makeCourse(3)
  const [start, f, end] = level.route.slice(6, 9)
  const p = createPlayer(start)
  p.x += offset
  const point = boardingPoint(f)
  let now = 0,
    touch = 0,
    hops = 0,
    doubles = 0,
    ride = 0,
    up = 0,
    fall = 0,
    approach = 0
  const event = (name) => {
    if (name === 'board') touch++
    if (name === 'double') doubles++
  }
  for (let i = 0; i < 925; i++) {
    const sign =
      p.lastGround === start
        ? { z: -1, jump: p.floor && p.z - start.z < -2.355 }
        : p.ride
          ? { x, spin: ride % 97 === 0, jump: hop === ride || (doubled && hop + 44 === ride) }
          : {}
    if (p.ride) ride++
    const before = f.toboggan ?? point
    const { x: ox, z: oz } = before
    now += dt
    animatePlatforms(level, now, dt, p)
    movePlayer(p, level, sign, dt, event)
    if (p.ride) {
      const v = f.toboggan
      const step = Math.hypot(v.x - ox, v.z - oz)
      if (!hops) approach = step
      assert.ok(
        step < 0.184,
        'sled displacement in one tick ' + JSON.stringify({ offset, x, hop, doubled, step, hops }),
      )
      assert.equal(v.x, p.x)
      assert.equal(v.z, p.z)
      assert.equal(v.y, floorAt(f, v.x, v.z))
      assert.ok(Math.abs(p.x - lineAt(f, v.z)) < f.w * 0.5 - 0.786)
      if (p.floor) assert.equal(v.y, p.y)
      else {
        up = Math.max(up, p.y - v.y)
        if (p.vy < 0) fall++
      }
      hops++
    }
    if (p.floor === end) break
  }
  assert.equal(
    p.floor?.index,
    8,
    'dismount ' + JSON.stringify({ offset, x, hop, doubled, ride, up, fall, touch, doubles }),
  )
  assert.ok(approach < 0.156)
  assert.ok(hops > 310)
  assert.equal(doubles, Number(doubled))
  return { up, touch, fall }
}

test('the sled catches a running jump, then reaches the cabin without further input', () => {
  for (const offset of [-1.17, 0, 1.17])
    for (const x of [-1, 0, 1]) {
      const { touch } = trip(offset, x, -2)
      assert.equal(touch, 1)
    }
})
test('continuous sled travel through single and double jumps and on the lip', () => {
  for (const x of [-1, 0, 1]) {
    for (const doubled of [true, false]) {
      const { up, touch, fall } = trip(0, x, 85, doubled)
      assert.ok(up > (doubled ? 2.75 : 1.55))
      assert.ok(fall > 31)
      assert.equal(touch, 2)
    }
    for (const jump of [297, 326, 350, 380, 406]) trip(0, x, jump)
  }
})
