import test from 'node:test'
import assert from 'node:assert/strict'
import { Collection } from '../src/core/collection.js'
import { readArchive, archive } from '../src/core/backup.js'
import { Journey } from '../src/play/journey.js'
import { sections } from '../src/play/atlas.js'
import { spawn } from '../src/play/avatar.js'
import { inlays, starCount, glassCount, starFound, glassFound } from '../src/play/inlay.js'
import { express } from '../src/play/express.js'
import { chamberTrial } from '../tools/inlays.mjs'

const dt = 1 / 120
function behind(id) {
  const s = new Journey(id, new Collection(null))
  spawn(s.p, s.level.door.f)
  s.step(dt, { use: true })
  assert.ok(s.room)
  return s
}
for (const [id, info] of inlays.entries()) {
  test(info.name + ': reach the frame from the actual approach and take both paths', () => {
    for (const star of [false, true])
      for (const delay of [0, 0.49, 1.281]) {
        const { s, a, events } = chamberTrial(id, { star, delay })
        assert.ok(a)
        assert.ok(!s.room)
        assert.ok(a.falls <= 1)
        assert.ok(s.p.floor === s.level.door.to)
        assert.equal(s.p.lastFloor, info.to)
        assert.ok(glassFound(s.w))
        assert.equal(starFound(s.w), star)
        assert.equal(s.profile.data.lives, 9)
        assert.equal(s.profile.data.stats.falls, 0)
        assert.equal(events.filter((x) => x === 'behind').length, 1)
        assert.equal(events.filter((x) => x === 'windowPrize').length, 1)
        assert.equal(events.filter((x) => x === 'outside').length, 1)
        if (id === 1) assert.equal(a.switches.size, 3)
        if (id === 3) assert.ok(events.includes('stopClock'))
        assert.ok(s.time < 6)
      }
  })
}
test('Frames, stars and both achievements survive export. A repeat does not duplicate them.', () => {
  const profile = new Collection(null)
  for (const [id, info] of inlays.entries()) {
    const w = profile.data.worlds[id]
    w.furthest = info.from
    const map = () => sections(profile, id).find((c) => c.window).window
    assert.deepEqual(map(), { name: info.name, dir: info.dir, found: false, star: false })
    chamberTrial(id, { profile, star: false })
    assert.ok(map().found)
    assert.ok(!map().star)
    chamberTrial(id, { profile, star: true })
    assert.ok(map().star)
    const { events } = chamberTrial(id, { profile, star: true })
    assert.ok(!events.includes('windowPrize'))
    assert.equal(w.opened.filter((k) => k.startsWith('inlay')).length, 2)
  }
  assert.equal(starCount(profile), 4)
  assert.equal(glassCount(profile), 4)
  assert.ok(profile.data.awards.includes('vitrail'))
  assert.ok(profile.data.awards.includes('polar'))
  assert.deepEqual(readArchive(archive(profile.data))?.data, profile.data)
})

test('Pausing at a frame or leaving a room cannot advance the story, run the train or keep an unfinished prize', () => {
  for (let id = 0; id < 4; id++) {
    const s = behind(id)
    const outer = structuredClone(s.profile.data)
    const time = s.time,
      room = s.room,
      clock = s.level.route.map((f) => [f.x, f.z, f.y, f.ride])
    room.star = true
    for (let i = 0; i < 305; i++) s.step(dt, {})
    assert.equal(s.time, time)
    assert.deepEqual(
      s.level.route.map((f) => [f.x, f.z, f.y, f.ride]),
      clock,
    )
    s.respawn(false)
    assert.ok(!s.room)
    assert.ok(s.p === room.outside)
    assert.equal(s.p.lastFloor, inlays[id].from)
    assert.deepEqual(s.profile.data, outer)
    assert.ok(!s.prompt)
    const r = express(id, s.profile)
    assert.ok(r.level.door.f.disabled)
  }
})

test('The water garden warns before sinking and returns the cat to the safe island at zero cost', () => {
  const s = behind(2)
  const { room: a, p } = s
  const f = a.level.route[1]
  spawn(p, f)
  p.floor = null
  p.y += 0.11
  for (let tick = 0; tick < 36; tick++) s.step(dt, {})
  assert.ok(f.lit && !f.disabled)
  for (let tick = 0; tick < 144; tick++) s.step(dt, {})
  assert.ok(f.timer < 2.11 && !f.disabled)
  for (let tick = 0; tick < 162; tick++) s.step(dt, {})
  assert.equal(a.falls, 1)
  assert.ok(p.floor === a.level.route[0])
  assert.equal(s.profile.data.lives, 9)
})

test('The sun switches and the clock change tangible surfaces in the physics clock', () => {
  const summer = behind(1),
    stones = summer.room.level.route
  assert.ok(stones[2].disabled)
  spawn(summer.p, stones[1])
  summer.step(dt, { paw: true })
  for (let i = 0; i < 96; i++) summer.step(dt, {})
  assert.ok(!stones[2].disabled)
  assert.equal(stones[2].y, stones[2].origin.y)
  assert.ok(stones[5].disabled)
  const winter = behind(3),
    a = winter.room
  spawn(winter.p, a.level.route[1])
  for (let i = 0; i < 70; i++) winter.step(dt, {})
  winter.step(dt, { use: true })
  const t = a.clock
  const x = winter.p.x
  for (let i = 0; i < 165; i++) winter.step(dt, {})
  assert.equal(a.clock, t)
  assert.equal(winter.p.x, x)
  for (let i = 0; i < 365; i++) winter.step(dt, {})
  assert.ok(a.clock > t)
  assert.ok(a.recharge > 0)
})
