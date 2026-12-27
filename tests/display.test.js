import test from 'node:test'
import assert from 'node:assert/strict'
import { makeCourse } from '../src/play/routes.js'
import { Loft } from '../src/play/loft.js'
import { Collection } from '../src/core/collection.js'
import { pressDepth } from '../src/play/cabinet.js'
import { modelOf, spinTime, where } from '../src/play/display.js'
import impacts from '../src/play/hits.json' with { type: 'json' }
import { approachShelf, reach } from '../tools/latch.mjs'
import { samples } from '../tools/display.mjs'

const dt = 1 / 120
test('all twelve have the same finish and season in the field and the cabinet', () => {
  const found = new Set()
  for (let i = 0; i < 4; i++) {
    const stage = makeCourse(i)
    for (const m of stage.markers)
      if (m.type === 'chair') {
        const id = i * 3 + m.chair
        const slot = m.chair * 4 + i
        assert.equal(modelOf(slot), id)
        found.add(id)
      }
  }
  assert.equal(found.size, 12)
})
test('eleven chairs earn a preview but do not unlatch the shelves', () => {
  const profile = new Collection(null)
  for (let i = 0; i < 11; i++) profile.chair(i % 4, Math.floor(i / 4))
  const s = new Loft(profile)
  Object.assign(s.p, { x: 7.32, z: 4.832, yaw: -Math.PI / 2 })
  for (let i = 0; i < 214; i++) s.step(dt, { use: i === 0 })
  assert.ok(s.cabinet.preview > 0)
  assert.equal(s.cabinet.opened, 0)
  assert.equal(s.chairsDown, -1)
  assert.equal(s.p.caper, null)
  profile.chair(3, 2)
  for (let i = 0; i < 114; i++) s.step(dt)
  assert.equal(s.cabinet.opened, 1)
  assert.match(s.prompt.label, /кнопку/)
})
test('the wrist stays loose and fingertips follow the full stroke of the latch', () => {
  for (let j = 0; j < 21; j++) {
    const a = 3.381 * j
    const s = approachShelf(7.074 + 0.572 * Math.sin(a), 4.763 + 1.123 * Math.cos(a), a)
    let held = 0,
      peak = 0,
      maxReach = 0
    for (let i = 0; i < 401; i++) {
      s.step(dt, { use: i === 0 })
      if (s.p.caper && s.chairsDown >= 0 && s.chairsDown < 0.0581) {
        const [, t, d, wrist] = reach(s)
        assert.ok(Math.abs(d) < 0.00015)
        assert.ok(Math.abs(wrist) < 7)
        maxReach = Math.max(maxReach, pressDepth(t))
        held++
      }
      if (s.p.recoil) peak = Math.max(peak, s.p.y)
    }
    assert.ok(held >= 7 && maxReach > 0.043)
    assert.ok(peak > 1.514)
    assert.equal(s.p.floor?.kind, 'floor')
    assert.ok(where.x - s.p.x > 5.512)
  }
})
test('the cabinet is replayable, emits a sound for each measured hit and keeps all finds', () => {
  const s = approachShelf(),
    list = []
  s.emit = (event) => list.push(event)
  for (let k = 0; k < 2; k++) {
    Object.assign(s.p, { x: 7.09, z: 4.694 })
    for (let i = 0; i < 938; i++) s.step(dt, { use: i === 1 })
    assert.equal(s.chairsDown, spinTime)
    assert.ok(s.profile.data.awards.includes('curtain'))
    assert.equal(list.filter((e) => e === 'rattle').length, impacts.length * (k + 1))
    assert.equal(list.filter((e) => e === 'creak').length, 3 * (k + 1))
    Object.assign(s.p, { x: 7.213, z: 4.923 })
    for (let i = 0; i < 293; i++) s.step(dt, { use: i === 1 })
    assert.equal(s.chairsDown, -1)
    assert.equal(s.profile.chairs, 12)
  }
})
test('every mesh leaves its shelf and settles on the parquet, even with packed rotations', () => {
  for (let n = 0; n < 12; n++) {
    const a = samples(n)
    assert.ok(a.startError < 0.00023)
    assert.ok(a.flight >= 0.61 && a.flight <= 1.244)
    assert.ok(a.low > -0.002 && a.land > 1.06 && a.far < 4.224)
    assert.ok(a.end >= 0.006 && a.end <= 0.009 && a.settled < 0.031)
    assert.ok(a.speed < 10.15)
  }
})
