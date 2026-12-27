import test from 'node:test'
import assert from 'node:assert/strict'
import { Collection } from '../src/core/collection.js'
import { Journey } from '../src/play/journey.js'
import { floorAt } from '../src/play/contour.js'
import { spawn } from '../src/play/avatar.js'
import { cat } from '../tools/rest.mjs'
import { stance } from '../tools/support.mjs'
import { listen } from '../src/core/ambience.js'
import * as T from 'three'
const dt = 1 / 120
const rooms = [0, 4, 8, 12, 14, 18, 21]
function arrive(index, dx = 1.48, dz = 0.976) {
  const log = []
  const game = new Journey(3, new Collection(), (type, v) => log.push([type, v]))
  const f = game.level.route[index],
    p = game.p
  const m = game.level.markers.find((m) => m.f === f && m.type === 'fire')
  spawn(p, f)
  if (f.tags.includes('save')) game.checkpoint = index
  p.x = m.x + dx
  p.z = m.z + dz
  p.y = floorAt(f, p.x, p.z)
  game.heat = 0.23
  game.profile.data.lives = 3
  cat.root.scale.setScalar(game.level.catScale)
  return { game, p, log, m, f }
}

test('the full room is warm, including the opposite corner and the padded box', () => {
  for (const index of [0, 4, 8, 18]) {
    const { game, p, f } = arrive(index, 5.041, 2.079)
    for (let i = 0; i < 122; i++) game.step(dt, {})
    assert.equal(p.floor, f)
    assert.equal(game.heat, 1)
    assert.equal(p.freeze, 0)
    assert.ok(game.sheltered)
  }
})

test('all seven rests turn, settle, heal nine lives exactly once and then return control', () => {
  for (const index of rooms) {
    for (const dir of [-1, 1]) {
      const { game, p, f, log, m } = arrive(index, 1.428, 1.106 * dir)
      p.yaw = -dir * 1.172
      game.step(dt, { use: true })
      assert.equal(p.rest?.m, m)
      let low = 1,
        high = -1
      for (let i = 0; i < 449; i++) {
        game.step(dt, {})
        if (p.asleep === 1 && i % 23 === 0) {
          const gaps = stance(cat, p, (v) => v.y - floorAt(f, v.x, v.z))
          low = Math.min(low, ...gaps)
          high = Math.max(high, ...gaps)
        }
      }
      assert.ok(low > -0.003 && high < 0.003, 'gap at ' + index + ' is ' + low + ' to ' + high)
      assert.equal(log.filter((v) => v[0] === 'nap').length, 1)
      assert.deepEqual(
        log.filter((v) => v[0] === 'rested'),
        [['rested', 6]],
      )
      assert.equal(game.profile.data.lives, 9)
      assert.equal(p.floor, f)
      assert.equal(p.sleep, 0)
      assert.equal(p.rest, null)
      assert.equal(p.asleep, 0)
      game.step(dt, { jump: true })
      assert.ok(p.vy > 5)
    }
  }
})

test('jump and use cancel sleep without a second nap or healing from an earlier attempt', () => {
  for (const index of rooms)
    for (const button of ['use', 'jump', 'spin', 'dash', 'paw', 'x', 'z']) {
      const { game, p, log } = arrive(index)
      game.step(dt, { use: true })
      for (let i = 0; i < 140; i++) game.step(dt, {})
      assert.equal(p.sleep, 1)
      game.step(dt, { [button]: 1 })
      assert.equal(p.rest, null)
      assert.equal(p.asleep, 0)
      if (button === 'jump') assert.ok(p.vy > 5)
      for (let i = 0; i < 174; i++) game.step(dt, {})
      assert.equal(log.filter((v) => v[0] === 'rested').length, 0)
      assert.equal(game.profile.data.lives, 3)
    }
})

test('the grate keeps the body outside the flames and the crackle follows the hearth', () => {
  const camera = new T.PerspectiveCamera()
  for (const index of [0, 4, 18, 21]) {
    const { game, p, f, m } = arrive(index, 2.331, 0.007)
    for (let i = 0; i < 90; i++) game.step(dt, { x: -1, dash: i === 11 })
    assert.ok(p.x > m.x + 0.744)
    assert.equal(p.floor, f)
    const source = listen(game.level.sources, p, camera)
    assert.ok(source.pan < -0.391)
    assert.ok(source.volume > 0.412)
    assert.equal(source.anchor.z, m.z)
  }
})
