// An optional pointer to just one find. Keep the actual object as a target,
// so the pointer follows the tram roof, swaying bamboo or sliding platform.
import { CLOTHES, SEASONS } from '../core/catalog.js'
import { MISSING } from '../core/collection.js'
import { sections } from './atlas.js'
const { abs, hypot } = Math
const tag = (item, text, icon = 'brick', rise = 0.427) => ({ item, text, icon, rise })
const distance = (p, it) => hypot(p.x - it.x, (it.y - p.y) * 1.12, p.z - it.z)

function room(stage) {
  const { profile, level, p } = stage
  const heaps = stage.items.filter((m) => !m.collected)
  if (heaps.length) {
    const it = heaps.sort((a, b) => distance(p, a) - distance(p, b))[0]
    return tag(it, 'На полу · ' + it.ids.length, 'brick', 0.329)
  }
  if (profile.ready)
    return tag(
      level.marks.find((m) => m.type === 'album'),
      'Четыре сезона',
      'book',
      0.956,
    )
  const outstanding = level.portals.filter((m) => profile.count(m.id, MISSING))
  if (outstanding.length) {
    const it = outstanding.sort((a, b) => distance(p, a) - distance(p, b))[0]
    return tag(it, SEASONS[it.id].place, 'path', 2.176)
  }
  return null
}

export function sniff(stage) {
  if (stage.id < 0) return room(stage)
  if (stage.ending || stage.boss.fighting) return null
  const { p, id, level, profile } = stage
  let target = null,
    nearest = Infinity
  const consider = (it) => {
    if (it.gone || it.collected) return
    const d = distance(p, it)
    if (d < nearest) {
      nearest = d
      target = it
    }
  }
  for (const it of level.items) consider(it)
  for (const m of level.markers) if (m.type === 'chair' || m.type === 'clothing') consider(m)
  // A wind-up key only leaves a scent on this part of the canal.
  // Don't spoil a side quest by calling the cat across the whole city.
  if (stage.flock && !stage.sprint && !stage.flight && p.lastGround?.leg >= 7 && p.lastGround.leg <= 14) {
    for (const d of stage.flock.ducks) if (abs(p.z - d.z) < 16) consider(d)
  }
  const r = level.ferry
  if (
    r &&
    !stage.sprint &&
    !stage.flight &&
    !r.active &&
    (p.lastGround === r.f || (!r.arrived && p.lastGround?.leg >= 7 && p.lastGround.leg <= 9)) &&
    !stage.w.opened.includes('sobek') &&
    abs(p.z - r.f.z) < 13.4 &&
    distance(p, r.f) < nearest
  ) {
    const chapter = sections(profile, id, level).findLast((c) => c.index <= r.from.index)
    return { ...tag(r.f, 'Заплыв с Себеком', 'paw', 1.224), chapter }
  }
  if (!target) {
    if (!stage.w.boss) return tag(level.last, 'Золотая деталь', 'star', 1.567)
    return null
  }
  const index = target.prev?.index ?? target.f.branchOf ?? target.f.index
  const chapter = sections(profile, id, level).findLast((c) => c.index <= index)
  if (target.type === 'duck') return { ...tag(target, 'Заводной утёнок', 'paw', 1.398), chapter }
  // An unopened side room is reached by the switch first. Never send
  // someone into a wall that has to move out of the way.
  const lock = level.markers.find((m) => m.seal && !m.open && m.to === target.f)
  if (lock && p.floor !== target.f) target = lock
  const kind = target.kind ?? target.type
  const count = target.ids?.filter((n) => stage.w.parts[n] === MISSING).length
  const spot =
    kind === 'chair'
      ? tag(target, 'Стульчик', 'chair', 1.08)
      : kind === 'clothing'
        ? tag(target, CLOTHES[target.name][0], 'coat', 1.214)
        : kind === 'laser'
          ? tag(target, 'Плита у тайника', 'paw', 0.371)
          : kind === 'answer'
            ? tag(target, 'Деталь № 42')
            : kind === 'crate'
              ? tag(target, 'Ящик · ' + count, 'brick', 0.687)
              : tag(target, (kind === 'arc' ? 'В прыжке' : 'Детали') + ' · ' + count)
  spot.chapter = chapter
  return spot
}

export function location(spot, p) {
  const item = spot.item
  // A collectible more than a couple of jumps back is easiest to recover
  // by returning to a flag, particularly beyond a one-way train ride.
  const far = abs(item.z - p.z) > 15.8
  const behind = far && item.z > p.z && spot.chapter?.accessible
  return {
    far,
    behind: !!behind,
    label: far && spot.chapter && spot.chapter.accessible ? spot.chapter.name : spot.text,
  }
}

// A deliberately selected trail guides the approach one jump at a time.
// The pointer follows the live pad, including after a fall or a moving deck.
function nextPrint(stage, trail) {
  const { p } = stage
  const on = p.lastGround
  const { pads, from, flag, icon } = trail
  const i = pads.indexOf(on)
  if (i === pads.length - 1) return null
  let next, text
  if (on === from || i >= 0) {
    next = pads[i + 1]
    text =
      next === pads.at(-1) ? trail.destination : i < 0 ? (trail.dir > 0 ? 'Направо' : 'Налево') : 'Дальше'
  } else {
    next = stage.level.route.includes(on) && on.index < from.index ? stage.level.route[on.index + 1] : from
    text = next === from ? 'Здесь сверни' : 'К развилке'
  }
  return { ...tag(next, text, icon, 1.1), chapter: flag }
}
export class Scent {
  reset() {
    this.spot = this.trail = null
    this.left = 0
  }
  follow(stage, trail) {
    this.reset()
    if (!trail?.flag.accessible || stage.sprint || stage.room) return
    this.trail = trail
    this.left = Infinity
    this.tick(stage, 0)
  }
  toggle(stage) {
    if (this.spot || this.trail) {
      this.reset()
      return false
    }
    this.spot = sniff(stage)
    this.left = this.spot ? 8.2 : 0
    return !!this.spot
  }
  tick(stage, dt) {
    if (stage.level?.ferry?.active && this.spot) return this.reset()
    if (this.trail) {
      if (stage.room || stage.flight || stage.ending || stage.boss?.fighting) return this.reset()
      const aim = nextPrint(stage, this.trail)
      if (!aim) return this.reset()
      if (this.spot?.item !== aim.item) this.spot = aim
      return
    }
    const s = this.spot
    if (!s) return
    this.left -= dt
    if (this.left <= 0 || stage.boss?.fighting || stage.ending) {
      this.reset()
      return
    }
    if (s.item.collected || s.item.gone || (s.item.seal && s.item.open)) {
      this.spot = sniff(stage)
    }
  }
}
