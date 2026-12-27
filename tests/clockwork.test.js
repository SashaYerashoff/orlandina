import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { spawn, planar } from '../src/play/avatar.js'
import { iceDistance } from '../src/play/lakes.js'
import { shoes, stepShoes } from '../src/creatures/hooves.js'

const dt = 1 / 120
function trial(index) {
  const acts = []
  const run = new Journey(3, new Collection(null), (n) => acts.push(n))
  const { p, level } = run,
    e = level.foes.find((v) => v.f.index === index)
  const f = e.f
  spawn(p, f)
  p.z += 2.265
  p.x -= 0.524
  p.invuln = 0
  return { run, p, e, f, acts }
}
test('a reindeer signals before moving and stops before the antlers go through a stationary cat', () => {
  for (const index of [9, 15]) {
    const { e, run, p, acts } = trial(index)
    run.step(dt, {})
    const start = { x: e.x, z: e.z }
    for (let i = 0; i < 75; i++) {
      run.step(dt, {})
      assert.equal(planar(start, e), 0)
    }
    assert.ok(e.brace > 0.96)
    assert.equal(acts.filter((a) => a === 'ratchet').length, 1)
    for (let i = 0; i < 127; i++) {
      run.step(dt, {})
      assert.ok(planar(e, p) > 1.398)
    }
    assert.equal(acts.filter((a) => a === 'hurt').length, 1)
    assert.equal(acts.filter((a) => a === 'skitter').length, 1)
  }
})
test('sidestepping the arrow or spinning into a lowered muzzle is safe', () => {
  for (const index of [9, 15])
    for (const action of ['sidestep', 'spin']) {
      const { run, e, p, acts } = trial(index)
      for (let j = 0; j < 202; j++) {
        const x = action === 'sidestep' && j > 13 && j < 58 ? (index === 9 ? -1 : 1) : 0
        run.step(dt, { x, spin: action === 'spin' && j === (index === 9 ? 86 : 104) })
      }
      assert.equal(e.dead, action === 'spin')
      assert.ok(!acts.includes('hurt'))
      assert.equal(p.floor?.index, index)
    }
})
test('the articulated feet stay above ground on ice and snow through braking', () => {
  const root = new Group()
  const legs = shoes(root)
  const v = new Vector3()
  for (const index of [9, 15]) {
    const { e, p, run, f } = trial(index)
    run.step(dt, {})
    spawn(p, run.level.route[0])
    let skids = 0
    for (let j = 0; j < 361; j++) {
      run.step(dt, {})
      if (e.brake > 0.6 && !e.gallop) skids++
      const height =
        0.534 +
        0.019 * e.gallop * Math.cos((e.distance / 0.819) * 4 * Math.PI) -
        0.058 * e.brace +
        0.027 * e.brake
      stepShoes(legs, e, height)
      root.position.set(e.x, 0, e.z)
      root.rotation.y = e.turn
      root.updateMatrixWorld(true)
      let stance = 0
      for (const { foot } of legs) {
        const a = foot.geometry.attributes.position
        let low = 1
        for (let i = 0; i < a.count; i++) {
          v.fromBufferAttribute(a, i).applyMatrix4(foot.matrixWorld)
          low = Math.min(low, v.y)
        }
        assert.ok(low >= -0.001, low)
        if (low < 0.001) stance++
        foot.getWorldPosition(v)
        assert.ok(
          f.kind === 'ice' ? iceDistance(f, v.x, v.z) < -0.186 : Math.abs(v.z - f.z) < f.d / 2 - 0.186,
        )
      }
      assert.ok(stance >= 2)
    }
    if (f.kind === 'ice') assert.ok(skids > 18)
  }
})
