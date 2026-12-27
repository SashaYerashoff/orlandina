import test from 'node:test'
import assert from 'node:assert/strict'
import { Collection, normalize } from '../src/core/collection.js'
import { archive, readArchive } from '../src/core/backup.js'
import { localDay, phrase, letters, passages, shelve, bookSize, completed } from '../src/core/dreams.js'
import { Library, libraryLayout } from '../src/play/library.js'
import { spawn } from '../src/play/avatar.js'
import { readNight } from '../tools/night.mjs'
const dt = 1 / 120
const day = 20815

test('the calendar switches at local midnight including leap days and clock changes', () => {
  for (const [month, night] of [
    [1, 28],
    [1, 29],
    [2, 31],
    [9, 27],
    [11, 31],
  ]) {
    const from = localDay(new Date(2024, month, night, 0, 1))
    assert.equal(localDay(new Date(2024, month, night, 23, 59)), from)
    assert.equal(localDay(new Date(2024, month, night + 1, 0, 1)), from + 1)
  }
  const shape = (d) => libraryLayout(d).books.map((f) => [f.x, f.z, f.phase, f.theme])
  assert.deepEqual(shape(day), shape(day))
  assert.notDeepEqual(shape(day), shape(day - 1))
  assert.equal(new Set(passages.map((p) => p[0])).size, bookSize)
  assert.ok(passages.every(([w]) => w.length === 4))
})
test('every page offers two paths in each chapter with all eight words available immediately', () => {
  const profile = new Collection(null)
  const { worlds, stats, lives, races } = structuredClone(profile.data)
  for (let n = 0; n < bookSize; n++) {
    for (const mask of [n, 15]) {
      const { s, misses } = readNight(day - n, mask, profile)
      assert.ok(s.done)
      assert.deepEqual(misses, [])
      assert.equal(s.mask, mask)
      assert.equal(s.level.books.length, 49)
      assert.equal(new Set(s.level.chapters.map((c) => c.theme)).size, 4)
      assert.equal(s.level.word, phrase(s.day, 15).replaceAll(' ', ''))
      assert.equal(s.level.chapters.filter((c) => s.mask & (1 << c.ch)).length, letters(mask))
    }
  }
  assert.equal(completed(profile.data.library), 8)
  for (const a of ['nightshift', 'softbound', 'lexicon']) assert.ok(profile.data.awards.includes(a))
  for (const [key, data] of Object.entries({ worlds, stats, lives, races }))
    assert.deepEqual(profile.data[key], data)
})
test('a single paper step catches a falling cat, permits a real jump and recharges only on a book', () => {
  const s = new Library(new Collection(null), () => {}, day)
  const { p, level: l } = s
  for (let i = 0; i < 60; i++) s.step(dt, {})
  assert.equal(s.ticks, 0)
  s.step(dt, { jump: true })
  for (let i = 0; i < 55; i++) s.step(dt, {})
  assert.ok(p.vy < 0)
  s.step(dt, { use: true })
  assert.equal(p.floor?.kind, 'sheet')
  assert.equal(p.remaining, 2)
  assert.ok(s.spent)
  const y = p.y
  s.step(dt, { jump: true })
  for (let i = 0; i < 21; i++) s.step(dt, { use: true })
  assert.ok(p.y > y + 0.54)
  assert.equal(l.sheet.y, y)
  for (let i = 0; i < 274; i++) s.step(dt, {})
  assert.equal(p.floor?.kind, 'folio')
  assert.equal(s.spent, false)
  assert.equal(l.sheet.disabled, true)
})
test('missed jumps keep the letter and return to the fork without touching lives or flags', () => {
  const profile = new Collection(null)
  profile.data.lives = 2
  const s = new Library(profile, () => {}, day)
  const { p, level: l } = s
  s.landing(l.route[3])
  s.landing(l.chapters[0].side[1])
  spawn(p, l.route[3])
  p.y = -11
  p.z += 3.44
  p.floor = null
  s.step(dt, { x: 1 })
  assert.equal(s.falls, 1)
  assert.equal(p.floor?.index, 3)
  assert.equal(s.mask, 1)
  assert.equal(profile.data.lives, 2)
  assert.equal(profile.data.stats.falls, 0)
})
test('a longer run with more letters wins, ties favour the fastest with the fewest falls', () => {
  const profile = new Collection(null)
  const save = (mask, ticks, falls) => shelve(profile, { mask, ticks, falls, day })
  assert.ok(save(1, 3700, 0))
  assert.ok(save(7, 5100, 2))
  assert.ok(!save(0, 2000, 0))
  assert.ok(save(15, 6800, 4))
  assert.ok(!save(15, 6900, 0))
  assert.ok(save(15, 6800, 3))
  assert.deepEqual(profile.data.library.log, [[day, 15, 6800, 3]])
  assert.equal(completed(profile.data.library), 1)
  for (let n = 1; n < 32; n++) shelve(profile, { day: day + n, mask: 1, ticks: 8123, falls: 6 })
  assert.equal(profile.data.library.log.length, 8)
  assert.equal(completed(profile.data.library), 1)
})
test('albums preserve the library, import previous saves and decline malformed records', () => {
  const profile = new Collection(null)
  shelve(profile, { day, mask: 15, ticks: 7990, falls: 2 })
  const text = archive(profile.data)
  assert.deepEqual(readArchive(text).data.library, profile.data.library)
  const raw = JSON.parse(text)
  delete raw.album.library
  assert.deepEqual(readArchive(JSON.stringify(raw)).data.library, { log: [], shelf: 0 })
  for (const bad of [
    [day, 31, 97, 2],
    [day, 3, -1, 0],
    [day, 4, 0, 0],
    ['!', 3, 1, 1],
    [day, 0, 5, 10],
  ]) {
    raw.album.library = { log: [bad], shelf: 1 }
    assert.equal(readArchive(JSON.stringify(raw)), undefined)
    assert.deepEqual(normalize(raw.album).library, { log: [], shelf: 1 })
  }
})
