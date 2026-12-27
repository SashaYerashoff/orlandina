import { BUILT, IN_LOFT, normalize } from './collection.js'
import { SAVE_ID, SEASONS } from './catalog.js'

export const previousKey = SAVE_ID + ':previous'
export const limit = 65536
const name = 'orlandina:album'
const stats = ['falls', 'smashed', 'floors']
const flags = ['boss', 'finished', 'wet']
const fields = ['checkpoint', 'furthest', 'scraps']
const valid = (a) => typeof a === 'object' && a !== null && !Array.isArray(a)
const matching = (a, b) => Array.isArray(a) && a.length === b.length && b.every((v, i) => a[i] === v)

export function progress(data) {
  const pages = data.worlds.map((w) => ({
    count: w.parts.filter((k) => k === BUILT).length,
    home: w.parts.filter((k) => k === IN_LOFT).length,
    gold: w.boss,
  }))
  return {
    pages,
    total: pages.reduce((n, w) => n + w.count, 0),
    home: pages.reduce((n, w) => n + w.home, 0),
    bosses: pages.filter((w) => w.gold).length,
    clothes: data.clothes.length,
    awards: data.awards.length,
    chairs: data.worlds.reduce((n, w) => n + w.chairs.length, 0),
    lives: data.lives,
  }
}
export function archive(data, date = new Date()) {
  const { settings, slots, skin, ...album } = normalize(data)
  return JSON.stringify({ format: name, created: date.toISOString(), album })
}
export function readArchive(text) {
  if (typeof text !== 'string' || text.length > limit) return
  try {
    const pack = JSON.parse(text)
    if (!valid(pack) || pack.format !== name || typeof pack.created !== 'string') return
    const time = new Date(pack.created)
    if (time.toISOString() !== pack.created) return
    const src = pack.album
    if (
      !valid(src) ||
      src.version !== 1 ||
      !Array.isArray(src.worlds) ||
      src.worlds.length !== SEASONS.length
    )
      return
    if (!valid(src.stats)) return
    const data = normalize(src)
    if (!['sequence', 'outfit', 'ending', 'lives'].every((k) => src[k] === data[k])) return
    if (!stats.every((k) => src.stats[k] === data.stats[k])) return
    if (!['awards', 'objects', 'clothes'].every((k) => matching(src[k], data[k]))) return
    if (src.library !== undefined) {
      const library = src.library
      if (
        !valid(library) ||
        Object.keys(library).length !== 2 ||
        library.shelf !== data.library.shelf ||
        !Array.isArray(library.log) ||
        library.log.length !== data.library.log.length ||
        data.library.log.some((v, i) => !matching(library.log[i], v))
      )
        return
    }
    // Albums from before the time trials have no records.
    if (src.races !== undefined) {
      if (!Array.isArray(src.races) || src.races.length !== data.races.length) return
      for (const [i, best] of data.races.entries()) {
        const entry = src.races[i]
        if (!best) {
          if (entry !== null) return
          continue
        }
        if (!valid(entry) || Object.keys(entry).length !== 5 || !matching(entry.splits, best.splits)) return
        for (const key of ['ticks', 'bonus', 'stride', 'track']) if (entry[key] !== best[key]) return
      }
    }
    for (const [i, w] of data.worlds.entries()) {
      const v = src.worlds[i]
      if (
        !valid(v) ||
        !matching(v.parts, w.parts) ||
        !matching(v.chairs, w.chairs) ||
        !matching(v.opened, w.opened)
      )
        return
      if (!flags.every((k) => v[k] === w[k]) || !fields.every((k) => v[k] === w[k])) return
      if (w.parts.at(-1) !== (w.boss ? BUILT : 0) || (w.finished && !w.boss)) return
      if (w.parts.includes(IN_LOFT) && !w.finished) return
      if (i === 0 && w.parts[41] === IN_LOFT) return
    }
    if (data.ending && !data.worlds.every((w) => w.finished)) return
    return { data, time }
  } catch {
    return
  }
}

// A replacement is reversible even when storage is disabled. Read the
// candidate before rotating the backup, including when restoring an undo.
export class Albums {
  constructor(profile) {
    this.profile = profile
    this.previous = null
    try {
      this.previous = readArchive(profile.store?.getItem(previousKey)) ?? null
    } catch {}
  }
  remember() {
    const text = archive(this.profile.data)
    const previous = readArchive(text)
    if (!previous) return false
    this.previous = previous
    try {
      this.profile.store.setItem(previousKey, text)
      return true
    } catch {
      return false
    }
  }
  exchange(entry) {
    if (!entry || !entry.data) return false
    this.remember()
    this.profile.replace(entry.data)
    return true
  }
}
