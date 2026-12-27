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
  if (!target) {
    if (!stage.w.boss) return tag(level.last, 'Золотая деталь', 'star', 1.567)
    return null
  }
  const index = target.prev?.index ?? target.f.branchOf ?? target.f.index
  const chapter = sections(profile, id, level).findLast((c) => c.index <= index)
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

export class Scent {
  reset() {
    this.spot = null
    this.left = 0
  }
  toggle(stage) {
    if (this.spot) {
      this.reset()
      return false
    }
    this.spot = sniff(stage)
    this.left = this.spot ? 8.2 : 0
    return !!this.spot
  }
  tick(stage, dt) {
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
