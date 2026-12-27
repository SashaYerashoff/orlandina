import test from 'node:test'
import assert from 'node:assert/strict'
import { travel } from '../tools/traverse.mjs'
import { makeCourse } from '../src/play/routes.js'
import { sets } from '../src/art/sets.js'
import { SEASONS } from '../src/core/catalog.js'

for (const { id, count, place } of SEASONS) {
  test(place + ' distributes each part exactly once, with gold reserved for the boss', () => {
    const level = makeCourse(id),
      kit = sets[id]
    assert.equal(kit.length, count)
    for (const p of kit) {
      for (const key of ['w', 'h', 'd', 'x', 'y', 'z', 'r']) assert.ok(Number.isFinite(p[key]))
      assert.ok(p.w > 0 && p.h > 0 && p.d > 0)
    }
    assert.deepEqual(
      level.items.flatMap((it) => it.ids).sort((a, b) => a - b),
      Array.from({ length: count - 1 }, (_, i) => i),
    )
    assert.ok(level.items.every((it) => it.ids.length > 0))
    assert.deepEqual(
      level.markers.filter((m) => m.type === 'chair').map((m) => m.chair),
      [0, 1, 2],
    )
  })
  test(place + ' is traversable with normal inputs at five phases of the scenery', () => {
    for (const offset of [0, 0.5, 1.7, 2.1, 3.8]) {
      const { run, data, events } = travel(id, { offset })
      assert.equal(run.ended, true)
      assert.equal(data.data.stats.falls, 0)
      assert.equal(run.w.boss, true)
      assert.equal(events.filter((e) => e[0] === 'bossHit').length, 3)
      assert.ok(data.total > count * 0.5)
      assert.equal(run.w.finished, false)
      if (id === 1) assert.equal(events.filter((e) => e[0] === 'solve').length, 3)
    }
  })
}
