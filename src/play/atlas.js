import { caughtSun } from './sobek.js'
import { ducklings } from './flotilla.js'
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
  if (id === 0) {
    const canal = get(level.junction + 9)
    if (canal.accessible) canal.ducks = ducklings(world).length
  }
  if (level.ferry) {
    const nile = get(level.ferry.from.index)
    if (nile.accessible) nile.sobek = caughtSun(world)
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
    c.mementos = Number(!!c.bell) + (c.window ? 2 : 0) + Number(!!c.mail)
    c.taken =
      Number(!!c.bell && bellFound(world)) +
      Number(!!c.window?.found) +
      Number(!!c.window?.star) +
      Number(!!c.mail?.got)
    c.explored = c.finished && c.taken === c.mementos
    if (!c.accessible) c.clue = ''
    else if (c.finished)
      c.clue = c.home
        ? 'Остались детали на полу в мансарде.'
        : c.explored
          ? c.ducks < 3
            ? 'Ищи утят на лодках.'
            : 'Здесь всё собрано.'
          : 'Детали собраны. Остались секреты.'
  }
  return chapters
}

export function hiddenWays(profile, id, level = makeCourse(id)) {
  const w = profile.data.worlds[id]
  const rows = sections(profile, id, level)
  const { walk, door, lanes } = level
  const routes = [
    {
      key: 'bell',
      icon: 'bell',
      title: walk.name,
      from: walk.from,
      dir: walk.dir,
      pads: walk.pads.slice(0, 3),
      goal: walk.bell,
      found: bellFound(w),
      guide: walk.hint,
      type: 'Колокольчик',
      destination: 'Колокольчик',
    },
    {
      key: 'glass',
      icon: 'stamp',
      title: door.info.name,
      from: door.from,
      dir: door.info.dir,
      pads: [door.f],
      goal: door,
      found: starFound(w),
      type: 'Тайный зал',
      destination: 'Витраж',
      guide: starFound(w)
        ? 'Витраж и звезда уже на раме в мансарде. Можно пройти зал ещё раз.'
        : glassFound(w)
          ? 'Вернись в зал и сверни за звездой на середине пути.'
          : 'Перепрыгни на площадку с витражом и войди за раму.',
    },
    ...lanes.map((l) => ({
      key: 'mail' + l.n,
      icon: 'letter',
      title: l.name,
      from: l.from,
      dir: l.dir,
      pads: l.pads,
      goal: l.letter,
      found: stamped(w, l.n),
      type: 'Почта Маз',
      destination: 'Самолётик',
      guide:
        'По конвертам к самолётику. ' +
        ['Пролети сквозь кольцо.', 'Собери обе печати.', 'Собери три печати за рейс.'][l.n],
    })),
  ].sort((a, b) => a.from.index - b.from.index)
  for (const trail of routes) {
    const c = rows.findLast((c) => c.index <= trail.from.index)
    trail.flag = c
    trail.total = trail.key === 'glass' ? 2 : 1
    trail.count = trail.key === 'glass' ? Number(glassFound(w)) + Number(starFound(w)) : Number(trail.found)
  }
  return routes
}

export function trailFor(profile, id, key, level) {
  return hiddenWays(profile, id, level).find((t) => t.key === key && t.flag.accessible)
}
