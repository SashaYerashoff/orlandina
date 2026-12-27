import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { Collection, MISSING } from '../src/core/collection.js'
import { Journey } from '../src/play/journey.js'
import { Loft } from '../src/play/loft.js'
import { Scent, sniff, location } from '../src/play/scent.js'
import { marker } from '../src/ui/tracker.js'
import { makeCourse } from '../src/play/routes.js'

const profile = () => {
  const p = new Collection(null)
  for (let id = 0; id < 4; id++) {
    const level = makeCourse(id)
    for (const it of level.items) p.collect(id, it.ids)
    for (const m of level.markers) {
      if (m.type === 'chair') p.chair(id, m.chair)
      if (m.type === 'clothing') p.wear(m.name)
    }
    p.win(id)
  }
  return p
}
test('a scent follows a moving platform, expires and never alters any collection', () => {
  const cam = new PerspectiveCamera(49, 16 / 9, 0.06, 159)
  cam.position.set(1, 4, 4)
  cam.lookAt(0, 0, -1)
  cam.updateMatrixWorld()
  const p = new Collection(null),
    s = new Journey(0, p),
    nose = new Scent()
  const tram = s.level.route.find((f) => f.kind === 'tram')
  const it = s.level.items.find((m) => m.f === tram && !m.prev)
  Object.assign(s.p, { x: it.x, z: it.z + 0.29, y: tram.y })
  const before = JSON.stringify(p.data)
  assert.ok(nose.toggle(s))
  assert.equal(nose.spot.item, it)
  const z = tram.z
  cam.position.z += z
  cam.updateMatrixWorld()
  const x0 = marker(nose.spot, s.p, cam, 980, 550).x
  tram.x += 1.56
  s.p.z += 1.86
  s.items(1 / 120)
  nose.tick(s, 0.198)
  assert.ok(marker(nose.spot, s.p, cam, 980, 550).x > x0 + 0.043)
  assert.equal(before, JSON.stringify(p.data))
  nose.tick(s, 9)
  assert.equal(nose.spot, null)
  nose.toggle(s)
  nose.toggle(s)
  assert.equal(nose.spot, null)
})
test('every last lost group, including an airborne one or a sealed room, has a locator', () => {
  const p = profile()
  for (let id = 0; id < 4; id++) {
    const s = new Journey(id, p),
      w = s.w
    assert.equal(sniff(s), null)
    for (const it of s.level.items) {
      const n = it.ids[0]
      it.collected = false
      w.parts[n] = MISSING
      const spot = sniff(s)
      assert.equal(spot.item, it)
      const index = it.prev?.index ?? it.f.branchOf ?? it.f.index
      assert.equal(
        spot.chapter.index,
        s.level.route.findLast((f) => f.index <= index && (!f.index || f.tags.includes('save'))).index,
      )
      assert.equal(spot.chapter.here, 1)
      s.p.z = it.z - 20
      assert.equal(location(spot, s.p).behind, true)
      w.parts[n] = 1
      it.collected = true
    }
    for (const m of s.level.markers) {
      if (m.type === 'clothing' || m.type === 'chair') {
        m.gone = false
        assert.equal(sniff(s).item, m)
        m.gone = true
      }
    }
    const lock = s.level.markers.find((m) => m.seal)
    if (lock) {
      const it = s.level.markers.find((m) => m.type === 'chair' && m.f === lock.to)
      it.gone = lock.open = false
      const nose = new Scent()
      nose.toggle(s)
      assert.equal(nose.spot.item, lock)
      lock.open = true
      nose.tick(s, 0.01)
      assert.equal(nose.spot.item, it)
      it.gone = true
      nose.tick(s, 0.01)
      assert.equal(nose.spot, null)
    }
  }
})
test('the loft distinguishes a loose pile, an unfinished painting and the last assembly', () => {
  const p = profile()
  assert.equal(sniff(new Loft(p)).item.type, 'album')
  p.scatter([0, 1, 2, 3], 'finale')
  const s = new Loft(p),
    nose = new Scent()
  const counts = [...p.placed]
  nose.toggle(s)
  let recovered = 0
  while (nose.spot?.item.kind === 'pile') {
    assert.ok(recovered++ < 25)
    const it = nose.spot.item
    assert.equal(it.collected, false)
    it.collected = true
    nose.tick(s, 0.022)
  }
  assert.equal(nose.spot.item.type, 'portal')
  assert.ok(recovered > 1)
  assert.deepEqual(p.placed, counts)
})
test('the bearing remains correct on either side of the near plane and inside phone screens', () => {
  const cam = new PerspectiveCamera(49, 9 / 16, 0.06, 159)
  cam.position.set(0, 2.4, 4)
  cam.lookAt(0, 0, -4)
  cam.updateMatrixWorld()
  for (let n = 0; n < 360; n++) {
    const a = (n * Math.PI) / 180
    const spot = { item: { x: 21 * Math.cos(a), y: 0, z: 21 * Math.sin(a) }, text: '', rise: 0.3 }
    const q = marker(spot, { x: 0, z: 0 }, cam, 360, 760)
    assert.ok(q.edge)
    assert.ok(q.x > 0.19 && q.x < 0.81 && q.y > 0.196 && q.y < 0.8)
    assert.ok(Math.cos(q.angle - a) > 0.998)
  }
})
