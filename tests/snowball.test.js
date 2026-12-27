import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Euler } from 'three'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { spawn } from '../src/play/avatar.js'
import { windmill, mitten, snowScale } from '../src/play/snowball.js'
import { inspectSnow } from '../tools/volley.mjs'

const dt = 1 / 120
function setup() {
  const events = []
  const run = new Journey(3, new Collection(null), (n) => events.push(n))
  const { p, level } = run,
    e = level.foes[0]
  spawn(p, e.f)
  p.invuln = 0
  p.z += 1.316
  p.x -= 1.109
  p.yaw = -0.719
  return { events, run, e, p }
}

test('the ball starts at the pivot of the animated mitten throughout the windup', () => {
  const { run, e } = setup()
  for (let n = 0; n < 68; n++) {
    run.step(dt, {})
    const [x, z] = windmill(run.time, e)
    const v = new Vector3(0.611, 0.524, 0.274)
      .applyEuler(new Euler(x, 0, z))
      .add(new Vector3(0.296, 0.715, 0.044))
      .multiplyScalar(snowScale)
      .applyEuler(new Euler(0, e.turn, 0))
      .add(e)
    assert.ok(v.distanceTo(mitten(run.time, e)) < 1e-8)
    assert.ok(v.distanceTo(e.pitch.ball) < 1e-8)
  }
})
test('running and standing snow volleys reverse only at the deformed toes', () => {
  for (const f of [1, 11])
    for (const run of [false, true])
      for (const delay of [0, 1.936, 3.717]) {
        const s = f === 1 ? 1 : -1
        for (const yaw of [-s * 0.719, 0]) {
          const { hit, closestFace, closestPaw } = inspectSnow({ at: 100, x: -s * 1.109, f, run, yaw, delay })
          assert.ok(hit && hit.j >= 113)
          assert.ok(Math.abs(hit.toes) < 0.002)
          assert.ok(closestPaw > -0.003)
          assert.ok(closestFace > 0.023)
          assert.ok(Math.abs(hit.wrist) < 7)
          assert.ok(hit.elbow > 75 && hit.elbow < 101)
        }
      }
})
test('a parry bursts once on the thrower, awards once and does not hurt the cat', () => {
  for (const button of ['paw', 'spin']) {
    const { events, run, e } = setup()
    for (let n = 0; n < 248; n++) run.step(dt, { [button]: n === 104 })
    assert.ok(e.dead)
    assert.ok(run.profile.data.awards.includes('snowball'))
    for (const key of ['lob', 'snowReturn', 'snowBurst', 'defeat'])
      assert.equal(events.filter((x) => x === key).length, 1)
    assert.ok(!events.includes('snowHit'))
    assert.equal(run.profile.data.lives, 9)
  }
})
test('a miss costs warmth, a jump or change of shelf costs nothing', () => {
  for (const action of ['jump', 'home', 'stay']) {
    const { events, run, p } = setup()
    let lowest = 1
    for (let n = 0; n < 215; n++) {
      if (action === 'home' && n === 104) spawn(p, run.level.route[0])
      run.step(dt, { jump: action === 'jump' && n === 110 })
      lowest = Math.min(lowest, run.heat)
    }
    assert.equal(events.filter((x) => x === 'snowBurst').length, 1)
    assert.equal(events.includes('snowHit'), action === 'stay')
    assert.ok(action === 'stay' ? lowest < 0.79 : lowest > 0.85)
    assert.equal(run.profile.data.lives, 9)
  }
})
