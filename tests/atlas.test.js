import test from 'node:test'
import assert from 'node:assert/strict'
import { sections } from '../src/play/atlas.js'
import { Journey } from '../src/play/journey.js'
import { Collection, MISSING, BUILT, IN_LOFT } from '../src/core/collection.js'
import { SEASONS } from '../src/core/catalog.js'
import { collect } from '../tools/collect.mjs'

const store = () => ({
  getItem() {
    return this.value
  },
  setItem(k, data) {
    this.value = data
  },
})
for (const site of SEASONS) {
  test(site.place + ' maps every item to a chapter and cannot skip a locked flag', () => {
    const book = new Collection(store())
    const { id } = site
    const sum = (rows, key) => rows.reduce((n, c) => n + c[key], 0)
    const fresh = sections(book, id)
    assert.equal(sum(fresh, 'here'), site.count)
    assert.equal(sum(fresh, 'chairs'), 3)
    assert.equal(sum(fresh, 'clothes'), [0, 1, 0, 6][id])
    assert.equal(fresh.filter((c) => c.accessible).length, 1)
    assert.ok(fresh.every((c) => c.name && c.total > 0))
    assert.ok(fresh.at(-1).gold)
    const locked = new Journey(id, book, undefined, false, fresh.at(-1).index)
    assert.equal(locked.checkpoint, 0)
    const previous = fresh[0],
      following = fresh[1]
    const arc = locked.level.items.find((a) => a.kind === 'arc' && a.f.index === following.index)
    book.collect(id, arc.ids)
    const after = sections(book, id)
    assert.equal(after[0].here, previous.here - arc.ids.length)
    assert.equal(after[1].here, following.here)
    const { run } = collect(id, { profile: book })
    assert.ok(run.ended)
    const full = sections(book, id)
    assert.ok(full.every((c) => c.finished && c.accessible && c.total === c.built))
    book.scatter([id], 'story')
    const scattered = sections(book, id)
    assert.equal(sum(scattered, 'here'), book.count(id, MISSING))
    assert.equal(sum(scattered, 'home'), book.count(id, IN_LOFT))
    assert.equal(sum(scattered, 'built'), book.count(id, BUILT))
    assert.equal(sum(scattered, 'total'), site.count)
    for (const c of scattered) {
      const travel = new Journey(id, book, undefined, false, c.index)
      const reload = new Journey(id, new Collection(book.store))
      assert.equal(travel.checkpoint, c.index)
      assert.equal(reload.p.lastGround.index, c.index)
      assert.equal(reload.boss.dead, true)
      if (id === 0 && c.index !== 0) assert.ok(!reload.tryDry)
    }
  })
}
test('the first of several jumps is attached to the right flag after crossing a checkpoint', () => {
  const book = new Collection(store())
  const run = new Journey(0, book)
  const first = sections(book, 0)[1]
  run.landing(run.level.route[first.index])
  const travel = new Journey(0, new Collection(book.store))
  assert.equal(travel.checkpoint, first.index)
  assert.ok(travel.tryDry)
  const retrace = new Journey(0, book, undefined, true)
  assert.equal(retrace.checkpoint, 0)
  const map = sections(new Collection(book.store), 0)
  assert.ok(map[1].accessible && !map[2].accessible)
  const next = new Journey(0, book, undefined, false, map[1].index)
  assert.equal(next.checkpoint, map[1].index)
  assert.ok(!next.tryDry)
})
