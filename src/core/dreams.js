// Use the calendar date on the playing device, even when running from file://.
// The UTC day index here is just an integer for the local calendar fields.
// It has no daylight-saving discontinuities, even across a clock change.
export function localDay(date = new Date()) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
}

export const passages = [
  ['ЛАПА', 'Закладка у меня на лапе. Снимешь, когда я разрешу.'],
  ['МУРР', 'Этот том я читаю вслух. Слышно даже этажом ниже.'],
  ['РЫБА', 'Знаю, что в книжке. Меня больше интересует, что в банке.'],
  ['МЫШЬ', 'Всю ночь гонялась за ней. Утром выяснилось, что у неё провод.'],
  ['КОРМ', 'Да, это детектив. Главная загадка — куда он исчез за ночь?'],
  ['ПЫЛЬ', 'Пыли не было, пока кто-то не смахнул с полки словарь.'],
  ['ЛУНА', 'Кто-то опять оставил блюдце на самом верху.'],
  ['КУСЬ', 'Следы на обложке? Так я помечаю любимые страницы.'],
]
export const bookSize = passages.length
export const pageIndex = (day) => ((day % bookSize) + bookSize) % bookSize
export const dateLabel = (day) =>
  new Date(day * 86400000).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' })
export const letters = (n) => (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1) + ((n >> 3) & 1)
export function phrase(day, mask) {
  return [...passages[pageIndex(day)][0]].map((ch, i) => (mask & (1 << i) ? ch : '·')).join(' ')
}
export const completed = (book) => letters(book.shelf) + letters(book.shelf >> 4)

function bounded(n, max) {
  return Number.isSafeInteger(n) && n >= 0 && n <= max
}
export function readLibrary(src) {
  const shelf = bounded(src?.shelf, 255) ? src.shelf : 0
  const log = []
  if (Array.isArray(src?.log))
    for (const entry of src.log.slice(0, bookSize)) {
      if (!Array.isArray(entry) || entry.length !== 4) continue
      const [day, mask, ticks, falls] = entry
      if (
        !bounded(day, 3000000) ||
        !bounded(mask, 15) ||
        !bounded(ticks, Number.MAX_SAFE_INTEGER) ||
        ticks < 1 ||
        !bounded(falls, ticks)
      )
        continue
      if (!log.some((row) => row[0] === day)) log.push([day, mask, ticks, falls])
    }
  return { shelf, log }
}

// Prefer the most complete word. Break ties by time, then fall count.
export function shelve(profile, run) {
  const { day, mask, ticks, falls } = run
  const { library: b } = profile.data
  const saved = b.log.find((row) => row[0] === day)
  const score = letters(mask)
  const better =
    !saved ||
    score > letters(saved[1]) ||
    (score === letters(saved[1]) && (ticks < saved[2] || (ticks === saved[2] && falls < saved[3])))
  if (better) {
    b.log = [[day, mask, ticks, falls], ...b.log.filter((row) => row[0] !== day)].slice(0, bookSize)
  }
  profile.award('nightshift')
  if (mask === 15) {
    b.shelf |= 1 << pageIndex(day)
    if (!falls) profile.award('softbound')
    if (completed(b) === bookSize) profile.award('lexicon')
  }
  profile.touch(true)
  return better
}
