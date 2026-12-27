import test from 'node:test'
import assert from 'node:assert/strict'
import { leapTest } from '../tools/bounds.mjs'

for (const mode of ['up', 'run', 'short', 'double', 'late', 'stop']) {
  test('landing rolls forward from the leading paw — ' + mode, () => {
    const frames = leapTest(mode, (p, cat, frame) => {
      for (const [j, l] of cat.legs.entries()) {
        for (let u = 0; u < 3; u++) {
          assert.ok(
            Math.abs(l.joints[u].center.distanceTo(l.joints[u + 1].center) - l.limb.length[u]) < 0.0001,
          )
        }
        const { carpus, speed, gap } = frame.foot[j]
        assert.ok(gap > -0.0023, 'minimum clearance ' + gap + ' at ' + frame.i)
        assert.ok(speed < 0.133, 'local foot displacement ' + speed + ' at ' + frame.i)
        if (j < 2) assert.ok(carpus >= -48 && carpus <= 10.01)
      }
    })
    const first = frames.find((f) => f.hit)
    const { i, lead, foot } = first
    const j = lead === 1 ? 0 : 1
    assert.ok(Math.abs(foot[j].gap) < 0.001)
    assert.ok(foot[1 - j].gap > 0.012)
    assert.ok(foot[2].gap > 0.054 && foot[3].gap > 0.054)
    const steady = frames.find((f) => f.i === i + 9)
    assert.ok(Math.min(steady.foot[2].gap, steady.foot[3].gap) < 0.002)
    if (mode === 'run') {
      const top = frames.reduce((a, b) => (a.y > b.y ? a : b))
      assert.ok(top.foot[j].z < -1.462)
      assert.ok(top.foot[3 - j].z > 1.24)
    }
  })
}
