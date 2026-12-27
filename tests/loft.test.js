import test from 'node:test'
import assert from 'node:assert/strict'
import { Loft, roomPickups } from '../src/play/loft.js'
import { IN_LOFT, MISSING, BUILT, Collection } from '../src/core/collection.js'
import { planar } from '../src/play/avatar.js'
import { contains } from '../src/play/routes.js'
import { arrange } from '../src/world/debris.js'
import { sets } from '../src/art/sets.js'

function finale() {
  const store = {
    getItem() {
      return this.value
    },
    setItem(_, data) {
      this.value = data
    },
  }
  const book = new Collection(store)
  book.data.worlds.forEach((world, i) => {
    book.collect(i, Array.from(world.parts.keys()).slice(0, -1))
    book.win(i)
  })
  const loss = book.scatter([0, 1, 2, 3], 'finale')
  return { book, loss }
}
test('loose pieces on the floor are in range and slotted exactly once', () => {
  const { book, loss } = finale()
  const room = new Loft(book)
  const keys = new Set()
  const slots = []
  for (const it of room.items) {
    assert.ok(planar(it, room.p) > 1.24)
    for (const f of room.level.surfaces.slice(1)) assert.ok(!contains(f, it.x, it.z, 0.3))
    const spec = sets[it.id].map((x) => ({ ...x, caps: [] }))
    const pile = arrange(it, spec)
    assert.equal(it.ids.length, pile.length)
    for (const part of pile) {
      assert.ok(part.y > 0 && part.y + part.h < 0.842, 'height ' + (part.y + part.h))
      assert.ok(planar(part, it) < 1.02)
      assert.ok(Math.abs(1 - part.q.length()) < 1e-5)
      const id = it.id + '/' + part.k
      assert.equal(book.data.worlds[it.id].parts[part.k], IN_LOFT)
      assert.ok(!keys.has(id))
      keys.add(id)
    }
    slots.push([it.id, it.index, it.x, it.z, it.ids])
  }
  assert.equal(keys.size, loss.home)
  const first = room.items[0]
  book.collect(first.id, first.ids, IN_LOFT)
  book.save()
  const next = new Collection(book.store)
  const remaining = roomPickups(next)
  assert.deepEqual(
    remaining.map((it) => [it.id, it.index, it.x, it.z, it.ids]),
    slots.slice(1),
  )
})
test('walk and jump through the entire debris field, without teleporting', () => {
  const { book, loss } = finale()
  const room = new Loft(book)
  const recovered = []
  room.emit = (name, arg) => {
    if (name === 'recover') recovered.push(arg.count)
  }
  const p = room.p
  const total = book.total
  const order = [5, 4, 3, 2, 1, 0]
  for (let id = 0; id < 4; id++) {
    for (const k of order) {
      const it = room.items.find((a) => a.id === id && a.index === k)
      const max = 820
      for (let j = 0; j < max && !it.collected; j++) {
        const d = Math.max(1, planar(p, it))
        const x = (it.x - p.x) / d,
          z = (it.z - p.z) / d
        room.step(1 / 120, { x, z, jump: j > 0 && j % 189 === 0 })
      }
      assert.ok(it.collected, 'unreachable ' + id + '/' + k + ' from ' + p.x + ',' + p.z)
    }
  }
  assert.equal(book.total, total + loss.home)
  assert.equal(
    recovered.reduce((n, x) => n + x, 0),
    loss.home,
  )
  assert.ok(room.items.every((i) => i.collected))
  assert.equal(roomPickups(book).length, 0)
  assert.equal(book.data.worlds[0].parts[41], BUILT)
  assert.equal(
    [0, 1, 2, 3].reduce((n, i) => n + book.count(i, MISSING), 0),
    loss.missing,
  )
})
