import test from 'node:test'
import assert from 'node:assert/strict'
import { Collection } from '../src/core/collection.js'
import { Journey } from '../src/play/journey.js'
import { spawn } from '../src/play/avatar.js'
import { order, glyphX } from '../src/play/temple.js'

function storage() {
  let value
  return {
    getItem() {
      return value
    },
    setItem(_, data) {
      value = data
    },
  }
}
function approach(db) {
  const effects = []
  const world = new Journey(1, new Collection(db), (tag, info) => effects.push(tag))
  const m = world.level.markers.find((m) => m.type === 'riddle')
  const load = (slot, n = 30) => {
    spawn(world.p, m.f)
    world.p.x = m.x + glyphX(slot)
    world.p.z = m.z
    for (let i = 0; i < n; i++) world.step(1 / 120, {})
  }
  return { world, m, effects, load }
}
test('three inscriptions must be walked in order and holding a pad counts only once', () => {
  const db = storage()
  const { world, m, effects, load } = approach(db)
  assert.equal(m.f.locked, true)
  load(order[1])
  assert.equal(m.progress, 0)
  assert.equal(effects.filter((k) => k === 'missGlyph').length, 1)
  load(order[0], 110)
  assert.equal(m.progress, 1)
  load(order[2])
  assert.equal(m.progress, 1)
  load(order[0])
  assert.equal(m.progress, 1)
  assert.equal(effects.filter((k) => k === 'glyph').length, 1)
  world.respawn(false)
  assert.equal(m.progress, 1)
  load(order[1])
  assert.equal(m.progress, 2)
  world.profile.save()
  const next = approach(db)
  assert.equal(next.m.progress, 2)
  assert.equal(next.m.f.locked, true)
  next.load(order[2])
  assert.equal(next.m.solved, true)
  assert.equal(next.m.f.locked, false)
  assert.equal(next.effects.filter((k) => k === 'solve').length, 1)
  next.world.profile.save()
  const final = approach(db)
  assert.equal(final.m.solved, true)
  assert.equal(final.m.progress, 3)
  assert.equal(final.m.f.locked, false)
})

test('the cat seal opens from its plate, persists and does not award hidden loot remotely', () => {
  const db = storage()
  const { world, effects } = approach(db)
  const getSeal = (w) => w.level.markers.find((m) => m.seal)
  const seal = getSeal(world)
  spawn(world.p, seal.f)
  world.step(1 / 120, {})
  assert.equal(seal.open, false)
  world.p.x = seal.x
  world.p.z = seal.z
  world.step(1 / 120, {})
  world.step(1 / 120, {})
  assert.equal(seal.open, true)
  assert.equal(effects.filter((k) => k === 'passage').length, 1)
  assert.equal(world.w.chairs.length, 0)
  assert.ok(world.level.items.filter((x) => x.f === seal.to).every((x) => !x.collected))
  world.profile.save()
  assert.equal(getSeal(approach(db).world).open, true)
})

test('two mirrors need a continuous path of light, and we can resume after the first reflection', () => {
  const db = storage()
  const setup = () => {
    const { world, effects } = approach(db)
    const m = world.level.markers.find((m) => m.relay)
    const turn = (target, n) => {
      spawn(world.p, m.f)
      world.p.x = target.x
      world.p.z = target.z + 0.865
      for (let j = 0; j < n; j++) {
        world.step(1 / 120, { use: true })
        for (let k = 0; k < 19; k++) world.step(1 / 120, {})
      }
    }
    return { world, m, effects, turn }
  }
  const a = setup()
  a.turn(a.m.relay, 2)
  assert.equal(a.m.relay.angle, 0)
  assert.equal(a.m.aligned, false)
  a.turn(a.m, a.m.code)
  assert.equal(a.m.aligned, true)
  assert.equal(a.m.f.locked, true)
  assert.equal(a.effects.filter((t) => t === 'linked').length, 1)
  a.world.profile.save()
  const b = setup()
  assert.equal(b.m.aligned, true)
  assert.equal(b.m.angle, b.m.code)
  assert.equal(b.m.solved, false)
  b.turn(b.m, 4)
  assert.equal(b.m.relay.angle, 0)
  b.turn(b.m.relay, b.m.relay.code)
  assert.ok(b.m.solved)
  assert.equal(b.m.f.locked, false)
  b.world.profile.save()
  const c = setup()
  assert.ok(c.m.solved)
  assert.equal(c.m.relay.angle, c.m.relay.code)
})
