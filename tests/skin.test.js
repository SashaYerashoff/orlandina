import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { CatRig } from '../src/cat/rig.js'
import { makeSkinGeometry } from '../src/cat/skin.js'

const buf = readFileSync(new URL('../public/art/orlandina.skin', import.meta.url))
const geo = makeSkinGeometry(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))
const cat = new CatRig(geo)
const pos = new Vector3()
test('the entire skin has normalized valid weights', () => {
  const { skinIndex, skinWeight, position } = geo.attributes
  assert.ok(position.count > 12000)
  for (let i = 0; i < position.count; i++) {
    let total = 0
    for (let b = 0; b < 4; b++) {
      const index = skinIndex.array[4 * i + b],
        v = skinWeight.array[4 * i + b]
      assert.ok(index >= 0 && index < cat.bones.length && v >= 0 && v <= 1)
      total += v
    }
    assert.ok(Math.abs(total - 1) < 0.00001)
  }
})
test('actual toe vertices stay on the floor, lengths of all leg bones remain constant', () => {
  const paws = cat.legs.map((l) => {
    const out = []
    for (let i = 0; i < geo.attributes.position.count; i++) {
      pos.fromBufferAttribute(geo.attributes.position, i)
      if (pos.y < 0.05 && Math.sign(pos.x) === l.s && pos.z < 0 === l.limb.front) out.push(i)
    }
    assert.ok(out.length > 10)
    return out
  })
  for (const s of [
    {},
    { speed: 2.1 },
    { speed: 5 },
    { speed: 9 },
    { crouch: 1 },
    { paw: 1, swing: 1 },
    { vY: 9, air: 1 },
  ]) {
    for (let i = 0; i < 60; i++) {
      const phase = i / 60
      cat.pose({ ...s, phase, t: phase * 2 })
      cat.root.updateMatrixWorld(true)
      cat.skeleton.update()
      for (const [j, l] of cat.legs.entries()) {
        for (let k = 0; k < 3; k++) {
          const length = l.joints[k].center.distanceTo(l.joints[k + 1].center)
          assert.ok(Math.abs(length - l.limb.length[k]) < 1e-5)
        }
        if (s.air || l.step.swing > 0.002 || (s.paw && j === 0)) continue
        let min = 10
        for (const idx of paws[j]) min = Math.min(min, cat.skin.getVertexPosition(idx, pos).y)
        assert.ok(Math.abs(min) < 0.001, 'toe offset ' + min)
      }
    }
  }
})

import { BUMP, RELEASE, SWIPE, SCALE, actorPose, approach, source } from '../src/smash/performance.js'
import { fallPlan } from '../src/smash/plan.js'
test('the actual paw pad pushes the edge while the wrist stays nearly straight', () => {
  const pads = []
  for (let i = 0; i < geo.attributes.position.count; i++) {
    pos.fromBufferAttribute(geo.attributes.position, i)
    if (pos.y < 0.136 && pos.x > 0 && pos.z < 0) pads.push(i)
  }
  for (const id of [1, 'all']) {
    const plan = fallPlan(id)
    for (const k of [0, 1, 2, 3]) {
      const last = k === 3
      const begin = last ? SWIPE : BUMP,
        end = last ? RELEASE : 1.168
      let prev = source(plan, k)
      for (let i = 0; i <= 24; i++) {
        const t = begin + ((end - begin) * i) / 24
        const p = approach(plan, k, t, 0.271, i * 0.07)
        actorPose(cat, p)
        cat.root.updateMatrixWorld(true)
        cat.skeleton.update()
        const { flexion, elbow } = cat.legs[0].solution
        assert.ok(Math.abs(flexion) < 0.171)
        assert.ok(elbow > 0.56 && elbow < 2.1)
        let reach = -Infinity
        for (const j of pads) {
          cat.skin.getVertexPosition(j, pos)
          reach = Math.max(reach, p.x - pos.z * SCALE)
          assert.ok(pos.y > -0.002)
        }
        assert.ok(Math.abs(reach - (p.line - 0.5 * plan.side)) < 0.007)
        assert.ok(p.line >= prev)
        prev = p.line
      }
      assert.ok(Math.abs(prev - source(plan, k + 1)) < 0.00001)
    }
  }
})
import { readings } from '../tools/tablePaw.mjs'
test('the cover stands on three planted paws and brushes the moving stud without intersecting the toy', () => {
  let touches = 0
  for (let j = 0; j < 612; j++) {
    const row = readings(j / 60 - 2.486)
    for (const k of [0, 2, 3]) assert.ok(Math.abs(row.ys[k]) < 0.001)
    assert.ok(row.ys[1] > -0.001)
    assert.ok(row.gap > -0.001)
    if (row.touch) {
      touches++
      assert.ok(row.d < 0.001)
      assert.ok(Math.abs(row.flex) < 5)
      assert.ok(row.elbow > 57 && row.elbow < 110)
    }
  }
  assert.ok(touches > 192)
})

import { edgeTest } from '../tools/edge.mjs'
test('after the final push, planted pads stay on the timber and the left wrist clears the lip', () => {
  for (const id of [0, 'all']) {
    const m = edgeTest(id)
    assert.ok(m.contacts > 1480 && m.slide < 0.00002)
    assert.ok(m.floating < 0.0004 && m.wood < 0.0004)
    assert.ok(m.minCarpus > -22 && m.maxCarpus < 4)
    assert.ok(m.minElbow > 30 && m.elbow < 124)
    assert.ok(m.depth > 0.218 && m.reach > 0.271)
  }
})

import { departTest } from '../tools/depart.mjs'
test('Maz clears the rolled arm and walks the curved exit without skating', () => {
  const m = departTest()
  assert.ok(m.stance > 1000 && m.slide < 0.000002)
  assert.ok(m.seatGap < 0.0002 && m.contact < 0.0005)
  assert.equal(m.landing, 0)
  assert.equal(m.wood, 0)
  assert.ok(m.armClear > 0.29)
  assert.ok(m.carpus < 27 && m.top < 129)
})
