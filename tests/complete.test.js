import test from 'node:test'
import assert from 'node:assert/strict'
import { collect, Collector } from '../tools/collect.mjs'
import { CLOTHES, CHAIR_COUNT, SEASONS } from '../src/core/catalog.js'
import { Collection, MISSING, BUILT, IN_LOFT } from '../src/core/collection.js'
import { Journey } from '../src/play/journey.js'
import { Loft } from '../src/play/loft.js'
import { planar } from '../src/play/avatar.js'

const ids = SEASONS.map((s) => s.id)
const sum = SEASONS.reduce((n, s) => n + s.count, 0)
const mock = () => ({
  getItem() {
    return this.value
  },
  setItem(k, data) {
    this.value = data
  },
})
function verify(run, data, missed, extras, events) {
  assert.ok(run.ended, 'stuck at ' + run.p.lastGround.index)
  assert.equal(data.data.stats.falls, 0)
  assert.deepEqual(
    missed.map((it) => [it.f.index, it.kind, it.v]),
    [],
  )
  assert.deepEqual(
    extras.map((m) => [m.f.index, m.type]),
    [],
  )
  assert.ok(run.w.boss)
  assert.equal(data.count(run.id, MISSING), 0)
  assert.equal(run.w.chairs.length, CHAIR_COUNT)
}
test('finish each world in a single visit, destroy the four sets, reload, recover and replay', () => {
  const store = mock()
  const profile = new Collection(store)
  for (const id of ids) {
    const { run, data, missed, extras, events } = collect(id, { profile })
    verify(run, data, missed, extras, events)
    assert.equal(events.filter((e) => e[0] === 'bossHit').length, 3)
    assert.equal(run.w.finished, true)
    assert.equal(data.count(id, BUILT), SEASONS[id].count)
  }
  assert.ok(profile.ready && profile.won)
  assert.ok(profile.data.awards.includes('water'))
  assert.ok(profile.data.awards.includes('answer'))
  assert.ok(profile.data.awards.includes('chairs'))
  assert.ok(profile.data.awards.includes('queen'))
  assert.equal(profile.chairs, 12)
  assert.deepEqual(new Set(profile.data.clothes), new Set(Object.keys(CLOTHES)))
  assert.equal(profile.total, sum)
  const loss = profile.scatter(ids, 'finale')
  assert.equal(loss.home + loss.missing + profile.total, sum)
  assert.ok(loss.home > 0 && loss.missing > 0)
  for (const id of ids) {
    const book = new Collection(store)
    assert.ok(book.won && !book.ready)
    const { run, data, missed, extras, events } = collect(id, { profile: book })
    verify(run, data, missed, extras, events)
    assert.ok(run.w.finished)
    assert.equal(events.filter((e) => e[0] === 'bossIntro' || e[0] === 'solve').length, 0)
    assert.equal(data.count(id, BUILT) + data.count(id, IN_LOFT), SEASONS[id].count)
    book.save()
  }
  const restored = new Collection(store)
  assert.equal(restored.total, sum - loss.home)
  assert.equal(restored.data.worlds[0].parts[41], BUILT)
  const room = new Loft(restored)
  const p = room.p
  for (const it of room.items) {
    for (let j = 0; j < 800 && !it.collected; j++) {
      const d = Math.max(1, planar(p, it))
      room.step(1 / 120, { x: (it.x - p.x) / d, z: (it.z - p.z) / d, jump: j > 0 && j % 189 === 0 })
    }
    assert.ok(it.collected, 'unreachable ' + it.id + '/' + it.index)
  }
  const done = new Collection(store)
  assert.equal(done.total, sum)
  assert.ok(done.ready && done.won && done.data.ending)
  done.replay()
  const fresh = new Collection(store)
  assert.ok(!fresh.ready && !fresh.won && !fresh.data.ending)
  assert.equal(fresh.total, 1)
  assert.equal(fresh.data.worlds[0].parts[41], BUILT)
  assert.equal(fresh.chairs, 0)
  assert.equal(fresh.data.clothes.length, Object.keys(CLOTHES).length)
})
for (const { id, place } of SEASONS) {
  test(place + ' optional routes and pickups work with changing arrival times', () => {
    for (const offset of [0.5, 1.7, 2.1, 3.8]) {
      const { run, data, events, missed, extras } = collect(id, { offset })
      verify(run, data, missed, extras, events)
    }
  })
  test(place + ' resumes from every earned checkpoint after reloading the save', () => {
    const store = mock()
    let book = new Collection(store)
    const start = () => new Journey(id, book)
    let run = start()
    let pilot = new Collector(run)
    const found = []
    const expected = run.level.route.filter((f) => f.tags.includes('save')).map((f) => f.index)
    let ticks = 0
    while (!run.ended && ticks++ < 30000) {
      run.step(1 / 120, pilot.getInput())
      book.step(1 / 120)
      if (!run.checkpoint || found.includes(run.checkpoint)) continue
      const at = run.checkpoint
      found.push(at)
      book.save()
      book = new Collection(store)
      run = start()
      assert.equal(run.p.lastGround.index, at)
      pilot = new Collector(run)
    }
    assert.ok(run.ended)
    assert.deepEqual(found, expected)
    assert.ok(run.w.boss)
    assert.equal(book.total, SEASONS[id].count)
  })
}
