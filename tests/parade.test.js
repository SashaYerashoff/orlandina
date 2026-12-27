import test from 'node:test'
import assert from 'node:assert/strict'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { spawn, planar } from '../src/play/avatar.js'
import { SECOND, GRAVITY } from '../src/play/motion.js'
import { mallet } from '../src/play/parade.js'
import { misfit } from '../src/creatures/toys.js'
import { Group, Matrix4, Vector3 } from 'three'
const dt = 1 / 120

function position(index) {
  const acts = []
  const run = new Journey(3, new Collection(null), (n) => acts.push(n))
  const { p, level } = run,
    e = level.foes.find((v) => v.f.index === index)
  const f = e.f
  spawn(p, f)
  p.z += index === 14 ? 1.702 : 1.829
  p.x += 0.216
  p.invuln = 0
  return { run, p, e, f, acts }
}

test('the impact point is between the rubber blocks, both ends reach deck level', () => {
  const toy = misfit(new Group(), false)
  const arm = toy.root.getObjectByName('Mallet')
  const v = new Vector3()
  const matrix = new Matrix4()
  let count = 0
  for (const x of [-0.897, -0.551, 0.108, 0.216, 0.33])
    for (const z of [0.859, 1.215, 1.39, 1.702]) {
      const { e, f, p, run } = position(14)
      p.x = f.x + x
      p.z = f.z + z
      p.invuln = 1
      for (let i = 0; i < 51; i++) run.step(dt, {})
      const q = e.mallet
      if (!q?.struck) continue
      count++
      toy.root.position.set(e.x, e.y, e.z)
      toy.root.rotation.y = e.turn
      toy.root.scale.setScalar(1.04)
      toy.pose(e.phase + run.time, e)
      toy.root.updateMatrixWorld(true)
      const center = v.set(mallet.x - 0.261, 0, mallet.length).applyMatrix4(arm.matrixWorld)
      assert.ok(planar(q, center) < 0.00001)
      let low = 1,
        hits = 0
      arm.traverse((node) => {
        if (!node.isInstancedMesh) return
        const a = node.geometry.attributes.position
        for (let j = 0; j < node.count; j++) {
          node.getMatrixAt(j, matrix)
          matrix.premultiply(node.matrixWorld)
          let bottom = 1
          for (let k = 0; k < a.count; k++) {
            v.fromBufferAttribute(a, k).applyMatrix4(matrix)
            bottom = Math.min(bottom, v.y - e.y)
          }
          if (bottom < 0.002) hits++
          low = Math.min(low, bottom)
        }
      })
      assert.ok(low >= -0.0001)
      assert.equal(hits, 2)
    }
  assert.ok(count >= 14, count)
})
test('using the springboard grants a jump and a full takeoff pose with no damage', () => {
  const { run, acts, p } = position(14)
  for (let j = 0; j < 64; j++) run.step(dt, {})
  assert.ok(p.jumpArc)
  assert.ok(p.vy > 3.1)
  assert.equal(p.remaining, 1)
  run.step(dt, { jump: true })
  assert.equal(p.remaining, 0)
  assert.equal(p.vy, SECOND - GRAVITY * dt)
  assert.ok(acts.includes('double'))
  assert.ok(!acts.includes('hurt'))
  assert.equal(acts.filter((a) => a === 'rubber').length, 1)
  assert.equal(acts.filter((a) => a === 'boing').length, 1)
})
test('on both snow and conveyor a marked somersault commits to the original target', () => {
  for (const index of [5, 20]) {
    const { run, e, p, f, acts } = position(index)
    run.step(dt, {})
    const landing = { ...e.trick }
    for (let j = 0; j < 137; j++) {
      run.step(dt, { x: j < 40 ? -1 : 0 })
      assert.equal(e.trick.x, landing.x)
      assert.equal(e.trick.z, landing.z)
      if (j === 92) assert.ok(Math.abs(e.flip - Math.PI) < 0.18 && e.y > f.y + 1.236)
    }
    assert.equal(p.floor, f)
    assert.ok(planar(e, landing) < 0.001)
    assert.equal(e.y, f.y)
    assert.equal(acts.filter((a) => a === 'heelDrop').length, 1)
    assert.ok(!acts.includes('hurt'))
  }
})
test('spinning during the somersault stops the landing effect', () => {
  const { run, e, acts } = position(5)
  for (let j = 0; j < 160; j++) run.step(dt, { spin: j === 87 })
  assert.ok(e.dead)
  assert.ok(!acts.includes('heelDrop') && !acts.includes('hurt'))
})
