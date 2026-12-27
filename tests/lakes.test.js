import test from 'node:test'
import assert from 'node:assert/strict'
import { makeCourse, contains } from '../src/play/routes.js'
import { iceDistance, iceRim, lakeAt, inlets } from '../src/play/lakes.js'
import { lakeGeometry } from '../src/world/ice.js'
import { spawn } from '../src/play/avatar.js'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
const dt = 1 / 120

test('every edge in the frozen lake mesh separates a valid landing from open water', () => {
  const level = makeCourse(3)
  let n = 0
  for (const zone of inlets) {
    const tiles = level.surfaces.filter((f) => f.kind === 'ice' && lakeAt(f.z) === zone)
    const shape = lakeGeometry(zone, tiles)
    const v = shape.attributes.position
    let at = 0
    const centre = (zone.far + zone.near) * 0.5
    for (const f of tiles) {
      const rim = iceRim(f)
      assert.equal(contains(f, f.x, f.z), true)
      assert.equal(contains(f, f.x + f.w * 0.5, f.z + f.d * 0.5), false)
      at++
      for (let i = 0; i < rim.length; i++) {
        const a = at + i,
          b = at + ((i + 1) % rim.length)
        const x = (v.getX(a) + v.getX(b)) * 0.5
        const z = centre - (v.getY(a) + v.getY(b)) * 0.5
        assert.ok(Math.abs(v.getZ(a) + zone.ice - f.y - 0.002) < 1e-6)
        assert.ok(Math.abs(iceDistance(f, x, z)) < 0.000003)
        const { nx, nz } = rim[i]
        assert.ok(contains(f, x - 0.01 * nx, z - 0.01 * nz))
        assert.ok(!contains(f, x + 0.01 * nx, z + 0.01 * nz))
        n++
      }
      at += rim.length
    }
    assert.equal(v.count, at + 4)
    for (let i = at; i < v.count; i++) assert.ok(Math.abs(v.getZ(i) + zone.ice - zone.y) < 1e-6)
    shape.dispose()
  }
  assert.equal(n, 560)
})

test('missed jumps on both sides land at the lake surface and cost exactly one life', () => {
  for (const index of [2, 3, 9, 16, 17]) {
    for (const dir of [-1, 1]) {
      const log = []
      const game = new Journey(3, new Collection(), (type, v) => log.push([type, v?.y]))
      const f = game.level.route[index],
        p = game.p
      game.checkpoint = index > 15 ? 14 : index > 8 ? 8 : 0
      spawn(p, f)
      p.x += dir * (f.w / 2 - 0.022)
      for (let i = 0; i < 80 && !p.plunge; i++) game.step(dt, { x: dir })
      assert.ok(p.plunge)
      const { y } = lakeAt(p.z)
      assert.equal(p.y, y)
      assert.equal(game.profile.data.lives, 9)
      game.step(dt, { jump: true, spin: true })
      assert.ok(p.y < y)
      for (let i = 0; i < 72 && p.plunge; i++) game.step(dt, { jump: true })
      assert.equal(log.filter((v) => v[0] === 'splash' && v[1] === y).length, 1)
      assert.equal(log.filter((v) => v[0] === 'reset').length, 1)
      assert.equal(game.profile.data.lives, 8)
      assert.equal(game.profile.data.stats.falls, 1)
      assert.equal(game.heat, 1)
      assert.equal(p.plunge, null)
      assert.equal(p.floor.index, game.checkpoint)
      assert.ok(p.shake)
      game.step(dt, { jump: true })
      assert.ok(p.vy > 5)
    }
  }
})

import { skidStudy } from '../tools/skate.mjs'
test('outstretched wrists stay neutral and all four paws plane over the ice together', () => {
  let touches = 0
  for (const a of [0, 1.571, -2.61, Math.PI]) {
    const { n, lo, hi, flex, clearance, slip, brake, elbow, maxArm } = skidStudy(2, a)
    touches += n
    assert.ok(lo > -0.0002 && hi < 0.0002)
    assert.ok(flex < 8.5 && clearance > 0.14)
    assert.ok(elbow > 18 && maxArm < 80)
    if (a === Math.PI) assert.ok(brake > 0.85)
    if (a === 1.571) assert.ok(slip > 0.8)
  }
  assert.ok(touches > 1920)
})

import { cat } from '../tools/rest.mjs'
import { posePlayer } from '../src/play/avatar.js'
import { Tracks } from '../src/art/tracks.js'
import { registerGround } from '../src/art/gravel.js'
import { driftShape } from '../src/art/snowpack.js'

test('all four imprints on the shuttle follow its mesh rather than smearing over ice', () => {
  const game = new Journey(3, new Collection(), () => {})
  const f = game.level.route[10],
    p = game.p
  const tracks = new Tracks(),
    snow = registerGround(f)
  const drift = driftShape(f)
  const { position, uv } = drift.attributes
  for (let i = 0; i < position.count; i++) {
    assert.ok(Math.abs((uv.getX(i) - 0.5) * f.w - position.getX(i)) < 0.000002)
    assert.ok(Math.abs((0.5 - uv.getY(i)) * f.d - position.getZ(i)) < 0.000002)
  }
  drift.dispose()
  spawn(p, f)
  cat.root.scale.setScalar(game.level.catScale)
  const offset = p.x - f.x
  let lo = Infinity,
    hi = -Infinity,
    field
  // Start at the turning point, so one full crossing fits before
  // Orlandina starts kneading in her idle animation.
  game.time = 1.111
  for (let i = 0; i < 300; i++) {
    game.step(dt, {})
    posePlayer(p, cat)
    tracks.step(cat, p)
    assert.equal(p.floor, f)
    assert.ok(Math.abs(p.x - f.x - offset) < 1e-6)
    if (i === 2) {
      assert.equal(snow.n, 4)
      assert.ok(snow.field.some((v) => v < 80))
      field = snow.field.slice()
    }
    lo = Math.min(lo, p.x)
    hi = Math.max(hi, p.x)
  }
  assert.ok(hi - lo > 2.2)
  assert.equal(snow.n, 4)
  assert.deepEqual(snow.field, field)
  snow.texture.dispose()
})
