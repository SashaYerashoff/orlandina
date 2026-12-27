import test from 'node:test'
import assert from 'node:assert/strict'
import { makeCourse, animatePlatforms, contains } from '../src/play/routes.js'
import { cordLength } from '../src/play/contour.js'
import { createPlayer, movePlayer } from '../src/play/avatar.js'

test('all four hitches stay on tensioned cords, carrying a standing cat through four complete swings', () => {
  const level = makeCourse(2),
    dt = 1 / 120
  for (const f of level.route.filter((f) => f.kind === 'bamboo' && f.tags.includes('moveX'))) {
    const p = createPlayer(f),
      x = 0.713,
      z = -0.554
    p.x += x
    p.z += z
    for (let i = 0; i < 2160; i++) {
      animatePlatforms(level, i * dt, dt, p)
      movePlayer(p, level, {}, dt)
      assert.equal(p.floor, f)
      assert.ok(contains(f, p.x, p.z))
      assert.ok(Math.abs(p.x - f.x - x) < 1e-10)
      assert.ok(Math.abs(p.z - f.z - z) < 1e-10)
      assert.ok(Math.abs(p.y - f.y) < 1e-10)
      const length = Math.hypot(f.x - f.origin.x, f.origin.y + cordLength - f.y)
      assert.ok(Math.abs(length - cordLength) < 1e-10)
      assert.ok(Math.abs(f.x - f.origin.x - cordLength * Math.sin(f.swingAngle)) < 1e-10)
      assert.ok(f.y >= f.origin.y && f.y < f.origin.y + 0.102)
    }
  }
})
