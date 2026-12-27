import { glassFound, starFound } from './inlay.js'
import { districtNames } from './districts.js'
import { stamped } from './airmail.js'
import { bellFound } from './bells.js'
import { makeCourse } from './routes.js'
import { MISSING, BUILT, IN_LOFT } from '../core/collection.js'

// A flag starts a new stretch. A brick over a gap belongs to the stretch
// where the jump begins, even if the brick travels with the destination.
const sectionNames = [
  [
    'Трубы и чердаки',
    'Балконы модерна',
    'Трамваи и Верманский парк',
    'Переулки Старого города',
    ...districtNames[0],
  ],
  ['Пески и оазис', 'Подземная галерея', 'Долина статуй', ...districtNames[1]],
  ['Пруд с карпами', 'Верхний храм', 'Камни в тумане', ...districtNames[2]],
  ['Тропа к сауне', 'Лесные огни', 'Ночной поезд', 'Ледяное озеро', ...districtNames[3]],
]
const clue = {
  crate: 'Ударь лапой по деревянному ящику.',
  arc: 'Одна из деталей висит над прыжком. Лови её в воздухе.',
  answer: 'Великий ответ прячется на балконе справа.',
  secret: 'Красный луч ведёт к тайнику.',
  trail: 'Проверь дорожку из разноцветных деталей.',
  chair: 'Остался стульчик. Следи за красной точкой.',
  clothing: 'Здесь осталась вещь для гардероба.',
  gold: 'За золотой деталью к боссу.',
}
const places = {
  market: 'у торговых рядов',
  pier: 'на причале',
  freight: 'на подъёмнике',
  landing: 'на берегу Нила',
  boat: 'на палубе',
  yatai: 'у лавки с фонарями',
  drum: 'на барабане',
  sorting: 'у посылок',
  roof: 'на черепичной крыше',
  chimney: 'на дымоходе',
  attic: 'на чердаке',
  wire: 'у бельевой верёвки',
  gutter: 'в водостоке',
  balcony: 'на балконе',
  park: 'возле цветущих деревьев',
  cobble: 'на брусчатке',
  tram: 'на крыше трамвая',
  temple: 'у колонн храма',
  tomb: 'в гробнице',
  sand: 'на песке',
  oasis: 'в оазисе',
  stone: 'на каменных плитах',
  pillar: 'на вершине колонны',
  lily: 'на листе кувшинки',
  bamboo: 'на бамбуке',
  tile: 'на черепице',
  gravel: 'на гравии',
  shrine: 'у храма',
  bridge: 'на мосту',
  cabin: 'в домике',
  ice: 'на льду',
  snow: 'в сугробах',
  sauna: 'в сауне',
  sled: 'на санной горке',
  carriage: 'на крыше поезда',
  station: 'на станции',
  workshop: 'в мастерской',
}
function hint(kind, it) {
  const where = places[it?.f.kind]
  if (where && kind === 'trail') return 'Присмотрись к деталям ' + where + '.'
  if (where && kind === 'crate') return 'В ящике ' + where + ' что-то гремит.'
  if (kind === 'secret') return 'Пройди за красной точкой ' + (it.f.x > 0 ? 'направо.' : 'налево.')
  return clue[kind]
}
function indexOf(it) {
  return it.prev?.index ?? it.f.branchOf ?? it.f.index
}
export function flagAccessible(level, world, index) {
  return (
    index === 0 ||
    (!!level.route[index]?.tags.includes('save') &&
      (world.boss || index <= Math.max(world.furthest ?? 0, world.checkpoint)))
  )
}
export function sections(profile, id, level = makeCourse(id)) {
  const world = profile.data.worlds[id]
  const chapters = level.route
    .filter((f) => !f.index || f.tags.includes('save'))
    .map((f, i) => ({
      index: f.index,
      name: sectionNames[id][i],
      accessible: flagAccessible(level, world, f.index),
      gold: false,
      here: 0,
      home: 0,
      built: 0,
      chairs: 0,
      clothes: 0,
      clue: '',
    }))
  const get = (n) => chapters.findLast((c) => c.index <= n)
  const add = (c, number, kind, it) => {
    if (world.parts[number] === IN_LOFT) c.home++
    if (world.parts[number] === BUILT) c.built++
    if (world.parts[number] === MISSING) {
      c.here++
      c.clue ||= hint(kind, it)
    }
  }
  for (const it of level.items) {
    const c = get(indexOf(it))
    for (const n of it.ids) add(c, n, it.kind, it)
  }
  const boss = chapters.at(-1)
  add(boss, world.parts.length - 1, 'gold')
  boss.gold = !world.boss
  for (const m of level.markers) {
    const c = get(indexOf(m))
    if (m.type === 'chair' && !world.chairs.includes(m.chair)) {
      c.chairs++
      c.clue ||= clue.chair
    }
    if (m.type === 'clothing' && !profile.data.clothes.includes(m.name)) {
      c.clothes++
      c.clue ||= clue.clothing
    }
  }
  const glass = get(level.door.from.index)
  if (glass.accessible)
    glass.window = {
      name: level.door.info.name,
      dir: level.door.info.dir,
      found: glassFound(world),
      star: starFound(world),
    }
  for (const lane of level.lanes) {
    const c = get(lane.from.index)
    if (c.accessible) c.mail = { n: lane.n, got: stamped(world, lane.n), name: lane.name, dir: lane.dir }
  }
  for (const c of chapters) {
    c.total = c.here + c.built + c.home
    c.finished = c.here + c.chairs + c.clothes === 0
    if (get(level.walk.entry) === c && c.accessible)
      c.bell = bellFound(world) ? level.walk.name + ' на раме в мансарде.' : level.walk.hint
    if (!c.accessible) c.clue = ''
    else if (c.finished)
      c.clue = c.home ? 'Все находки собраны. Проверь пол в мансарде.' : 'Здесь всё собрано.'
  }
  return chapters
}
