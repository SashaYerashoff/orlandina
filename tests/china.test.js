import test from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { Loft } from '../src/play/loft.js'
import { Collection } from '../src/core/collection.js'
import { posePlayer, spawn } from '../src/play/avatar.js'
import { floor, trajectory, clearance, contact } from '../src/play/china.js'
import { teaService } from '../src/world/porcelain.js'
import { pawPaint } from '../src/art/spill.js'
import { inspectChina } from '../tools/swat.mjs'
import { cat } from '../tools/rest.mjs'

const dt = 1 / 120
const room = () => new Loft(new Collection(null))
test('a knock lands on the glazed wall and the pink nose clears it', () => {
  for (let item = 0; item < 3; item++)
    for (const a of [-0.691, -0.339, 0, 0.148, 0.519]) {
      const { closest: q, chin } = inspectChina(item, a)
      assert.ok(q)
      assert.ok(Math.abs(q.age - contact) < 0.00001)
      assert.ok(Math.abs(q.toes) < 0.00025)
      assert.ok(Math.abs(q.wrist) < 7)
      assert.ok(chin > 0.24)
    }
})
test('real support under the cup, vase and paint pot lasts until the rim, then gravity brings them to the floor', () => {
  for (const m of room().level.trinkets) {
    let last = -1
    for (let i = 0; i < 101; i++) {
      const t = (m.crash * i) / 100
      const { x, y, z, angle, d } = trajectory(m, t)
      const gap = y - clearance(m.profile, angle)
      assert.ok(d >= last && Math.abs(Math.hypot(x - m.x, z - m.z) - d) < 1e-6)
      if (t < m.rim) assert.ok(Math.abs(gap - m.y) < 0.0001)
      if (i === 100) assert.ok(Math.abs(gap - floor(m)) < 0.00001)
      else assert.ok(gap >= floor(m))
      if (gap < m.y - 0.001) assert.ok(d >= m.edge)
      last = d
    }
  }
})
test('both use and paw jump onto the furniture and hit once, with unlimited resets', () => {
  for (let j = 0; j < 3; j++)
    for (let n = 0; n < 12; n++) {
      const log = []
      const s = new Loft(new Collection(null), (event) => log.push(event))
      const { p } = s,
        m = s.level.trinkets[j]
      const a = 1.115 * n - 0.3
      Object.assign(p, {
        x: m.x + 0.572 * Math.sin(a),
        z: m.z + 1.191 + 0.164 * Math.cos(a),
        yaw: n % 2 ? a : 0.616 * Math.sin(a),
      })
      for (let i = 0; i < 618; i++) s.step(dt, { use: i === 0 && n % 2 === 0, paw: i === 0 && n % 2 === 1 })
      assert.equal(p.floor, m.f)
      assert.equal(m.dropped, true)
      assert.equal(log.filter((v) => v === 'drop').length, 1)
      assert.equal(log.filter((v) => v === 'spill').length, 1)
      assert.ok(s.profile.data.awards.includes('gravity'))
      assert.equal(s.prompt.m, m)
      s.step(dt, { use: true })
      assert.equal(m.dropped, false)
      for (let i = 0; i < 67; i++) s.step(dt)
      assert.equal(m.back, 1)
      for (let i = 0; i < 512; i++) s.step(dt, { paw: i === 0 })
      assert.ok(m.dropped)
      assert.equal(log.filter((v) => v === 'drop').length, 2)
      assert.equal(log.filter((v) => v === 'spill').length, 2)
    }
})
test('a jump before swatting cancels, leaving after the tap has no effect on a falling object', () => {
  for (const when of [0.047, 0.263, 0.442, 0.521, 0.744]) {
    const s = room(),
      m = s.level.trinkets[0]
    spawn(s.p, m.f)
    Object.assign(s.p, m.where)
    for (let j = 0; j < 280; j++) {
      s.step(dt, { use: j === 0 })
      if (s.p.caper?.age >= when) break
    }
    assert.ok(s.p.caper)
    s.step(dt, { jump: true })
    assert.equal(s.p.caper, null)
    for (let j = 0; j < 82; j++) s.step(dt)
    assert.equal(m.dropped, when > contact)
  }
})
test('fractured pottery comes to rest and repeat drops produce fresh shards', () => {
  for (const m of room().level.trinkets) {
    const scene = new Group(),
      tick = teaService(scene, m)
    let result
    for (let run = 0; run < 2; run++) {
      m.falling = -1
      tick()
      for (const t of [0.072, 0.253, m.crash, m.crash + 0.336, m.crash + 2.826]) {
        m.falling = t
        tick()
      }
      const shards = scene.children[0].children.find((node) => node.isGroup).children[0]
      const pos = shards.geometry.attributes.position
      assert.ok(pos.count > 400)
      for (let j = 0; j < pos.count; j++) assert.ok(pos.getY(j) > 0.005 && pos.getY(j) < 0.331)
      if (result) assert.deepEqual(pos.array, result)
      else result = pos.array.slice()
    }
  }
})
test('four feet pick up distinct paint and can earn a single canvas from a short walk', () => {
  const s = room(),
    { p, level } = s,
    m = level.trinkets[2]
  const scene = new Group()
  const tick = teaService(scene, m)
  let awards = 0
  const wet = pawPaint(scene, m, () => awards++)
  s.break(m)
  cat.root.scale.setScalar(level.catScale)
  for (let j = 0; j < 183; j++) {
    s.step(dt)
    if (j % 2 === 0) tick()
  }
  Object.assign(p, { x: 7.81, z: -0.97, yaw: Math.PI / 2 })
  for (let j = 0; j < 133; j++) {
    s.step(dt, { x: -1 })
    if (j % 2 === 0) {
      posePlayer(p, cat)
      wet(cat, p)
    }
  }
  const prints = scene.children.at(-1)
  assert.equal(awards, 1)
  assert.ok(prints.count > 7)
  m.dropped = false
  wet(cat, p)
  assert.equal(prints.count, 0)
})
