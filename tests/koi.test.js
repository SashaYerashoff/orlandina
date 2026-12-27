import test from 'node:test'
import assert from 'node:assert/strict'
import { makeShoal, scatter, current } from '../src/play/shoal.js'
import { pondLevel } from '../src/play/contour.js'
import { carp } from '../src/art/nishiki.js'
const dt = 1 / 120
const point = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
test('a koi dives at the point of impact, escapes the ring and rejoins the current', () => {
  const fish = makeShoal(),
    calm = makeShoal()
  const first = fish[2],
    other = calm[2]
  const { x, z, stroke } = first
  scatter(fish, x, z)
  assert.ok(first.alarm > 0.8)
  for (let i = 1; i <= 1280; i++) {
    current(fish, i * dt, dt)
    current(calm, i * dt, dt)
    if (i === 17) assert.ok(first.y < other.y - 0.076)
    if (i === 49) {
      assert.ok(first.stroke - stroke > other.stroke - stroke)
      assert.ok(point(first, other) > 0.639)
    }
    assert.equal(point(fish[14], calm[14]), 0)
    for (const f of fish) {
      assert.ok(f.y < pondLevel - 0.155 && f.y > -0.981 && Number.isFinite(f.yaw))
      assert.ok(Math.abs(f.x) < 8)
    }
  }
  assert.ok(point(first, other) < 0.002)
})
test('swimmers return on entering the visible stretch of the pond again', () => {
  const school = makeShoal()
  const f = school[0]
  current(school, 1, dt, { z: -127 })
  assert.equal(f.yaw, undefined)
  current(school, 2, dt, { z: 0 })
  assert.ok(Number.isFinite(f.yaw))
})
test('continuous carp surface, fins and barbels have valid indices and distinct UV zones', () => {
  const g = carp()
  for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
  const uv = g.attributes.uv
  const zones = new Set()
  for (let i = 0; i < g.index.count; i += 3) {
    const key = (j) => Math.floor(uv.getY(g.index.getX(i + j)) / 3)
    assert.equal(key(0), key(1))
    assert.equal(key(1), key(2))
    zones.add(key(0))
  }
  assert.equal(zones.size, 5)
  g.dispose()
})

import { listen } from '../src/core/ambience.js'
import { cascades } from '../src/play/contour.js'
import { PerspectiveCamera } from 'three'
test('the sound of the falls follows the camera and disappears beyond the garden', () => {
  const camera = new PerspectiveCamera()
  const p = { x: 0, y: 0, z: -8 }
  camera.updateMatrixWorld(true)
  const start = listen(cascades, p, camera)
  assert.ok(start.pan > 0.42 && start.volume > 0.07)
  p.x = 5
  p.z = -15.43
  const near = listen(cascades, p, camera)
  assert.ok(near.volume > 2 * start.volume)
  camera.rotation.y = Math.PI
  camera.updateMatrixWorld(true)
  const left = listen(cascades, p, camera)
  assert.ok(Math.abs(left.pan + near.pan) < 0.001)
  p.z = -74
  assert.equal(listen(cascades, p, camera).volume, 0)
  p.z = -118
  assert.equal(listen(cascades, p, camera).anchor, cascades[1])
})
