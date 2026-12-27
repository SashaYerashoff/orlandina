import test from 'node:test'
import assert from 'node:assert/strict'
import { stoneTest } from '../tools/stoneTest.mjs'

test('the padded paw reaches the second stone as it leaves the stack', () => {
  for (const i of [0, 5, 14])
    for (let n = 0; n < 10; n++) {
      const yaw = (i === 5 ? -1 : 1) * (0.081 + Math.PI * 0.096 * n)
      const { gap, wrist } = stoneTest(i, yaw, [1.199, 1.261, 1.319][n % 3])
      assert.ok(Math.abs(gap) < 0.009)
      assert.ok(Math.abs(wrist) < 10)
    }
})
test('toppled pebbles come to rest or sink after a single splash', () => {
  let submerged = 0
  for (const action of ['paw', 'dash', 'spin'])
    for (const i of [0, 5, 14])
      for (let n = 0; n < 10; n++) {
        const yaw = (i === 5 ? -1 : 1) * (0.081 + Math.PI * 0.096 * n)
        const { overlap, unresolved, fell, plop, rocks } = stoneTest(
          i,
          yaw,
          [1.199, 1.261, 1.319][n % 3],
          action,
        )
        assert.equal(unresolved, 0)
        assert.ok(overlap < 0.011)
        assert.equal(fell, plop)
        assert.ok(rocks.every((r) => (r.dropped ? r.wet && r.hidden : r.h === r.y)))
        submerged += fell
      }
  assert.ok(submerged > 10)
})
