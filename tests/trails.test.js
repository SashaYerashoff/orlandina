import test from 'node:test'
import assert from 'node:assert/strict'
import { Collection, BUILT } from '../src/core/collection.js'
import { hiddenWays, sections, trailFor } from '../src/play/atlas.js'
import { Journey } from '../src/play/journey.js'
import { Scent } from '../src/play/scent.js'
import { steer } from '../tools/traverse.mjs'
import { waysScreen } from '../src/ui/menu.js'
const dt = 1 / 120
for (let id = 0; id < 4; id++) {
  test('secret map reveals only visited flags and counts six keepsakes in painting ' + id, () => {
    const p = new Collection(null)
    const w = p.data.worlds[id]
    const open = hiddenWays(p, id)
    assert.equal(open.filter((t) => t.flag.accessible).length, 1)
    assert.equal(trailFor(p, id, 'mail1'), undefined)
    assert.equal(trailFor(p, id, 'nonexistent'), undefined)
    const stage = new Journey(id, p)
    const before = waysScreen(p, id, stage)
    assert.equal(before.focus, 'seek-' + id + '-' + open[0].key)
    assert.ok(!before.html.includes(open.at(-1).title))
    w.boss = true
    w.parts.fill(BUILT)
    let rows = sections(p, id)
    assert.ok(rows.some((c) => c.finished && !c.explored))
    assert.ok(rows.every((c) => c.explored || c.clue !== 'Здесь всё собрано.'))
    assert.equal(
      rows.reduce((n, c) => n + c.mementos, 0),
      6,
    )
    w.opened.push('mail-0', 'mail-1', 'mail-2', 'bell', 'inlay')
    assert.equal(
      hiddenWays(p, id).reduce((n, c) => n + c.count, 0),
      5,
    )
    assert.equal(waysScreen(p, id, stage).focus, 'seek-' + id + '-glass')
    w.opened.push('inlay-star')
    rows = sections(p, id)
    assert.equal(
      rows.reduce((n, c) => n + c.taken, 0),
      6,
    )
    assert.ok(rows.every((c) => !c.finished || c.explored))
    assert.equal(hiddenWays(p, id).filter((t) => t.found).length, 5)
  })
  test('all five voluntary trails guide a real cat from the matching flag in painting ' + id, () => {
    const profile = new Collection(null)
    const w = profile.data.worlds[id]
    w.furthest = 44
    for (const choice of hiddenWays(profile, id)) {
      const stage = new Journey(id, profile, () => {}, false, choice.flag.index)
      assert.equal(stage.checkpoint, choice.flag.index)
      const trail = trailFor(profile, id, choice.key, stage.level)
      const search = new Scent()
      search.follow(stage, trail)
      assert.ok(search.spot)
      search.tick(stage, 10)
      assert.ok(search.spot)
      const p = stage.p
      let prev,
        wait = 0,
        air = 0,
        doubled
      const seen = []
      for (let j = 0; j < 1800 && search.spot; j++) {
        const target = search.spot.item
        if (seen.at(-1) !== target.index) seen.push(target.index)
        if (prev !== p.lastGround) {
          prev = p.lastGround
          wait = stage.time
          air = null
          doubled = false
        }
        let i = steer(p, target.x, target.z)
        if (p.floor) {
          const edge = Math.min(prev.w * 0.5 - Math.abs(p.x - prev.x), prev.d * 0.5 - Math.abs(p.z - prev.z))
          if (stage.time - wait < 0.39) i = steer(p, prev.x, prev.z)
          else if (edge < 0.68) {
            i.jump = true
            air = stage.time
          }
        } else if (air !== null && !doubled && stage.time - air > 0.321) {
          i.jump = true
          doubled = true
        }
        if (stage.prompt?.m.kind === 'crate') i.paw = true
        stage.step(dt, i)
        search.tick(stage, dt)
      }
      const sequence = stage.level.route
        .slice(stage.checkpoint + 1, trail.from.index + 1)
        .concat(trail.pads)
        .map((f) => f.index)
      assert.deepEqual(seen, sequence, choice.key + ' / ' + seen.join(',') + ' vs ' + sequence.join(','))
      assert.equal(p.floor?.index, trail.goal.f.index, choice.key)
      assert.ok(!search.spot && !search.trail)
      assert.equal(profile.data.stats.falls, 0)
      assert.deepEqual(w.opened, [])
    }
  })
}
test('sniff cancels a guided walk without collecting the destination', () => {
  const p = new Collection(null)
  const s = new Journey(0, p)
  const track = new Scent()
  track.follow(s, trailFor(p, 0, 'bell', s.level))
  assert.ok(track.spot)
  assert.equal(track.toggle(s), false)
  assert.ok(!track.spot && !track.trail)
  track.tick(s, 0.5)
  assert.ok(!track.spot)
  assert.ok(track.toggle(s))
  assert.ok(track.left < 9)
})
