import test from 'node:test'
import assert from 'node:assert/strict'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { spawn } from '../src/play/avatar.js'
import { pondLevel } from '../src/play/contour.js'

const dt = 1 / 120
function visit() {
  const log = []
  const stage = new Journey(2, new Collection({ getItem() {}, setItem() {} }), (k) => log.push(k))
  const m = stage.level.markers.find((m) => m.type === 'shark')
  const { p } = stage
  spawn(p, m.f)
  p.x += 2.21
  p.z -= 0.649
  return { stage, m, p, log }
}
test('from every point of the patrol there is one leap, one splash and no discontinuity at the turn', () => {
  for (let j = 0; j < 24; j++) {
    const { stage, m, p, log } = visit()
    for (let i = 0; i < j * 31; i++) stage.step(dt, {})
    let peak = -Infinity,
      last
    for (let i = 0; i < 740; i++) {
      stage.step(dt, i === 0 ? { use: true } : {})
      const s = m.fish
      const { x, y, z } = s
      if (last) assert.ok(Math.hypot(x - last.x, y - last.y, z - last.z) < 0.119)
      assert.ok(x > m.f.x + m.f.w * 0.5 + 1.013)
      peak = Math.max(peak, y)
      last = { x, y, z }
    }
    assert.ok(peak > pondLevel + 1.84)
    assert.equal(log.filter((k) => k === 'fintail').length, 1)
    assert.equal(log.filter((k) => k === 'dive').length, 1)
    assert.equal(p.spy, null)
  }
})
test('using the jump button can never leave Orlandina watching the pond mid-air', () => {
  const { stage, p, log } = visit()
  stage.step(dt, { use: true })
  for (let i = 0; i < 163; i++) stage.step(dt, {})
  assert.ok(p.spy)
  assert.ok(log.includes('fintail'))
  stage.step(dt, { jump: true })
  assert.equal(p.spy, null)
  assert.equal(p.floor, null)
  assert.ok(p.vy > 8)
})
test('rolling stones into the water may also summon the impostor', () => {
  const { stage, p, m, log } = visit()
  const tower = stage.level.markers.find((o) => o.type === 'cairn' && o.f === m.f)
  p.x = tower.x - 1.23
  p.z = tower.z
  p.yaw = -Math.PI * 0.5
  for (let i = 0; i < 800; i++) stage.step(dt, i === 0 ? { paw: true } : {})
  assert.ok(log.includes('plop'))
  assert.equal(log.filter((k) => k === 'dive').length, 1)
})
