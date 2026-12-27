import test from 'node:test'
import assert from 'node:assert/strict'
import { Collection } from '../src/core/collection.js'
import { archive, readArchive, limit } from '../src/core/backup.js'
import { tape, record, clockText, hz, replayPoint, scoreTicks, tier } from '../src/core/records.js'
import { express } from '../src/play/express.js'
import { spawn } from '../src/play/avatar.js'
import { Pilot } from '../tools/traverse.mjs'
import { pilotMail } from '../tools/post.mjs'

const dt = 1 / hz
test('All four express routes finish before the boss, leave campaign state alone and yield playable personal records', () => {
  const saved = new Map()
  const store = { getItem: (k) => saved.get(k), setItem: (k, v) => saved.set(k, v) }
  const profile = new Collection(store)
  profile.data.worlds[0].checkpoint = profile.data.worlds[0].furthest = 8
  profile.data.worlds[0].opened.push('mail-0')
  profile.data.lives = 3
  const story = structuredClone(profile.data.worlds)
  for (let id = 0; id < 4; id++) {
    const events = []
    const s = express(id, profile, (k) => events.push(k))
    const bot = new Pilot(s)
    for (let i = 0; i < 64; i++) s.step(dt, {})
    assert.equal(s.time, 0)
    assert.equal(s.sprint.running, false)
    const points = []
    for (let j = 0; j < hz * 120 && !s.sprint.done; j++) {
      if (j % 12 === 0) points.push({ x: s.p.x, y: s.p.y, z: s.p.z })
      s.step(dt, bot.getInput())
    }
    assert.ok(s.sprint.done)
    assert.equal(s.sprint.falls, 0)
    assert.equal(events.filter((n) => n === 'finishRace').length, 1)
    assert.ok(!events.includes('bossIntro'))
    assert.ok(s.p.floor === s.level.last)
    const best = profile.data.races[id]
    assert.ok(best)
    assert.equal(best.bonus, 0)
    assert.equal(tier(id, scoreTicks(best)), 0)
    assert.equal(best.splits.length, 3)
    const repeat = express(id, profile, undefined, false)
    assert.equal(repeat.sprint.echo, false)
    assert.ok(repeat.sprint.best === best)
    for (const [i, p] of points.entries()) {
      const q = replayPoint(best, i * 12)
      assert.ok(q)
      assert.ok(Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < 0.061)
    }
    assert.equal(replayPoint(best, best.ticks + 1), undefined)
    assert.deepEqual(profile.data.worlds, story)
    assert.equal(profile.data.lives, 3)
    assert.equal(profile.data.stats.falls, 0)
    assert.deepEqual(new Collection(store).data, profile.data)
    assert.deepEqual(readArchive(archive(profile.data)).data, profile.data)
    const time = s.time
    s.step(dt, { x: 1 })
    assert.equal(s.time, time)
  }
  assert.ok(profile.data.awards.includes('sprinter'))
  assert.ok(profile.data.awards.includes('comet'))
  const prev = structuredClone(profile.data.races[1])
  const s = express(1, profile)
  s.step(dt, { x: 1 })
  s.respawn()
  for (let j = 0; j < 20 * hz; j++) s.step(dt, {})
  const bot = new Pilot(s)
  for (let j = 0; j < hz * 140 && !s.sprint.done; j++) s.step(dt, bot.getInput())
  assert.ok(s.sprint.done)
  assert.ok(!s.sprint.faster)
  assert.deepEqual(profile.data.races[1], prev)
  assert.deepEqual(profile.data.worlds, story)
})
test('Perfect flights pay 3, 4 and 5 seconds at most once in a trial and never unlock story stamps', () => {
  const profile = new Collection(null)
  const s = express(2, profile)
  for (const lane of s.level.lanes) {
    for (const success of [false, true, true]) {
      const old = s.sprint.bonus
      const first = success && !s.sprint.flights.has(lane.n)
      spawn(s.p, lane.from)
      const get = pilotMail(s, lane, success)
      for (let j = 0; j < 1600 && s.p.floor !== lane.to; j++) s.step(dt, get())
      assert.ok(s.p.floor === lane.to)
      assert.equal(s.sprint.bonus - old, first ? 3 + lane.n : 0)
      for (let t = 0; t < 208; t++) s.step(dt, {})
    }
  }
  assert.equal(s.sprint.score, s.sprint.ticks - 12 * hz)
  assert.deepEqual(profile.data, new Collection(null).data)
})
test('Long runs, including gaps after a fall, always fit an album. Old exports retain their exact progress.', () => {
  const t = tape()
  for (let j = 0; j <= hz * 901; j++) {
    if (j >= 132 && j < 190) continue
    t.add({ x: 1.41, y: 3.72, z: -j / (hz * 3) }, j)
  }
  const profile = new Collection(null)
  const old = JSON.parse(archive(profile.data))
  delete old.album.races
  assert.deepEqual(readArchive(JSON.stringify(old)).data, profile.data)
  const best = { ticks: hz * 901, bonus: 7, splits: [23000, 56000, 84000], ...t.finish() }
  assert.deepEqual(record(best), best)
  assert.ok(best.stride > 12)
  assert.ok(Math.abs(replayPoint(best, 12000).z + 100 / 3) < 0.071)
  profile.data.races.fill(best)
  const text = archive(profile.data)
  assert.ok(text.length < limit)
  assert.deepEqual(readArchive(text).data, profile.data)
  for (const change of [
    { bonus: 99 },
    { ticks: '1' },
    { track: 'invalid' },
    { splits: [] },
    { stride: 11 },
  ]) {
    const broken = JSON.parse(text)
    Object.assign(broken.album.races[2], change)
    assert.equal(readArchive(JSON.stringify(broken)), undefined)
  }
  assert.equal(clockText(hz * 131.5), '2:11,50')
})
