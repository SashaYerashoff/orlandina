import test from 'node:test'
import assert from 'node:assert/strict'
import { footprint } from '../tools/support.mjs'
import { makeCourse } from '../src/play/routes.js'
import { createPlayer, posePlayer, movePlayer } from '../src/play/avatar.js'
import { floorAt, padStep } from '../src/play/contour.js'
import { cat } from '../tools/rest.mjs'

test('front and rear toe pads follow the arch and a tilted lily through the entire stride', () => {
  let n = 0
  for (const index of [1, 4, 17])
    for (const speed of [0, 2.1, 5.55, 9]) {
      const stats = footprint(index, speed, 110)
      n += stats.n
      assert.ok(stats.carpus < 5)
      assert.ok(stats.min > -0.0008 && stats.max < 0.0008, JSON.stringify(stats))
    }
  assert.ok(n > 3300)
})
test('on takeoff the spine continuously leaves the slope instead of snapping upright', () => {
  const level = makeCourse(2),
    f = level.route[4],
    p = createPlayer(f)
  p.z = f.z + f.d * 0.36
  p.y = floorAt(f, p.x, p.z)
  posePlayer(p, cat)
  let a = cat.root.rotation.x
  assert.ok(a > 0.17)
  for (let i = 0; i < 60; i++) {
    movePlayer(p, level, { jump: !i }, 1 / 120)
    assert.equal(p.floor, null)
    posePlayer(p, cat)
    const b = cat.root.rotation.x
    assert.ok(b < a && b >= 0 && a - b < 0.046)
    a = b
  }
  assert.ok(a < 0.001)
})
test('a lily depresses on impact, lists to the occupied side and recovers after departure', () => {
  const level = makeCourse(2),
    f = level.route[3],
    p = createPlayer(f)
  p.x += 1.161
  p.z -= 0.77
  let deepest = 0
  for (let i = 0; i < 241; i++) {
    p.t = i / 120
    padStep(f, p, p.t, 1 / 120)
    deepest = Math.max(deepest, f.sink)
    assert.ok(floorAt(f, p.x, p.z) > -0.133)
  }
  assert.ok(deepest > f.sink && f.sink > 0.05)
  assert.ok(f.tiltX < 0 && f.tiltZ > 0)
  p.floor = null
  for (let i = 241; i < 430; i++) padStep(f, p, i / 120, 1 / 120)
  assert.ok(Math.abs(f.sink) < 0.0002)
})
