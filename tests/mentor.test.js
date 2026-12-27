import test from 'node:test'
import assert from 'node:assert/strict'
import { Loft } from '../src/play/loft.js'
import { Collection } from '../src/core/collection.js'
import { advice, perch, duration } from '../src/play/mentor.js'
import { planar, spawn, shortest } from '../src/play/avatar.js'
import { besideMaz } from '../tools/chat.mjs'

const dt = 1 / 120
function arrive(events = []) {
  const stage = new Loft(new Collection(null), (e) => events.push(e))
  const { p } = stage
  p.x = -5.122
  p.z = -1.613
  let max = 0
  for (let j = 0; j < 263; j++) {
    const before = p.yaw
    stage.step(dt, { jump: j === 0 || j === 33, x: j < 34 ? -1 : 0, z: j < 34 ? -0.196 : 0 })
    if (p.floor?.kind === 'arm') max = Math.max(max, Math.abs(shortest(p.yaw - before)) / dt)
  }
  assert.equal(p.floor, stage.level.edges[0])
  assert.ok(max > 1 && max <= 6)
  stage.step(dt, { use: true })
  assert.ok(p.consult)
  return stage
}
test('from five running starts, all paws rest on the curved velvet and wrists stay loose', () => {
  for (const h of [21, 25, 30, 34, 41]) {
    const [, kind, n, lower, upper, flex] = besideMaz(h)
    assert.equal(kind, 'arm')
    assert.ok(n > 700 && lower > -0.0001 && upper < 0.0001)
    assert.ok(flex < 4)
  }
})
test('listening turns her head without turning the feet and triggers a single reply', () => {
  const events = []
  const s = arrive(events)
  const { p } = s
  const angle = p.yaw
  for (let i = 0; i < Math.ceil((duration + 0.3) / dt); i++) {
    s.step(dt)
    assert.ok(Math.abs(shortest(p.yaw - angle)) < 0.001)
    if (i === 240) assert.ok(Math.abs(p.consult.turn) > 0.8)
  }
  assert.equal(p.consult, null)
  assert.equal(events.filter((e) => e === 'reply').length, 1)
  assert.equal(events.filter((e) => e === 'maz').length, 1)
})
test('consulting Maz never prevents jumping, attacking or leaving', () => {
  for (const i of [{ jump: true }, { x: 1 }, { z: -0.15 }, { paw: true }, { dash: true }, { spin: true }]) {
    const s = arrive()
    s.step(dt, i)
    assert.equal(s.p.consult, null)
    assert.ok(s.talking < 0.5)
    if (i.jump) assert.ok(!s.p.floor && s.p.vy > 0)
  }
})
test('the top of the chair is reachable and the velvet seat is occupied', () => {
  const s = arrive()
  s.step(dt)
  const { p, level } = s
  const m = perch(level)
  for (let i = 0; i < 173; i++) {
    s.step(dt, { jump: i === 0, x: i < 34 ? -0.923 : 0, z: i < 34 ? -0.384 : 0 })
    if (p.y > level.chair.y && p.y < m.y + 0.464) assert.ok(planar(m, p) >= 1.032 - 1e-6)
  }
  assert.equal(p.floor?.kind, 'tuft')
  spawn(p, level.chair)
  s.step(dt)
  assert.ok(planar(p, m) >= 1.032 - 1e-6)
})
test('Maz notices new mischief, the last destination, and a cat in need of rest', () => {
  const s = new Loft(new Collection(null), undefined, 2)
  s.profile.data.lives = 2
  assert.match(advice(s), /батареи/)
  assert.match(advice(s), /плавником/)
  for (const [i, pattern] of [/Чай/, /натюрморт/, /Кисти/].entries()) {
    s.level.trinkets[i].dropped = true
    assert.match(advice(s), pattern)
  }
  s.chairsDown = 0.8
  assert.match(advice(s), /присесть/)
  s.profile.award('answer')
  assert.match(advice(s), /Сорок два/)
})
