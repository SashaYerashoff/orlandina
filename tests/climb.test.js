import test from 'node:test'
import assert from 'node:assert/strict'
import { climbTest, launchStudy } from '../tools/climb.mjs'
import { platform } from '../src/play/routes.js'
import { createPlayer, movePlayer } from '../src/play/avatar.js'

function plant(s) {
  assert.equal(s.landed, true)
  assert.equal(s.frames, 65)
  assert.equal(s.clips, 0)
  assert.ok(s.planted > 69)
  assert.equal(s.inside, s.planted)
  assert.deepEqual(s.events, ['grip', 'step', 'touchdown'])
  assert.ok(s.wrist < 16)
  assert.ok(s.minBend >= 8 - 0.0001 && s.maxBend <= 137 + 0.0001)
  assert.ok(s.slide < 0.00001 && s.gap < 0.00043 && s.miss < 0.00001)
}
test('a moving tram, a lift, a floating leaf, a ribbed slope and a curved bridge retain paw contact', () => {
  for (const [kind, tags] of [
    ['tram', 'moveX'],
    ['stone', 'moveY'],
    ['lily', 'float'],
    ['tile', 'slide'],
    ['bridge', ''],
    ['snow', ''],
  ]) {
    const f = platform(0, kind, 0, 0, -3, 8, 6, tags)
    plant(climbTest({ f }))
  }
})
test('real toe geometry clears the vertical face from high to low catches, including corners', () => {
  for (const depth of [-0.077, 0.09, 0.26, 0.45, 0.58, 0.699]) {
    plant(climbTest({ z: 0.397, depth, phase: 0.81 }))
    plant(climbTest({ z: 0.286, depth, phase: 0.314 }))
  }
  for (const s of [-1, 1]) plant(climbTest({ x: s * 4.312, z: 0.317, side: 0.713 * s }))
})
test('ten short running jumps off the first roof anticipate the ledge without a sudden elbow reversal', () => {
  for (let z = -1.1; z > -1.6; z -= 0.051) {
    const s = launchStudy(z)
    assert.equal(s.grip, true)
    assert.equal(s.last, 1)
    assert.ok(s.wrist < 14 && s.turn < 11)
    assert.ok(s.low > -0.0002 && s.jump < 0.105)
  }
})
test('a jump pressed in the second half of a pull-up carries through to the next takeoff', () => {
  const f = platform(0, 'deck', 0, 0, -3, 8, 6)
  const level = { surfaces: [f], catScale: 0.605, bounds: { minX: -9, maxX: 9, minZ: -12, maxZ: 12 } }
  const p = createPlayer(f),
    events = []
  Object.assign(p, {
    z: 0.398,
    y: -0.39,
    vy: -2.2,
    vz: -4.41,
    airAmount: 1,
    moveAmount: 5.511,
    floor: null,
    yaw: 0,
    phase: 0.81,
  })
  for (let i = 0; i < 78; i++)
    movePlayer(p, level, { jump: i === 41, z: -1 }, 1 / 120, (msg) => events.push(msg))
  assert.deepEqual(
    events.filter((x) => x !== 'step'),
    ['grip', 'touchdown', 'jump'],
  )
  assert.equal(p.hang, null)
  assert.equal(p.floor, null)
  assert.ok(p.y > 0.49 && p.vy > 5)
})
