import test from 'node:test'
import assert from 'node:assert/strict'
import { across } from '../tools/bells.mjs'
import { Vector3 } from 'three'
import { cat } from '../tools/rest.mjs'
import { spawn, posePlayer } from '../src/play/avatar.js'
import { Collection } from '../src/core/collection.js'
import { archive, readArchive } from '../src/core/backup.js'
import { sections } from '../src/play/atlas.js'
import { Journey } from '../src/play/journey.js'
import { Loft } from '../src/play/loft.js'
import { bellCount, striker } from '../src/play/bells.js'

const dt = 1 / 120
const store = () => ({
  getItem() {
    return this.value
  },
  setItem(_, v) {
    this.value = v
  },
})

test('the actual front toes reach the clapper on the sound tick without overextending a joint', () => {
  const vertex = new Vector3()
  const skin = cat.skin
  const pos = skin.geometry.attributes.position
  const paw = []
  for (let j = 0; j < pos.count; j++) {
    vertex.fromBufferAttribute(pos, j)
    if (vertex.x > 0 && vertex.z < -0.31 && vertex.y < 0.199) paw.push(j)
  }
  const s = new Journey(0, new Collection(store()))
  const {
    p,
    level: {
      walk: { bell: m },
    },
  } = s
  cat.root.scale.setScalar(s.level.catScale)
  for (const distance of [1.01, 1.14, 1.25, 1.39, 1.44]) {
    for (const angle of [0, 0.38, -0.88]) {
      spawn(p, m.f)
      p.x = m.x + distance * Math.sin(angle)
      p.z = m.z + distance * Math.cos(angle)
      m.at = -10
      for (let j = 0; j < 21 && m.at < 0; j++) {
        s.step(dt, { paw: !j })
        posePlayer(p, cat)
        for (const { limb, solution } of cat.legs) {
          assert.ok(solution.elbow >= limb.bend[0] && solution.elbow <= limb.bend[1])
          assert.ok(solution.flexion >= limb.wrist[0] && solution.flexion <= limb.wrist[1])
        }
      }
      assert.equal(m.at, s.time)
      cat.root.updateMatrixWorld(true)
      cat.skeleton.update()
      const target = new Vector3(m.x, m.y + striker.height, m.z)
      let distanceToToe = Infinity
      for (const i of paw) {
        skin.getVertexPosition(i, vertex).applyMatrix4(cat.root.matrixWorld)
        distanceToToe = Math.min(distanceToToe, vertex.distanceTo(target))
      }
      assert.ok(Math.abs(distanceToToe - striker.radius) < 0.012, 'distance ' + distanceToToe)
    }
  }
})

for (let id = 0; id < 4; id++) {
  test('side path ' + id + ' can be entered, played and exited over twelve platform phases', () => {
    for (let i = 0; i < 12; i++) {
      const { stage: s, ev } = across(id, i * 0.347)
      assert.equal(s.p.floor.index, s.level.walk.exit)
      assert.deepEqual(ev, ['keepsake', 'bell'])
      assert.equal(s.profile.data.stats.falls, 0)
      assert.equal(s.level.walk.bell.found, true)
    }
  })
}
test('bells are optional, have one slot each, remain playable and survive an album transfer', () => {
  const saved = store()
  const profile = new Collection(saved)
  const before = profile.data.worlds.map((w) => w.parts.length)
  for (let id = 0; id < 4; id++) {
    const { stage } = across(id, 0, profile)
    assert.equal(bellCount(profile), id + 1)
    assert.equal(profile.data.awards.includes('bells'), id === 3)
    const { ev } = across(id, 0.164, profile)
    assert.deepEqual(ev, ['bell'])
    const w = profile.data.worlds[id]
    assert.equal(w.opened.filter((k) => k === 'bell').length, 1)
    w.furthest = stage.level.walk.entry
    assert.ok(sections(profile, id).some((c) => c.bell?.includes(stage.level.walk.name)))
    assert.equal(w.parts.length, before[id])
  }
  profile.touch(true)
  const copy = new Collection(saved)
  assert.equal(bellCount(copy), 4)
  assert.equal(bellCount(readArchive(archive(copy.data))), 4)
  const playing = []
  const loft = new Loft(copy, (name, m) => {
    if (name === 'bell') playing.push(m.id)
  })
  for (const portal of loft.level.portals) {
    spawn(loft.p, loft.level.shelf)
    loft.p.x = portal.x
    loft.step(dt, { spin: true })
    loft.step(dt, { paw: true })
  }
  assert.deepEqual(playing, [0, 1, 2, 3])
})

test('the first bell responds to a nearby spin, never a distant or airborne swipe', () => {
  const s = new Journey(0, new Collection(store()))
  const {
    p,
    level: { walk },
  } = s
  spawn(p, walk.bell.f)
  p.z += 1.322
  for (let i = 0; i < 80; i++) s.step(dt, { paw: i === 0 })
  assert.equal(bellCount(s.profile), 0)
  p.z = walk.bell.z + 1.316
  s.step(dt, { jump: true, spin: true })
  assert.equal(bellCount(s.profile), 0)
  spawn(p, walk.bell.f)
  p.z += 0.477
  s.step(dt, { spin: true })
  assert.equal(bellCount(s.profile), 1)
})
