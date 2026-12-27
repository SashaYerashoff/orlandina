import test from 'node:test'
import assert from 'node:assert/strict'
import { watch, bounce } from '../tools/trick.mjs'
import { approach } from '../tools/kapow.mjs'
import { paper, panels, hoops, silk } from '../src/play/parasol.js'
import { sparkAt } from '../src/play/trick.js'
import { floorAt } from '../src/play/contour.js'
import { planar } from '../src/play/avatar.js'

test('both triangles on every sector of the paper canopy follow the rendered folds', () => {
  for (let j = 0; j < hoops; j++)
    for (let i = 0; i < panels; i++) {
      const a = paper(i / panels, j / hoops)
      const b = paper((i + 1) / panels, j / hoops)
      const c = paper(i / panels, (j + 1) / hoops)
      const d = paper((i + 1) / panels, (j + 1) / hoops)
      for (const v of [a, d]) {
        const [x, y, z] = v.map((q, k) => q * 0.521 + b[k] * 0.292 + c[k] * 0.187)
        assert.ok(Math.abs(silk(x, z) - y) < 1e-8)
      }
    }
})

test('the highest support under a real pad takes the load without bending her wrist', () => {
  const s = approach()
  assert.equal(s.count, 48)
  assert.ok(s.gap < 0.00001 && s.under > -0.00001)
  assert.ok(s.wrist < 5)
})
test('running onto the umbrella restores an aerial jump and the cat clears the gate', () => {
  for (let i = 0; i < 24; i++) {
    const { p, step, e, lives, run } = bounce(0, 1.842, i * 0.161, 44)
    assert.equal(e.dead, true)
    assert.equal(lives, 9)
    assert.ok(p.wind > 0.6 && p.vy > 10)
    assert.equal(p.remaining, 1)
    const ceiling = 2.206 + (3.663 + 0.037 - 0.591) * 1.486
    for (let j = 0; j < 110; j++) {
      step({ jump: j === 50 })
      assert.ok(p.y - e.f.y + 1.482 < ceiling)
    }
    assert.equal(run.profile.data.lives, 9)
    assert.equal(p.remaining, 0)
    assert.equal(p.rebound, null)
  }
})

test('both bridge tricks create a harmless twin, then commit to one leap', () => {
  for (const id of [4, 17]) {
    const { p, e, wait, step, events, run } = watch(id)
    wait(() => e.trick?.dash)
    const q = e.trick,
      h = q.echo
    assert.equal(h.scale, 1)
    assert.ok(planar(h, e) > 1.59)
    assert.ok(planar(q.dash, p) < 0.01)
    assert.ok(Math.abs(h.y - floorAt(e.f, h.x, h.z)) < 0.001)
    for (let j = 0; j < 82; j++) step({ x: id === 4 ? 0.571 : -0.571, z: -0.948 })
    wait(() => h.scale === 0)
    assert.ok(events.filter((s) => s === 'rustle').length >= 2)
    assert.equal(run.profile.data.lives, 9)
    wait(() => q.dash.age >= q.dash.due)
    assert.ok(planar(e, q.dash) < 0.01)
    assert.ok(planar(p, q.dash) > 0.81)
  }
})
test('a lantern releases three distinct sparks, which can be extinguished by spinning', () => {
  const { p, e, wait, step, run, events } = watch(8)
  wait(() => e.wisps)
  const q = e.wisps
  wait(() => q.age >= 1.051)
  assert.equal(q.extinguished.filter((t) => t == null).length, 3)
  for (let i = 0; i < 2; i++) {
    assert.ok(planar(sparkAt(e, q, i), sparkAt(e, q, i + 1)) > 0.61)
    assert.ok(planar(sparkAt(e, q, i, 1.51), sparkAt(e, q, i + 1, 1.51)) > 0.92)
  }
  for (let i = 0; i < 64; i++) step({ spin: i === 0 })
  assert.equal(events.filter((k) => k === 'snuff').length, 3)
  assert.ok(!events.includes('hurt'))
  assert.equal(run.profile.data.lives, 9)
  assert.ok(p.floor === e.f)
})
test('embers skim the upward and downward tile gradients, even off centre', () => {
  const { e, step } = watch(20)
  step()
  const q = e.wisps
  assert.ok(q)
  for (let j = 0; j < 3; j++) {
    for (let tick = 0; tick < 48; tick++) {
      const a = sparkAt(e, q, j, 1.393 + tick / 120)
      const gap = a.y - floorAt(e.f, a.x, a.z)
      assert.ok(gap >= 0.277 && gap <= 0.453)
    }
  }
})
