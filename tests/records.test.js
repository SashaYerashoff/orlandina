import test from 'node:test'
import assert from 'node:assert/strict'
import { Loft } from '../src/play/loft.js'
import { Collection } from '../src/core/collection.js'
import { catalogue, sleeve } from '../src/play/records.js'
import { spawn } from '../src/play/avatar.js'
import { dance } from '../tools/tustep.mjs'
const dt = 1 / 120
const inPlace = (ev = []) => {
  const s = new Loft(new Collection(null), (n, a) => ev.push([n, a]))
  spawn(s.p, s.level.shelf)
  Object.assign(s.p, { x: -6.212, z: -3.787, yaw: 1.602 })
  s.step(dt, {})
  assert.equal(s.prompt.m.type, 'gramophone')
  return s
}

test('music at the window unlocks as a collection grows', () => {
  const p = new Collection(null)
  assert.deepEqual(catalogue(p), [0, 1])
  p.collect(2, [1, 7])
  p.chair(0, 2)
  assert.deepEqual(catalogue(p), [0, 1, 2, 4])
  p.win(3)
  assert.deepEqual(catalogue(p), [0, 1, 2, 4, 5, 6])
  p.data.ending = true
  p.data.worlds[1].furthest = 9
  assert.deepEqual(
    catalogue(p),
    sleeve.map((_, n) => n),
  )
})

test('the needle cues just one record and the playlist wraps silently to the first slot', () => {
  const ev = []
  const s = inPlace(ev)
  const take = () => {
    s.step(dt, { use: true })
    for (let i = 0; i < 34; i++) s.step(dt, { use: true })
    assert.equal(s.deck.change > 0, true)
    s.step(dt, {})
    for (let i = 0; i < 278; i++) s.step(dt, {})
  }
  take()
  assert.equal(s.deck.slot, 1)
  assert.ok(s.p.vinyl)
  take()
  assert.equal(s.deck.slot, 0)
  assert.equal(s.p.vinyl, null)
  const plays = ev.filter(([n]) => n === 'music')
  assert.deepEqual(
    plays.map(([, a]) => a.name),
    ['record', 'loft'],
  )
  assert.ok(plays.every(([, a]) => a.record === true))
  assert.equal(ev.filter(([n]) => n === 'needle').length, 2)
  assert.equal(s.profile.total, 0)
})
test('the edge of the Riga picture and the gramophone each have a reachable control', () => {
  const s = inPlace()
  s.p.x = -5.775
  s.step(dt, {})
  assert.equal(s.prompt.m, s.level.portals[0])
  s.p.x = -6.325
  s.step(dt, { use: true })
  for (let i = 0; i < 133; i++) s.step(dt, {})
  assert.ok(s.p.vinyl)
  s.step(dt, { x: 1 })
  assert.ok(!s.p.vinyl)
  assert.ok(s.p.vx > 0)
  assert.equal(s.deck.slot, 1)
})
test('a two-step holds the support paws in place during the turn and keeps a soft wrist', () => {
  for (const yaw of [-3, -2, -1, 0, 1.4, 1.89, 2.139]) {
    const { grip, peak, held, slide, low, wrist } = dance(yaw, -6.852, -3.499)
    assert.ok(peak > 0.249 && held > 442)
    assert.ok(grip < 0.00001 && low > -0.00001)
    assert.ok(slide < 0.00001)
    assert.ok(wrist < 3.41)
  }
})
