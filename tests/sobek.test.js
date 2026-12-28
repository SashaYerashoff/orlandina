import test from 'node:test'
import { Vector3 } from 'three'
import { FollowCamera } from '../src/core/camera.js'
import assert from 'node:assert/strict'
import { Collection, BUILT, IN_LOFT } from '../src/core/collection.js'
import { archive, readArchive } from '../src/core/backup.js'
import { Journey } from '../src/play/journey.js'
import { spawn } from '../src/play/avatar.js'
import { cueFor, caughtSun } from '../src/play/sobek.js'
import { sections } from '../src/play/atlas.js'
import { Scent } from '../src/play/scent.js'
import { express } from '../src/play/express.js'
import { Collector } from '../tools/collect.mjs'

const dt = 1 / 120
function crossing() {
  const profile = new Collection({
    getItem() {
      return this.value
    },
    setItem(k, t) {
      this.value = t
    },
  })
  const events = []
  const s = new Journey(1, profile, (name) => events.push(name))
  const { ferry: r, junction, route } = s.level
  const flag = route[junction + 7]
  s.landing(flag)
  spawn(s.p, flag)
  return { s, r, flag, profile, events }
}
function start(s) {
  const r = s.level.ferry
  spawn(s.p, r.f)
  s.step(dt, { use: true })
  assert.ok(r.active)
}
// Use the same visual cues as a player. Allow a reaction time between
// the prompt and the key press. Release the key on the next frame.
function run(s, delay, second = true, step = dt) {
  const r = s.level.ferry
  let response = 0,
    release = false
  for (let j = 0; j < 1250 && r.active; j++) {
    const cue = cueFor(r, s.p)
    response = cue.ready ? response + step : 0
    const jump = response >= delay && cue.ready && (second || !!s.p.floor)
    if (jump) response = 0
    s.step(step, { jump, shortJump: release, x: 0.124, z: -0.185 })
    release = jump
    assert.equal(s.p.lastGround?.index, r.f.index)
  }
  assert.ok(r.arrived)
}

test('Two jumps and a double from the left bank lead from the flag to the last pillar and the next flag', () => {
  const { s, flag, profile, r, events } = crossing()
  const guide = new Collector(s)
  const visited = []
  const exit = s.level.route[s.level.junction + 14]
  for (let j = 0; j < 2330 && s.p.floor !== exit; j++) {
    if (visited.at(-1) !== s.p.lastFloor) visited.push(s.p.lastFloor)
    s.step(dt, guide.getInput())
  }
  assert.deepEqual(visited, [flag.index, r.from.index, r.f.index, r.to.index])
  assert.equal(s.p.floor?.index, exit.index)
  assert.equal(s.w.checkpoint, exit.index)
  assert.equal(profile.data.stats.falls, 0)
  assert.equal(events.filter((x) => x === 'sunGem').length, 3)
  assert.equal(events.filter((x) => x === 'sunRide').length, 1)
  assert.ok(!events.some((x) => ['reset', 'hurt', 'splash'].includes(x)))
  assert.equal(profile.data.outfit, 'sun')
  assert.ok(profile.data.awards.includes('sunboat'))
  assert.ok(caughtSun(s.w))
  assert.ok(r.fares.length > 0)
  for (const it of r.fares) for (const id of it.ids) assert.equal(s.w.parts[id], BUILT)
  assert.equal(s.w.parts.at(-1), 0)
})

test('Green prompts allow human timing, including short taps, a late second press and variable frame rate', () => {
  for (const [hz, lag] of [
    [120, 0.12],
    [120, 0.212],
    [60, 0.273],
    [30, 0.342],
  ]) {
    const { s, r } = crossing()
    start(s)
    run(s, lag, true, 1 / hz)
    assert.equal(r.score, 3, hz + ' Hz, ' + lag + ' s')
  }
})

test('Missing a scarab is safe. A retry earns the prize once and never vacuums up pieces from the loft', () => {
  const { s, r, profile, events, flag } = crossing()
  const missed = r.fares[1].ids[0]
  s.w.parts[missed] = IN_LOFT
  profile.recount()
  start(s)
  run(s, 0.211, false)
  assert.equal(r.score, 2)
  assert.ok(!caughtSun(s.w))
  assert.ok(!profile.data.clothes.includes('sun'))
  assert.equal(profile.data.lives, 9)
  assert.equal(s.p.floor.index, r.f.index)
  s.step(dt, {})
  assert.equal(s.prompt.label, 'Повторить заплыв')
  assert.equal(s.checkpoint, flag.index)
  for (let j = 0; j < 2; j++) {
    s.step(dt, { use: true })
    assert.ok(r.active)
    assert.equal(r.f.z, r.f.origin.z)
    assert.equal(r.score, 0)
    run(s, 0.206)
    assert.equal(r.score, 3)
    assert.equal(s.w.parts[missed], IN_LOFT)
  }
  assert.equal(events.filter((x) => x === 'wear').length, 1)
  assert.equal(events.filter((x) => x === 'recover').length, 1)
  assert.equal(s.w.opened.filter((k) => k === 'sobek').length, 1)
  assert.equal(s.w.checkpoint, flag.index)
  assert.equal(profile.data.stats.falls, 0)
})

test('The river is optional in old albums and the costume, trophy and atlas entry survive export', () => {
  const { s, profile } = crossing()
  const old = archive(profile.data)
  const chart = (p) => sections(p, 1).find((c) => c.sobek != null)
  assert.equal(chart(new Collection(null)), undefined)
  assert.equal(chart(profile).sobek, false)
  start(s)
  run(s, 0.24)
  const read = new Collection(profile.store)
  assert.equal(chart(read).sobek, true)
  const backup = readArchive(archive(read.data)).data
  assert.ok(caughtSun(backup.worlds[1]))
  assert.equal(backup.outfit, 'sun')
  assert.ok(backup.awards.includes('sunboat'))
  profile.replace(readArchive(old).data)
  assert.equal(chart(profile).sobek, false)
  assert.equal(profile.data.clothes.includes('sun'), false)
  const s2 = new Journey(1, profile)
  assert.equal(s2.p.floor.index, s.checkpoint)
  assert.equal(s2.level.ferry.score, 0)
})
test('Pausing and restarting midstream resets the entire ferry and the scent marker', () => {
  const { s, r, flag, profile } = crossing()
  spawn(s.p, r.f)
  const track = new Scent()
  assert.ok(track.toggle(s))
  assert.equal(track.spot.item.index, r.f.index)
  s.step(dt, { use: true })
  track.tick(s, dt)
  assert.equal(track.spot, null)
  for (let j = 0; j < 436; j++) s.step(dt, { jump: j === 235 })
  assert.equal(r.score, 1)
  assert.ok(r.f.z < r.f.origin.z)
  s.respawn(false)
  assert.equal(s.p.floor.index, flag.index)
  assert.equal(r.active, false)
  assert.equal(r.score, 0)
  assert.ok(!r.arrived)
  assert.equal(r.f.z, r.f.origin.z)
  assert.ok(r.gems.every((g) => !g.state))
  assert.ok(!profile.data.clothes.includes('sun'))
  assert.equal(profile.data.stats.falls, 0)
})

test('The crocodile is absent in Express, cannot be called from the dock and never leaves the channel', () => {
  const { s, r, profile } = crossing()
  const free = express(1, profile)
  assert.equal(free.level.ferry.f.disabled, true)
  for (const id of [0, 2, 3]) assert.ok(!new Journey(id, profile).level.ferry)
  spawn(s.p, r.from)
  for (let i = 0; i < 33; i++) s.step(dt, { use: true })
  assert.equal(r.active, false)
  start(s)
  while (r.active) {
    s.step(dt, { x: 1, z: 1, spin: true, dash: true })
    assert.equal(s.p.floor.index, r.f.index)
    assert.ok(r.f.z > s.level.water.far + 4 && r.f.z < s.level.water.near - 4)
    for (const boat of s.level.route.filter((f) => f.kind === 'boat')) {
      if (Math.abs(r.f.z - boat.z) < (boat.d + r.f.d) / 2) assert.ok(r.f.x + r.f.w / 2 < boat.x - boat.w / 2)
    }
  }
  assert.equal(r.score, 0)
  assert.equal(profile.data.lives, 9)
})
test('Missing the stepping stones in the Nile gives one splash and returns to a real flag', () => {
  const { s, r, profile, events, flag } = crossing()
  spawn(s.p, r.from)
  s.p.floor = null
  s.p.x = 0
  s.p.z -= 4.18
  s.p.y = s.level.water.y
  s.step(dt, {})
  assert.ok(s.p.plunge)
  for (let i = 0; i < 80; i++) s.step(dt, {})
  assert.equal(events.filter((x) => x === 'splash').length, 1)
  assert.equal(s.p.floor.index, flag.index)
  assert.equal(profile.data.lives, 8)
  assert.equal(profile.data.stats.falls, 1)
})

test('The boarding jump, rider, high scarab and old route stay visible on a tall screen with or without camera motion', () => {
  const { s, r } = crossing()
  const guide = new Collector(s)
  const views = []
  for (const motion of [true, false]) {
    for (const aspect of [360 / 844, 16 / 9]) {
      const view = new FollowCamera()
      view.aspect(aspect)
      views.push({ view, motion })
    }
  }
  const seen = new Set()
  const { p } = s
  for (let i = 0; i < 2000 && p.floor !== r.to; i++) {
    s.step(dt, guide.getInput())
    if (i % 2 !== 0) continue
    for (const { view, motion } of views) {
      view.step(s, dt * 2, {}, motion)
      const cam = view.camera
      cam.updateMatrixWorld()
      function visible(label, what, h = 0) {
        const { x, y, z } = new Vector3(what.x, what.y + h, what.z).project(cam)
        assert.ok(
          Math.abs(x) < 0.935 && Math.abs(y) < 0.807 && Math.abs(z) < 1,
          label + ' at ' + x + ', ' + y,
        )
        seen.add(label)
      }
      if (p.floor === r.from && p.x < -1.32) visible('saddle', r.f)
      if (r.active) {
        if (!motion) assert.equal(view.ferry, 0)
        visible('cat', p, 1.281)
        for (const g of r.gems)
          if (g.at - r.time < (g.high ? 1 : 0.72) && g.at - r.time > 0) visible('scarab' + g.i, g, 0.06)
      }
      if (r.arrived && p.lastGround === r.f && Math.abs(p.x - r.f.x) > 0.85) visible('exit', r.to)
    }
  }
  assert.equal(seen.size, 6)
})
