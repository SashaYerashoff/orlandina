import test from 'node:test'
import assert from 'node:assert/strict'
import { Albums, archive, progress, readArchive, previousKey, limit } from '../src/core/backup.js'
import { Collection } from '../src/core/collection.js'
import { SAVE_ID } from '../src/core/catalog.js'
import { Journey } from '../src/play/journey.js'
import { Collector } from '../tools/collect.mjs'

const store = () => {
  const data = new Map()
  return { setItem: (k, v) => data.set(k, v), getItem: (k) => data.get(k) }
}

function complete(p) {
  p.data.worlds.forEach((world, i) => {
    p.collect(i, Array.from(world.parts.keys()).slice(0, -1))
    p.win(i)
  })
}

test('round trip the entire adventure including partial locks, fallen pieces, and the secret brick', () => {
  const p = new Collection(store())
  const run = new Journey(1, p)
  const pilot = new Collector(run)
  for (let tick = 0; tick < 120 * 150 && !run.ended; tick++) {
    run.step(1 / 120, pilot.getInput())
    if (tick % 240 === 0) assert.deepEqual(readArchive(archive(p.data))?.data, p.data)
  }
  assert.ok(run.w.opened.length > 2)
  assert.equal(run.w.finished, true)
  complete(p)
  const result = p.scatter([0, 1, 2, 3], 'finale')
  assert.ok(result.home > 0)
  const entry = readArchive(archive(p.data))
  assert.deepEqual(entry.data, p.data)
  const q = new Collection(store())
  const albums = new Albums(q)
  assert.ok(albums.exchange(entry))
  assert.equal(q.won, true)
  assert.equal(q.ready, false)
  assert.equal(progress(q.data).home, result.home)
  assert.equal(q.total, p.total)
  assert.deepEqual(new Collection(q.store).data, p.data)
})

test('the preview is a copy and undo survives reloading and a second exchange', () => {
  const a = new Collection(store())
  a.collect(0, [0, 41, 70])
  a.data.worlds[2].furthest = 14
  a.data.settings.volume = 0.14
  a.data.settings.quality = 'low'
  a.touch(true)
  const history = new Albums(a)
  const b = new Collection(null)
  complete(b)
  b.chair(2, 0)
  b.wear('hat')
  b.data.settings.quality = 'high'
  const saved = archive(b.data)
  const q = readArchive(saved)
  assert.equal(a.total, 3)
  assert.equal(q.data.settings.quality, 'auto')
  const local = a.data.settings
  assert.equal(history.exchange(q), true)
  assert.ok(a.data.settings === local)
  assert.equal(a.total, 1568)
  q.data.worlds[0].parts[0] = 0
  assert.equal(a.data.worlds[0].parts[0], 1)
  const restored = new Collection(a.store)
  const past = new Albums(restored)
  assert.ok(past.previous)
  assert.ok(past.exchange(past.previous))
  assert.equal(restored.total, 3)
  assert.equal(restored.data.worlds[2].furthest, 14)
  assert.equal(restored.data.settings.volume, 0.14)
  assert.equal(restored.data.settings.quality, 'low')
  assert.ok(past.exchange(past.previous))
  assert.equal(restored.total, 1568)
  assert.equal(restored.chairs, 1)
  assert.equal(restored.data.outfit, 'hat')
  assert.equal(restored.data.settings.quality, 'low')
  assert.ok(a.store.getItem(SAVE_ID) && a.store.getItem(previousKey))
})

test('refuse truncated or inconsistent saves before touching any existing progress', () => {
  const p = new Collection(store())
  p.collect(0, [41])
  p.wear('panama')
  const raw = archive(p.data)
  const mutations = [
    (v) => (v.created = '/tmp'),
    (v) => (v.format = 'other game'),
    (v) => (v.album.ending = true),
    (v) => (v.album.clothes = [['panama']]),
    (v) => (v.album.awards = ['constructor']),
    (v) => (v.album.worlds.length = 1),
    (v) => (v.album.worlds[0].boss = true),
    (v) => (v.album.worlds[0].parts[41] = 2),
    (v) => v.album.worlds[2].parts.pop(),
    (v) => (v.album.worlds[2].parts[0] = '0'),
    (v) => (v.album.worlds[2].chairs = [9]),
    (v) => (v.album.worlds[2].opened = ['<img src=x>']),
    (v) => (v.album.stats.falls = -1),
    (v) => (v.album.outfit = '__proto__'),
    (v) => (v.album.lives = 0),
  ]
  const previous = p.store.getItem(SAVE_ID)
  for (const alter of mutations) {
    const changed = JSON.parse(raw)
    alter(changed)
    assert.equal(readArchive(JSON.stringify(changed)), undefined)
  }
  for (const s of ['{', '[3]', 'null', '', '{}', raw + ' '.repeat(limit), raw.slice(0, -1)])
    assert.equal(readArchive(s), undefined)
  assert.equal(new Albums(p).exchange(null), false)
  assert.equal(p.store.getItem(SAVE_ID), previous)
})

test('undo also works in a single tab with storage blocked', () => {
  const p = new Collection(null)
  p.collect(3, [8, 9, 10])
  const manager = new Albums(p)
  const q = new Collection(null)
  assert.equal(manager.exchange(readArchive(archive(q.data))), true)
  assert.ok(p.unsaved)
  assert.equal(p.total, 0)
  manager.exchange(manager.previous)
  assert.equal(p.total, 3)
  assert.ok(p.unsaved)
})
