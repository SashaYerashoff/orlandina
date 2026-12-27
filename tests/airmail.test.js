import test from 'node:test'
import assert from 'node:assert/strict'
import { airmail } from '../tools/post.mjs'
import { Collection, BUILT } from '../src/core/collection.js'
import { readArchive, archive } from '../src/core/backup.js'
import { Journey } from '../src/play/journey.js'
import { spawn } from '../src/play/avatar.js'
import { stampCount, totalStamps, stamped } from '../src/play/airmail.js'

for (let id = 0; id < 4; id++) {
  test(
    'Air mail ' + id + ': jumping each entrance, taking the controls and landing on the correct flag',
    () => {
      for (let n = 0; n < 3; n++)
        for (const delay of [0, 1.168, 2.336, 3.504]) {
          const { s, lane, events, visited } = airmail(id, n, { delay })
          assert.deepEqual(
            visited,
            [lane.from, ...lane.pads, lane.to].map((f) => f.index),
          )
          assert.equal(s.flight, null)
          assert.equal(s.checkpoint, lane.to.index)
          assert.equal(s.w.furthest, s.checkpoint)
          assert.ok(stamped(s.w, n))
          assert.equal(events.filter((x) => x === 'frank').length, n + 1)
          assert.equal(events.filter((x) => x === 'postage').length, 1)
          assert.ok(!events.some((x) => x === 'reset' || x === 'hurt'))
          assert.ok(lane.fares.length > 0)
          for (const it of lane.fares) for (const bit of it.ids) assert.equal(s.w.parts[bit], BUILT)
          assert.equal(s.w.parts.at(-1), 0)
          for (let t = 0; t < 200; t++) s.step(1 / 120, {})
          assert.ok(s.p.floor === lane.to)
          assert.equal(lane.plane.disabled, false)
          assert.equal(lane.plane.z, lane.plane.origin.z)
          assert.equal(lane.plane.tiltX, 0)
        }
    },
  )
}
test('A missed postmark still gets the passenger to the flag. The reward survives a retry and an album export.', () => {
  const profile = new Collection(null)
  for (let id = 0; id < 4; id++)
    for (let n = 0; n < 3; n++) {
      const miss = airmail(id, n, { profile, collect: false })
      assert.ok(!stamped(miss.s.w, n))
      assert.ok(miss.s.p.floor === miss.lane.to)
      assert.equal(miss.events.filter((x) => x === 'missedPost').length, n + 1)
      assert.ok(miss.lane.fares.some((i) => !i.collected))
      const { events, s } = airmail(id, n, { profile })
      assert.ok(events.includes('postage'))
      assert.equal(stampCount(s.w), n + 1)
      const parts = profile.total
      const repeat = airmail(id, n, { profile })
      assert.equal(profile.total, parts)
      assert.ok(!repeat.events.includes('postage'))
    }
  assert.equal(totalStamps(profile), 12)
  assert.ok(profile.data.awards.includes('postmaster'))
  const copy = new Collection(null)
  copy.replace(readArchive(archive(profile.data)).data)
  assert.equal(totalStamps(copy), 12)
  assert.deepEqual(copy.data, profile.data)
})

test('Returning to a checkpoint in mid-flight puts the plane and its rings back without awarding a stamp', () => {
  const s = new Journey(0, new Collection(null), () => {})
  const lane = s.level.lanes[0]
  spawn(s.p, lane.plane)
  s.step(1 / 120, { use: true })
  for (let i = 0; i < 302; i++) s.step(1 / 120, { x: -1, jump: true, paw: true })
  assert.ok(s.flight === lane)
  assert.equal(lane.rings[0].state, 1)
  s.respawn(false)
  assert.equal(s.flight, null)
  assert.ok(s.p.floor === s.level.route[s.checkpoint])
  assert.equal(lane.plane.z, lane.plane.origin.z)
  assert.equal(lane.rings[0].state, 0)
  assert.equal(stampCount(s.w), 0)
})
