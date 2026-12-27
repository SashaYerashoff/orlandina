import test from 'node:test'
import assert from 'node:assert/strict'
import { inspectVase } from '../tools/contact.mjs'
import { tipPose, profile } from '../src/play/earthenware.js'
import { Collection } from '../src/core/collection.js'
import { Journey } from '../src/play/journey.js'

test('the actual paw mesh reaches the glaze at first tilt, with the nose clear and the wrist nearly straight', () => {
  for (const [index, side, gap] of [
    [0, 1, 1.1],
    [0, -1, 1.448],
    [14, 1, 1.4],
    [23, 1, 1.471],
  ]) {
    const results = inspectVase(index, side, gap)
    const touch = results.find((sample) => sample.age === 0)
    assert.ok(touch)
    assert.ok(Math.abs(touch.toes) < 0.002, 'separation ' + touch.toes)
    assert.ok(Math.abs(touch.wrist) < 15)
    assert.ok(touch.elbow > 14)
    for (const frame of results) {
      assert.ok(frame.chin >= 0, 'head overlaps by ' + -frame.chin)
      assert.ok(frame.toes > -0.0061)
    }
  }
})

test('the foot of the amphora stays on the stone until the belly lands', () => {
  for (const size of [1.034, 1.119]) {
    const m = { size, toss: { dx: 0.6, dz: 0.8, duration: 0.428 } }
    for (let i = 0; i <= 100; i++) {
      const { y, angle } = tipPose(m, (i / 100) * m.toss.duration)
      const h = profile.map(([r, v]) => y + size * (Math.cos(angle) * v - Math.sin(angle) * r))
      assert.ok(Math.abs(Math.min(...h)) < 1e-6)
      const belly = Math.min(...h.slice(3))
      if (i < 100) assert.ok(belly > 0)
      else assert.ok(Math.abs(belly) < 1e-6)
    }
  }
})
test('swiping once gives one clink and one crash, the pot is optional and costs no parts', () => {
  const emitted = []
  const game = new Journey(1, new Collection({ setItem() {} }), (tag) => emitted.push(tag))
  const jug = game.level.markers.find((m) => m.type === 'amphora')
  const { p } = game
  p.x = jug.x + 1.414
  p.z = jug.z
  p.yaw = Math.PI / 2
  game.step(1 / 120, {})
  assert.equal(game.prompt?.m, jug)
  for (let i = 0; i < 241; i++) game.step(1 / 120, { paw: true })
  assert.equal(emitted.filter((t) => t === 'wobble').length, 1)
  assert.equal(emitted.filter((t) => t === 'pottery').length, 1)
  assert.equal(jug.toss.shattered, true)
  assert.equal(game.profile.total, 0)
  assert.equal(game.profile.data.lives, 9)
})
