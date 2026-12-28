import test from 'node:test'
import assert from 'node:assert/strict'
import { Journey } from '../src/play/journey.js'
import { express } from '../src/play/express.js'
import { Loft } from '../src/play/loft.js'
import { spawn, planar } from '../src/play/avatar.js'
import { Scent } from '../src/play/scent.js'
import { ducklings, sail } from '../src/play/flotilla.js'
import { sections } from '../src/play/atlas.js'
import { Collection } from '../src/core/collection.js'
import { readArchive, archive } from '../src/core/backup.js'
import { tugboat } from '../tools/canal.mjs'

const dt = 1 / 120
function book() {
  return new Collection({
    getItem() {
      return this.value
    },
    setItem(k, t) {
      this.value = t
    },
  })
}
function key(s, index) {
  const d = s.flock.ducks[index]
  spawn(s.p, d.f)
  s.p.x -= 0.931
  s.p.z += d.offset + 0.276
  s.step(dt, {})
  assert.equal(s.prompt?.m, d)
  s.step(dt, { use: true })
}

test('Clockwork fleet can be launched on foot from the canal checkpoint, during different tides', () => {
  for (const wait of [0, 1.112, 2.117, 3.319]) {
    const b = book(),
      events = []
    const s = new Journey(0, b, (event) => events.push(event))
    const { level, flock } = s
    const start = level.route[level.junction + 7]
    s.landing(start)
    spawn(s.p, start)
    const control = tugboat(s)
    for (let i = 0; i < wait * 120; i++) s.step(dt, {})
    const end = level.route[level.junction + 14]
    for (let i = 0; i < 2280 && s.p.floor !== end; i++) s.step(dt, control())
    assert.equal(s.p.floor?.index, end.index)
    assert.equal(s.checkpoint, end.index)
    assert.equal(flock.count, 3)
    assert.equal(events.filter((x) => x === 'duckDive').length, 3)
    assert.equal(events.filter((x) => x === 'keyTurn').length, 3)
    assert.ok(!events.includes('reset'))
    assert.ok(flock.ducks.every((d) => d.wet && d.y === level.water.y))
    assert.ok(b.data.awards.includes('flotilla'))
    assert.equal(b.data.outfit, 'sailor')
    assert.ok(b.data.clothes.includes('sailor'))
    assert.equal(events.filter((x) => x === 'wear').length, 1)
    assert.ok(!s.w.wet)
    assert.deepEqual(ducklings(new Collection(b.store).data.worlds[0]), [0, 1, 2])
    assert.equal(sections(b, 0).find((c) => c.index === start.index).ducks, 3)
  }
})

test('Independent keys save on contact. Backtracking, an interrupted jump and an old album do not duplicate them', () => {
  const b = book()
  const original = archive(b.data)
  const s = new Journey(0, b)
  assert.equal(
    sections(b, 0).some((c) => c.ducks != null),
    false,
  )
  key(s, 2)
  s.respawn(false)
  const restarted = new Journey(0, new Collection(b.store))
  assert.equal(restarted.flock.count, 1)
  assert.deepEqual(ducklings(restarted.w), [2])
  key(restarted, 0)
  assert.equal(restarted.flock.count, 2)
  const backup = readArchive(archive(restarted.profile.data))
  assert.deepEqual(ducklings(backup.data.worlds[0]), [0, 2])
  b.replace(backup.data)
  const other = new Journey(0, b)
  const found = other.flock.ducks[2]
  spawn(other.p, found.f)
  other.p.x -= 1
  for (let i = 0; i < 160; i++) other.step(dt, { use: true })
  assert.equal(other.flock.count, 2)
  assert.ok(!b.data.awards.includes('flotilla'))
  key(other, 1)
  assert.equal(other.flock.count, 3)
  assert.ok(b.data.awards.includes('flotilla'))
  const complete = readArchive(archive(b.data)).data
  assert.deepEqual(ducklings(complete.worlds[0]), [0, 1, 2])
  assert.equal(complete.outfit, 'sailor')
  b.replace(readArchive(original).data)
  assert.equal(new Loft(b).toys, null)
  assert.equal(new Journey(0, b).flock.count, 0)
})

test('Keys follow the moving hull and do not activate from the wrong rail, the air, a race or another season', () => {
  const b = book()
  for (const s of [new Journey(0, b), express(0, b)]) {
    for (const d of s.flock.ducks) {
      spawn(s.p, d.f)
      s.p.x += 1.028
      for (let j = 0; j < 571; j++) s.step(dt, { use: true })
      assert.ok(!s.prompt)
      assert.ok(!d.slot)
      s.p.x = d.f.x - 1.026
      s.p.z = d.z
      s.step(dt, { jump: true, use: true })
      assert.equal(s.p.floor, null)
      assert.ok(!d.slot)
      if (s.sprint) {
        for (let j = 0; j < 260; j++) s.step(dt, { use: true })
        assert.equal(s.flock.count, 0)
        assert.ok(!s.prompt)
      }
    }
  }
  for (const id of [1, 2, 3]) assert.ok(!new Journey(id, b).flock)
})

test('Every earned toy reaches the attic, runs a lap when touched with a paw and respects reduced motion', () => {
  const b = book()
  const s = new Journey(0, b)
  for (const n of [1, 0, 2]) {
    key(s, n)
    const home = new Loft(b)
    const { ducks } = home.toys
    assert.deepEqual(
      ducks.map((d) => d.n),
      ducklings(s.w),
    )
    home.p.x = ducks[0].x
    home.p.z = ducks[0].z + 0.432
    home.step(dt, { paw: true })
    assert.ok(home.toys.ratchet > 0)
    for (let j = 0; j < 475; j++) {
      home.step(dt, {})
      for (const d of ducks) {
        assert.ok(d.x > -5.88 && d.x < -1.99 && d.z < -2.29 && d.z > -3.2)
        assert.ok(ducks.every((a) => a === d || planar(a, d) > 0.595))
      }
    }
    assert.ok(home.toys.distance > 7.5)
    b.data.settings.motion = false
    const parked = home.toys.distance
    for (let j = 0; j < 70; j++) home.step(dt, {})
    assert.equal(home.toys.distance, parked)
    b.data.settings.motion = true
  }
})

test('The canal spends one ring per wet landing, even after turning back or returning to the flag', () => {
  const b = book(),
    events = []
  const s = new Journey(0, b, (e) => events.push(e))
  const { p, flock, level } = s
  const flag = level.route[level.junction + 7]
  s.landing(flag)
  key(s, 0)
  assert.ok(s.tryDry)
  for (let n = 0; n < 2; n++) {
    if (n === 1) {
      s.respawn(false)
      spawn(p, flock.ducks[0].f)
    }
    for (let i = 0; i < 470; i++) {
      s.step(dt, { x: events.filter((e) => e === 'splash').length === n ? 1 : 0 })
      if (events.filter((e) => e === 'splash').length > n && p.floor) break
    }
    assert.ok(!s.tryDry && s.w.wet)
    assert.equal(b.data.lives, 9 - n)
    assert.equal(p.floor?.index, n ? flag.index : flock.ducks[0].f.index)
    assert.equal(flock.used, 1)
    assert.equal(events.filter((e) => e === 'splash').length, n + 1)
    assert.equal(events.filter((e) => e === 'buoy').length, 1)
  }
  assert.ok(!new Journey(0, new Collection(b.store)).tryDry)
})

test('Life rings aim for the last deck, including a drifting barge, and never reach a locked flag', () => {
  const b = book()
  const run = new Journey(0, b)
  for (let j = 0; j < 3; j++) key(run, j)
  for (let leg = 8; leg <= 13; leg++)
    for (const turn of [-1, 1]) {
      const s = new Journey(0, b)
      const f = s.level.route[s.level.junction + leg]
      const { p } = s
      spawn(p, f)
      for (let j = 0; j < 100; j++) {
        s.step(dt, { x: turn })
        if (!p.floor) break
      }
      assert.ok(!p.floor)
      for (let i = 0; i < 320 && !p.floor; i++) s.step(dt, {})
      assert.equal(s.flock.used, 1)
      assert.equal(p.floor?.leg, leg)
      assert.equal(s.checkpoint, 0)
      assert.ok(p.shake)
      assert.equal(s.profile.data.stats.falls, 0)
    }
})

test('The key can be sniffed out on the canal and the pointer lets go as the duck dives', () => {
  const s = new Journey(0, book())
  const nose = new Scent()
  const d = s.flock.ducks[1]
  assert.ok(nose.toggle(s))
  assert.notEqual(nose.spot.item.type, 'duck')
  nose.reset()
  spawn(s.p, d.f)
  s.p.x -= 1.01
  s.p.z = d.z
  s.step(dt, {})
  assert.ok(nose.toggle(s))
  assert.equal(nose.spot.item, d)
  const x = d.x
  for (let n = 0; n < 40; n++) s.step(dt, {})
  assert.notEqual(nose.spot.item.x, x)
  s.step(dt, { use: true })
  nose.tick(s, dt)
  assert.ok(d.collected)
  assert.notEqual(nose.spot?.item, d)
})
test('The full family stays together and clears both the pier and itself in either direction', () => {
  const b = book()
  const first = new Journey(0, b)
  for (const n of [0, 1, 2]) key(first, n)
  const s = new Journey(0, b)
  const { p, flock } = s
  const group = [flock, ...flock.ducks]
  const pier = flock.pier
  p.z = flock.near + 9
  for (const speed of [-6.4, 6.4, -8.7, 8.7]) {
    for (let n = 0; n < Math.ceil(49 / (dt * Math.abs(speed))); n++) {
      p.z += speed * dt
      s.time += dt
      sail(s, {}, dt)
      for (const d of group) {
        assert.ok(group.every((a) => a === d || planar(a, d) > 1.24))
        if (Math.abs(d.z - pier.z) < pier.d / 2 + 0.63) assert.ok(d.x < pier.x - pier.w / 2 - 0.748)
      }
    }
  }
})
