import test from 'node:test'
import assert from 'node:assert/strict'
import { RakedGarden } from '../src/art/gravel.js'
import { Collection } from '../src/core/collection.js'
import { Journey } from '../src/play/journey.js'
import { posePlayer, spawn } from '../src/play/avatar.js'
import { cat } from '../tools/rest.mjs'
import { stance } from '../tools/support.mjs'
import { Vector3 } from 'three'

const dt = 1 / 120
const profile = () => new Collection({ getItem() {}, setItem() {} })
test('the paw drawing four furrows stays in the gravel from reach to release', () => {
  const tip = new Vector3()
  for (const a of [-2.841, -1.92, -0.72, 0, 0.811, 1.58, 2.4, 3.126]) {
    let press = null,
      n = 0
    const stage = new Journey(2, profile(), (k, e) => {
      if (k === 'scuff') press = e
    })
    const { p, level } = stage
    cat.root.scale.setScalar(level.catScale)
    p.t = stage.time = 3.593
    p.yaw = a
    for (let i = 0; i < 46; i++) {
      press = null
      stage.step(dt, { paw: i === 0 })
      if (!press) continue
      n++
      const y = stance(cat, p, (v) => v.y)
      const joint = cat.legs[0].joints.at(-1)
      tip.set(0, -0.091, -0.118).applyQuaternion(joint.frame).add(joint.center).applyMatrix4(cat.root.matrix)
      assert.ok(Math.hypot(tip.x - press.x, tip.z - press.z) < 0.007)
      assert.ok(Math.abs(cat.legs[0].solution.flexion) < 0.128)
      assert.ok(y.every((v) => Math.abs(v) < 0.004))
    }
    assert.ok(n >= 18)
  }
})
test('scratches stay on their own garden and the combination unlocks exactly once', () => {
  const entry = profile()
  const stage = new Journey(2, entry)
  const { level, p } = stage
  const wait = (action, n) => {
    for (let i = 0; i < n; i++) stage.step(dt, { [action]: i === 0 })
  }
  wait('paw', 60)
  assert.ok(!entry.data.awards.includes('zen'))
  spawn(p, level.route[5])
  wait('spin', 84)
  assert.ok(!entry.data.awards.includes('zen'))
  wait('paw', 80)
  wait('spin', 84)
  assert.equal(entry.data.awards.filter((k) => k === 'zen').length, 1)
})
test('moving out of a scratch and swatting across an edge do not carve thin air', () => {
  const stage = new Journey(2, profile())
  const p = stage.p
  stage.step(dt, { paw: true })
  assert.ok(p.scrape)
  stage.step(dt, { jump: true })
  assert.ok(!p.scrape && !p.floor)
  for (let i = 0; i < 123; i++) stage.step(dt, {})
  p.z = p.floor.z - p.floor.d * 0.5 + 0.48
  stage.step(dt, { paw: true })
  assert.equal(p.scrape, null)
})
test('impressions accumulate, clip to the garden bounds and leave prior prints intact', () => {
  const f = { w: 7.6, d: 8.9, x: 0, z: 0, index: 0 }
  const r = new RakedGarden(f)
  assert.ok(r.field.every((v) => v === 128))
  r.mark(0, 0, 1.17)
  const count = r.field.filter((v) => v !== 128).length
  assert.ok(count > 160)
  assert.ok(r.field.some((v) => v < 52) && r.field.some((v) => v > 158))
  r.mark(f.w / 2 + 0.011, f.d / 2 + 0.023, 0.331)
  assert.ok(r.field.filter((v) => v !== 128).length > count)
  const first = r.field.slice()
  for (let n = 0; n < 40; n++) r.twirl(-1.72, 1.5, n * 0.27)
  assert.ok(first.every((v, i) => v === 128 || r.field[i] === v))
  r.texture.dispose()
})
