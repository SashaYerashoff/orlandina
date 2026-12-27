import test from 'node:test'
import assert from 'node:assert/strict'
import { rideRoof } from '../tools/slope.mjs'
import { movePlayer, createPlayer } from '../src/play/avatar.js'
import { makeCourse, launchShape } from '../src/play/routes.js'
import { floorAt } from '../src/play/contour.js'

test('all four pads ride the tile ridges without a sharp bend at either front wrist', () => {
  let touches = 0
  for (const i of [9, 20])
    for (const x of [-0.029, 0.146, 0.271])
      for (const d of [0, 0.45, 0.98]) {
        const { n, slip, hi, lo, flex } = rideRoof(i, x, d)
        assert.ok(slip > 82)
        assert.equal(n, 4 * slip)
        assert.ok(Math.max(Math.abs(hi), Math.abs(lo)) < 0.00057)
        assert.ok(flex < 8.6)
        touches += n
      }
  assert.ok(touches > 6200)
})

test('jump and brake override a slide; walking on the level tiled platform works normally', () => {
  const level = makeCourse(2),
    dt = 1 / 120
  for (const i of [9, 10, 20]) {
    const f = level.route[i]
    for (const action of ['jump', 'stop']) {
      const p = createPlayer(f)
      for (let j = 0; j < 39; j++) movePlayer(p, level, {}, dt)
      assert.equal(p.floor, f)
      assert.equal(p.skid > 0.91, i !== 10)
      if (action === 'jump') {
        movePlayer(p, level, { jump: true }, dt)
        assert.equal(p.floor, null)
        assert.ok(p.vy > 8)
        assert.equal(p.skid, 0)
      } else {
        for (let j = 0; j < 71; j++) movePlayer(p, level, { z: 0.57 }, dt)
        assert.equal(p.floor, f)
        assert.ok(p.vz > 2.91)
        assert.ok(p.skid < 0.002)
      }
    }
  }
})

test('the last updraft intersects the roof at the intended depth on the slope', () => {
  const { route } = makeCourse(2),
    f = route[19],
    next = route[20],
    z = next.z + next.d / 2 - 1.93
  for (const d of [-0.79, 0.661, 0.98]) {
    const flight = launchShape(f, next, f.z + d)
    assert.ok(Math.abs(flight.height(z) - floorAt(next, next.x, z)) < 1e-8)
  }
})
