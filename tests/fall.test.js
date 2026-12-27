import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { initPhysics, Tumble } from '../src/smash/dynamics.js'
import { FENCE, fallPlan, HZ, TAIL } from '../src/smash/plan.js'
import { FlyingBricks } from '../src/smash/bricks.js'
import { Chase, angles } from '../src/smash/chase.js'
import { Recording } from '../src/smash/record.js'
import { SEASONS } from '../src/core/catalog.js'

test('all four plinths join at the correct height, with every original slot', () => {
  const p = fallPlan('all')
  const keys = new Set()
  assert.equal(p.parts.length, 1568)
  for (const a of p.parts) {
    keys.add(a.i + '/' + a.j)
    assert.ok(a.h > 0 && a.w > 0 && a.d > 0 && a.y >= a.h * 0.5 - 1e-6)
  }
  for (const { id, count } of SEASONS) {
    for (let j = 0; j < count; j++) assert.ok(keys.has(id + '/' + j))
    assert.equal(p.sets[id].count, count)
    const group = p.parts.filter((a) => a.i === id)
    assert.ok(Math.abs(Math.min(...group.map((a) => a.y - a.h * 0.5))) < 1e-5)
  }
})
test('every mesh draws once and colors survive the split and a rewind', () => {
  const parent = new T.Group()
  const plan = fallPlan('all')
  const m = new FlyingBricks(parent, plan, 'high')
  let count = 0
  for (const f of [0.108, 0.32, 0.49, 0.644, 0.82, 0.955, 1]) {
    m.build(f)
    assert.ok(m.count >= count)
    count = m.count
  }
  assert.equal(count, 1568)
  const colors = m.groups.map(({ builder: b }) => b.base.instanceColor.array.slice())
  const buf = new Float32Array(count * 7)
  for (let i = 0; i < count; i++) buf.set([0, i, -1, 0, 0, 0, 1], i * 7)
  m.show({ from: buf, to: buf, amount: 0.5, single: false })
  for (const [k, { builder, n, count }] of m.groups.entries()) {
    assert.equal(builder.base.count, count)
    const matrix = new T.Matrix4()
    builder.base.getMatrixAt(count - 1, matrix)
    assert.equal(matrix.elements[13], n + count - 1)
    assert.deepEqual(builder.base.instanceColor.array, colors[k])
  }
  const a = Float32Array.from([1, 1, 1, 0, 0, 0, 1])
  const b = Float32Array.from([2, 2, 2, 0, 0, 0, 1])
  m.show({ from: a, to: b, amount: 0.5, single: true })
  assert.equal(m.root.position.y, 1.5)
  assert.ok(m.finished)
})
test('recorded collision is continuous and count-preserving across first contact', async () => {
  await initPhysics()
  const p = fallPlan(2, 391)
  const sim = new Tumble(p)
  const record = Object.create(Recording.prototype)
  Object.assign(record, { frames: [], split: -1, plan: p })
  try {
    while (!sim.done) {
      record.add(sim.snapshot())
      sim.advance()
    }
    record.add(sim.snapshot())
    assert.ok(record.complete && record.ready)
    assert.ok(0.53 < record.impact && record.impact < 0.93)
    const single = record.sample(record.impact - 0.002)
    const landing = record.sample(record.impact + 0.000001)
    assert.ok(single.single && !landing.single)
    const rigid = single.to
    const origin = new T.Vector3().fromArray(rigid)
    const rotation = new T.Quaternion().fromArray(rigid, 3)
    const local = new T.Vector3(),
      world = new T.Vector3()
    for (const [i, part] of p.parts.entries()) {
      local.set(part.x, part.y, part.z).applyQuaternion(rotation).add(origin)
      world.fromArray(landing.from, 7 * i)
      assert.ok(local.distanceTo(world) < 1e-5)
    }
    assert.equal(sim.stats.below, 0)
    assert.ok(sim.stats.peakSpeed > 5 && sim.stats.peakSpeed < 35)
    assert.ok(sim.stats.asleep > p.parts.length * 0.87)
    assert.ok(record.clicks(0, record.last).hits > p.parts.length * 0.4)
    assert.ok(record.last <= (record.split + TAIL * HZ) / HZ)
    const bounds = FENCE
    for (const frame of record.frames) {
      const { buf } = frame
      assert.equal(buf.length, frame.split < 0 ? 7 : 7 * 401)
      for (let j = 0; j < buf.length; j += 7) {
        const x = buf[j],
          y = buf[j + 1],
          z = buf[j + 2]
        assert.ok(
          x >= bounds.minX &&
            x <= bounds.maxX &&
            z >= bounds.minZ &&
            z <= bounds.maxZ &&
            y >= -0.01 &&
            y < 6.45,
        )
        const q = rotation.fromArray(buf, j + 3)
        assert.ok(Math.abs(1 - q.length()) < 1e-4)
      }
    }
  } finally {
    sim.free()
    record.dispose()
  }
})

import { measure } from '../tools/impulse.mjs'
import { reach } from '../src/smash/fracture.js'
test('the first corner releases locally and the far side holds together until the shock arrives', async () => {
  await initPhysics()
  const p = fallPlan(0, 7)
  const sim = new Tumble(p)
  try {
    while (!sim.dust) sim.advance()
    const origin = sim.snapshot()
    assert.ok(origin.released < 0.15 * p.parts.length && origin.released > 0)
    assert.ok(Math.abs(sim.contact.y - 0.004) < 0.00001)
    const late = sim.chunks.filter((x) => x.members.length > 1 && x.breakAt > 8)
    assert.ok(late.length)
    const point = new T.Vector3(),
      v = new T.Vector3()
    let checked = 0,
      previous = origin.released
    while (sim.stats.released < p.parts.length) {
      sim.advance()
      const { released, buf } = sim.snapshot()
      assert.ok(released >= previous)
      previous = released
      for (const g of late)
        if (g.body) {
          const [a, ...members] = g.members
          point.fromArray(buf, a.j * 7)
          for (const b of members) {
            v.fromArray(buf, b.j * 7)
            const metric = a.local.distanceTo(b.local)
            assert.ok(Math.abs(metric - v.distanceTo(point)) < 1e-5)
            checked++
          }
        }
    }
    assert.ok(checked > 100)
    assert.ok(sim.stats.shocks > 0)
    assert.ok(sim.stats.mainBreak > 0.105 && sim.stats.mainBreak <= 0.213)
  } finally {
    sim.free()
  }
})
test('all 1568 parts, including thin rails and tips, stay inside the room and above the parquet', async () => {
  await initPhysics()
  const s = measure('all', 487)
  assert.equal(s.under + s.escaped + s.missing, 0)
  assert.ok(s.minHeight >= 0)
  assert.ok(s.peak > 6 && s.peak < 18)
  assert.ok(s.maxHeight < 5.4 && s.awake < 48)
  assert.ok(s.half > 4 && s.half < 12)
})
test('support of a face-down part includes studs and becomes symmetric when turned onto the edge', () => {
  const p = fallPlan(3).parts.find((b) => b.crown && b.h < 0.15)
  const turn = new T.Quaternion(),
    x = new T.Vector3(1, 0, 0)
  assert.equal(reach(p, turn), p.h * 0.492)
  assert.ok(reach(p, turn.setFromAxisAngle(x, Math.PI)) > p.h * 0.492 + p.crown * 0.15)
  assert.ok(Math.abs(reach(p, turn.setFromAxisAngle(x, Math.PI / 2)) - p.d * 0.493) < 1e-6)
})

test('the tram, golden cat, bridge, train and deer stay assembled between two distinct impacts', async () => {
  await initPhysics()
  const p = fallPlan('all', 7),
    sim = new Tumble(p)
  const record = Object.create(Recording.prototype)
  Object.assign(record, { frames: [], split: -1, plan: p })
  try {
    while (!sim.done) {
      record.add(sim.snapshot())
      sim.advance()
    }
    record.add(sim.snapshot())
    const manifest = record.stats.modules
    assert.equal(Object.keys(manifest).length, 5)
    assert.ok(manifest.bridge.onPile)
    assert.deepEqual(angles(record), ['', 'tram', 'bastet', 'bridge', 'train', 'deer'])
    const backup = record.frames.map((f) => f.buf.slice())
    for (const key of angles(record).slice(1)) {
      const shot = new Chase(record, key)
      const wide = [2, 4, 7, 0, 1.2, 0, 4, 0.68]
      assert.ok(shot.start < shot.best && shot.best < shot.end)
      assert.deepEqual(shot.sample(0, wide, true), wide)
      assert.deepEqual(shot.sample(record.last, wide, true), wide)
      const best = shot.sample(shot.best, wide, true)
      for (let j = 0; j < record.frames.length * 2; j++) {
        const t = j / 120
        const s = shot.sample(t, wide, true)
        assert.ok(s.every(Number.isFinite) && s[6] > 0.29 && s[1] > 0.03)
      }
      assert.deepEqual(shot.sample(shot.best, wide, true), best)
    }
    record.frames.forEach(({ buf }, j) => assert.deepEqual(buf, backup[j]))
    assert.ok(manifest.bridge.breakup < 1.17)
    const events = record.clicks(0, record.last).extra
    assert.equal(events.length, 5)
    for (const [name, item] of Object.entries(manifest)) {
      assert.equal(events.filter((x) => x.module === name).length, 1)
      const { launch, breakup, members } = item
      assert.ok(breakup - launch > 0.251)
      assert.ok(members.length > 12)
      if (name === 'deer') {
        for (const { buf } of record.frames)
          if (buf.length > 7) {
            for (const j of members) {
              assert.ok(buf[j * 7] <= FENCE.maxX && buf[j * 7] >= FENCE.minX)
              assert.ok(buf[j * 7 + 2] <= FENCE.maxZ && buf[j * 7 + 2] >= FENCE.minZ)
            }
          }
      }
      const rest = record.sample(record.impact).from
      let dist = 0
      const origin = new T.Vector3(),
        v = new T.Vector3()
      for (const time of [launch + 0.081, (launch + breakup) / 2, breakup - 0.063, breakup + 0.41]) {
        const { from } = record.sample(record.impact + time)
        const a = members[0]
        for (const b of members) {
          const gap = (buf) => origin.fromArray(buf, a * 7).distanceTo(v.fromArray(buf, b * 7))
          const d = Math.abs(gap(from) - gap(rest))
          if (time < breakup) assert.ok(d < 0.00001, name + ' broke too soon')
          else dist = Math.max(dist, d)
        }
      }
      assert.ok(dist > 0.11, name + ' failed to break')
    }
  } finally {
    sim.free()
    record.dispose()
  }
})

import { seat } from '../src/smash/room.js'
import { check as checkSteps } from '../tools/epilogue.mjs'
test('a second sparse recording follows the paws, leaving the full replay byte-identical', async () => {
  await initPhysics()
  const plan = fallPlan('all', 7)
  plan.seat = seat
  const sim = new Tumble(plan)
  const record = Object.assign(Object.create(Recording.prototype), { frames: [], split: -1, plan })
  try {
    for (const frame of sim.track()) if (frame) record.add(frame)
    const steps = record.steps
    const { begin, taps, tracks } = steps
    const s = checkSteps(plan, steps)
    assert.ok(taps.length > 1 && taps.every((t) => t.part >= 0 && t.j >= 0 && t.j < 4))
    assert.ok(s.minY >= 0 && s.shift > 0.19 && s.top < 0.61 && s.speed < 11)
    assert.ok(s.first > 0 && s.closest > 0.025)
    assert.ok(tracks.length >= 3 && tracks.length < 100)
    const source = record.sample(record.last).from.slice()
    for (const e of tracks) {
      assert.deepEqual(e.buf.slice(0, 7), source.slice(e.j * 7, e.j * 7 + 7))
    }
    const visit = record.epilogue(4.841).from.slice()
    assert.notDeepEqual(visit, source)
    assert.deepEqual(record.epilogue(begin + 0.001).from, source)
    assert.deepEqual(record.epilogue(4.841).from, visit)
    assert.deepEqual(record.sample(record.last).from, source)
    assert.deepEqual(record.epilogue(begin - 0.1).to, source)
  } finally {
    sim.free()
    record.dispose()
  }
})
