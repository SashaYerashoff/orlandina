import test from 'node:test'
import assert from 'node:assert/strict'
import { Collection, MISSING, BUILT, IN_LOFT } from '../src/core/collection.js'
function mock() {
  const store = new Map()
  return { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) }
}
function filled(storage) {
  const profile = new Collection(storage)
  profile.data.worlds.forEach((w, i) => {
    profile.collect(i, w.parts.map((_, k) => k).slice(0, -1))
    assert.ok(!w.finished)
    profile.win(i)
  })
  return profile
}
test('completion, persistent history, recovery, legendary part and replay', () => {
  const store = mock()
  const a = filled(store)
  assert.ok(a.ready && a.won)
  const count = a.total
  const drop = a.scatter([0, 1, 2, 3], 'finale')
  assert.ok(drop.home > 0 && drop.missing > 0)
  const b = new Collection(store)
  assert.ok(b.won && b.data.ending && !b.ready)
  assert.equal(b.total + drop.home + drop.missing, count)
  assert.equal(b.data.worlds[0].parts[41], BUILT)
  for (const [i, w] of b.data.worlds.entries()) {
    const idx = Array.from(w.parts.keys())
    assert.equal(b.collect(i, idx, IN_LOFT), w.parts.length - b.count(i, MISSING) - a.placed[i])
    assert.equal(b.collect(i, idx, IN_LOFT), 0)
    assert.ok(b.collect(i, idx) > 0)
    assert.equal(b.count(i, BUILT), w.parts.length)
  }
  assert.ok(b.ready)
  b.replay()
  assert.equal(b.total, 1)
  assert.equal(b.data.worlds[0].parts[41], BUILT)
  assert.ok(b.data.awards.includes('final'))
})
test('unlimited destruction mode never mutates the collection', () => {
  const p = filled(mock())
  const before = JSON.stringify(p.data)
  p.scatter([0, 1, 2, 3], 'free')
  assert.equal(JSON.stringify(p.data), before)
})
test('a save survives denied storage and misshapen older data', () => {
  const p = new Collection({
    getItem: () => '{',
    setItem() {
      throw Error()
    },
  })
  p.collect(0, [9, 9, 10])
  p.save()
  assert.equal(p.total, 2)
  assert.equal(p.unsaved, true)
})
