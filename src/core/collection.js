import { readLibrary } from './dreams.js'
import { record } from './records.js'
import { AWARDS, CHAIR_COUNT, CLOTHES, SEASONS, SAVE_ID, hash } from './catalog.js'

export const MISSING = 0,
  BUILT = 1,
  IN_LOFT = 2
const stage = ({ count }) => ({
  parts: Array(count).fill(MISSING),
  boss: false,
  finished: false,
  chairs: [],
  checkpoint: 0,
  furthest: 0,
  scraps: 0,
  opened: [],
  wet: false,
})
function empty() {
  return {
    version: 1,
    worlds: SEASONS.map(stage),
    races: SEASONS.map(() => null),
    library: readLibrary(),
    clothes: [],
    outfit: '',
    awards: [],
    ending: false,
    sequence: 0,
    objects: [],
    skin: '',
    lives: 9,
    stats: { falls: 0, smashed: 0, floors: 0 },
    slots: [],
    settings: { volume: 0.68, music: 0.57, motion: true, quality: 'auto', invert: false },
  }
}
function unique(a, allow) {
  return Array.isArray(a) ? [...new Set(a.filter(allow))] : []
}
function load(store) {
  try {
    return normalize(JSON.parse(store?.getItem(SAVE_ID) ?? 'null'))
  } catch {
    return empty()
  }
}
const positive = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0)
const token = (s) => typeof s === 'string' && /^[a-zA-Z0-9_-]{1,60}$/.test(s)

export function normalize(raw) {
  const fresh = empty()
  if (!raw || raw.version !== 1 || !Array.isArray(raw.worlds)) return fresh
  fresh.library = readLibrary(raw.library)
  fresh.races = SEASONS.map((_, i) => record(raw.races?.[i]))
  fresh.worlds.forEach((s, i) => {
    const source = raw.worlds[i]
    if (!source || !Array.isArray(source.parts)) return
    s.parts = s.parts.map((_, k) => ([1, 2].includes(source.parts[k]) ? source.parts[k] : 0))
    s.chairs = unique(source.chairs, (n) => Number.isInteger(n) && n >= 0 && n < CHAIR_COUNT)
    s.checkpoint = positive(source.checkpoint) <= 63 ? positive(source.checkpoint) : 0
    s.furthest = Math.max(s.checkpoint, positive(source.furthest) <= 63 ? positive(source.furthest) : 0)
    s.boss = !!source.boss
    s.finished = !!source.finished
    s.wet = !!source.wet
    s.scraps = positive(source.scraps)
    s.opened = unique(source.opened, token)
  })
  fresh.clothes = unique(raw.clothes, (x) => token(x) && Object.hasOwn(CLOTHES, x))
  fresh.outfit = fresh.clothes.includes(raw.outfit) ? raw.outfit : ''
  fresh.awards = unique(raw.awards, (x) => token(x) && Object.hasOwn(AWARDS, x))
  fresh.objects = unique(raw.objects, token)
  fresh.ending = !!raw.ending
  fresh.sequence = positive(raw.sequence)
  fresh.lives = Math.max(1, Math.min(9, Math.floor(raw.lives) || 9))
  for (const key in fresh.stats) fresh.stats[key] = positive(raw.stats?.[key])
  for (const key in fresh.settings) {
    const val = raw.settings?.[key]
    if (key === 'quality' && !['auto', 'low', 'medium', 'high'].includes(val)) continue
    if (typeof val === typeof fresh.settings[key])
      fresh.settings[key] = typeof val === 'number' ? Math.max(0, Math.min(1, val)) : val
  }
  return fresh
}
export class Collection {
  constructor(store, onEvent = () => {}) {
    this.store = store
    this.onEvent = onEvent
    this.data = load(store)
    this.dirty = false
    this.lastWrite = 0
    this.unsaved = false
    this.recount()
  }
  recount() {
    this.placed = this.data.worlds.map((w) => w.parts.filter((n) => n === BUILT).length)
  }
  replace(data) {
    const next = normalize(data)
    // Keep the live audio mix, camera and graphics on this device.
    next.settings = this.data.settings
    this.data = next
    this.recount()
    this.touch(true)
  }
  save() {
    if (!this.dirty) return
    try {
      if (!this.store) throw Error('Storage unavailable')
      this.store.setItem(SAVE_ID, JSON.stringify(this.data))
      this.unsaved = false
      this.dirty = false
    } catch {
      if (!this.unsaved)
        this.onEvent('warning', 'Браузер не разрешил сохранение. Прогресс доступен до закрытия вкладки.')
      this.unsaved = true
    }
  }
  touch(urgent = false) {
    this.dirty = true
    if (urgent) this.save()
  }
  step(dt) {
    this.lastWrite += dt
    if (this.lastWrite > 0.5) {
      this.lastWrite = 0
      this.save()
    }
  }
  get chairs() {
    return this.data.worlds.reduce((n, w) => n + w.chairs.length, 0)
  }
  get won() {
    return this.data.worlds.every((w) => w.finished)
  }
  get ready() {
    return this.data.worlds.every((w, i) => w.boss && this.placed[i] === w.parts.length)
  }
  get total() {
    return this.placed.reduce((a, b) => a + b, 0)
  }
  count(i, status) {
    if (status === BUILT) return this.placed[i]
    return this.data.worlds[i].parts.reduce((s, n) => s + (n === status), 0)
  }
  award(id) {
    if (!AWARDS[id] || this.data.awards.includes(id)) return
    this.data.awards.push(id)
    this.onEvent('badge', id)
    this.touch()
  }
  // Every pickup owns a stable range of real model pieces. Rejoining a stage
  // after a fall only supplies the missing part of the range.
  collect(i, indices, from = MISSING) {
    const level = this.data.worlds[i]
    let added = 0
    for (const k of indices) {
      if (k < 0 || k >= level.parts.length || level.parts[k] !== from) continue
      level.parts[k] = BUILT
      if (i === 0 && k === 41) this.award('answer')
      added++
    }
    if (added) {
      this.placed[i] += added
      this.data.sequence = 0
      this.check(i)
      this.touch()
    }
    return added
  }
  check(i) {
    const w = this.data.worlds[i]
    if (w.boss && this.placed[i] === w.parts.length) {
      const first = !w.finished
      w.finished = true
      w.checkpoint = 0
      this.onEvent('complete', { i, first })
      this.touch(true)
    }
  }
  win(i) {
    const w = this.data.worlds[i]
    const first = !w.boss
    w.boss = true
    if (i === 1) this.award('queen')
    if (first) this.collect(i, [w.parts.length - 1])
    this.touch(true)
    return first
  }
  chair(i, k) {
    const chairs = this.data.worlds[i].chairs
    if (chairs.includes(k)) return false
    chairs.push(k)
    if (this.chairs === 4 * CHAIR_COUNT) this.award('chairs')
    this.touch(true)
    return true
  }
  wear(id) {
    if (!Object.hasOwn(CLOTHES, id)) return
    const p = this.data
    if (!p.clothes.includes(id)) p.clothes.push(id)
    p.outfit = id
    this.touch(true)
  }
  scatter(ids, mode) {
    const p = this.data
    const result = { home: 0, missing: 0 }
    if (mode === 'free') return result
    const finale = mode === 'finale'
    if (finale && !this.ready) return result
    for (const i of ids) {
      const world = p.worlds[i]
      if (!world.boss || this.placed[i] !== world.parts.length) continue
      for (let k = 0; k < world.parts.length - 1; k++) {
        if (i === 0 && k === 41) continue
        const chance = hash(13571 * (1 + p.stats.smashed) + k * 23 + i * 4211)
        if (chance < 0.3) continue
        const inRoom = chance < 0.84
        world.parts[k] = inRoom ? IN_LOFT : MISSING
        this.placed[i]--
        result[inRoom ? 'home' : 'missing']++
      }
      world.checkpoint = 0
      this.award('ruin')
      this.award('gravity')
      if (this.placed[i] < world.parts.length / 2) this.award('bricks')
      p.stats.smashed++
      p.sequence++
      if (p.sequence > 1) this.award('damage')
    }
    if (finale) {
      p.ending = true
      this.award('final')
    }
    this.touch(true)
    return result
  }
  // A new run is intentional. Preserve discoveries, achievements and settings,
  // and keep the legendary piece once found.
  replay() {
    const p = this.data
    const old = p.worlds[0].parts[41]
    p.worlds = SEASONS.map(stage)
    this.placed.fill(0)
    if (old === BUILT) this.collect(0, [41])
    p.ending = false
    p.lives = 9
    p.sequence = 0
    p.objects = []
    this.touch(true)
  }
}
