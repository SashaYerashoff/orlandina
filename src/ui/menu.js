import { bookSize, completed, dateLabel, pageIndex, passages, phrase, letters } from '../core/dreams.js'
import { medalNames, clockText, deltaText, podium, hz, scoreTicks, tier } from '../core/records.js'
import { postAlbum } from './postcards.js'
import { stampCount } from '../play/airmail.js'
import { progress } from '../core/backup.js'
import { sections, hiddenWays } from '../play/atlas.js'
import { trailChart } from './trailChart.js'
import { assetURL } from '../core/assets.js'
import { AWARDS, CHAIR_COUNT, CLOTHES, SEASONS } from '../core/catalog.js'
import { IN_LOFT, MISSING } from '../core/collection.js'
import { icon } from './icons.js'
const key = (text) => '<kbd>' + text + '</kbd>'
const act = (id, text, c = '', attrs = '') =>
  '<button class="' + c + '" data-action="' + id + '" ' + attrs + '>' + text + '</button>'
const row = (id, label, pic, style = '') =>
  act(id, icon(pic) + '<span>' + label + '</span>', 'option ' + style)
const back = (where = 'back') => act(where, icon('close'), 'close-btn', 'aria-label="Назад"')
const meter = (n, max) => '<i class="meter"><i style="width:' + (100 * n) / max + '%"></i></i>'
export const results = (n, max) => '<span class="result">' + n + ' <small>/ ' + max + '</small></span>'
function tile(id, c = '') {
  return '<i class="paint tile-' + id + ' ' + c + '"></i>'
}
function trim(title, inner, kicker = 'Орландина', c = '') {
  return (
    '<section class="panel ' +
    c +
    '">' +
    back() +
    '<small class="kicker">' +
    kicker +
    '</small><h2>' +
    title +
    '</h2>' +
    inner +
    '</section>'
  )
}
function picker(label, n, id, iconName = '') {
  return act(
    'tune-' + id,
    (iconName ? icon(iconName) : '') +
      '<span>' +
      label +
      '</span><b>' +
      icon('arrow') +
      n +
      icon('arrow') +
      '</b>',
    'setting',
  )
}
export function easelScreen() {
  return (
    '<section class="panel easel">' +
    back() +
    '<figure><img alt="Маз и Орландина на фоне ночной Риги" src="' +
    assetURL('art/conspiracy.webp') +
    '"><figcaption><h2>Сообщницы</h2><p>Орландина, Рига · Холст, масло, четыре лапы</p></figcaption></figure></section>'
  )
}

export function mainMenu(profile) {
  const more =
    profile.total > 0 ||
    profile.chairs > 0 ||
    profile.data.awards.length > 0 ||
    profile.data.worlds.some((w) => w.checkpoint > 0)
  return (
    '<section class="cover"><h1><img alt="Orlandina — The Art of Destruction" src="' +
    assetURL('art/logo.webp') +
    '"></h1>' +
    '<nav class="actions">' +
    row('home', more ? 'Продолжить' : 'Начать игру', 'go', 'primary') +
    row('express', 'Экспресс', 'timer') +
    row('free', 'Свободное разрушение', 'brick') +
    row('book', 'Альбом', 'book') +
    row('settings', 'Настройки', 'settings') +
    '</nav></section>'
  )
}
export function libraryScreen(profile, day, keys) {
  const b = profile.data.library
  const days = Array.from({ length: bookSize }, (_, age) => {
    const stamp = day - age
    const ix = pageIndex(stamp)
    const best = b.log.find((r) => r[0] === stamp)
    const read = !!(b.shelf & (1 << ix))
    const word = phrase(stamp, read ? 15 : (best?.[1] ?? 0))
    const date = age === 0 ? 'Сегодня' : age === 1 ? 'Вчера' : dateLabel(stamp)
    const status = best
      ? clockText(best[2]) + ' · ' + letters(best[1]) + '/4'
      : age === 0
        ? dateLabel(stamp)
        : 'Открыть'
    const tab = '<i class="spine dye-' + (ix % 4) + '">' + icon(read ? 'star' : 'book') + '</i>'
    return act(
      'night-' + stamp,
      tab + '<b>' + date + '</b><strong>' + word + '</strong><small>' + status + '</small>',
      'volume' + (read ? ' read' : ''),
    )
  })
  return trim(
    'Книга снов',
    '<p class="race-copy">Каждый день полки меняются местами. Иди по синим книгам или прыгай по золотым за буквами. В воздухе ' +
      key(keys.use) +
      ' создаёт под лапами страницу.</p><nav class="archive">' +
      days.join('') +
      '</nav><p class="dream-count">' +
      icon('star') +
      ' Слов в словаре Маз · ' +
      completed(b) +
      ' / ' +
      bookSize +
      '</p>',
    'Ночная библиотека · Выбери сон',
    'nightstand',
  )
}
export function endDream(s) {
  const best = s.profile.data.library.log.find((r) => r[0] === s.day)
  const line =
    s.mask === 15
      ? 'Маз · ' + passages[pageIndex(s.day)][1]
      : 'Маз · Целое слово будет, если взять золотую букву в каждой главе.'
  const summary =
    '<div class="wordprint">' +
    phrase(s.day, s.mask) +
    '</div><p class="pencilled">' +
    line +
    '</p>' +
    '<p class="dream-count">' +
    icon('timer') +
    clockText(s.ticks) +
    '　·　Падения ' +
    s.falls +
    '</p>' +
    '<p class="dream-record">' +
    (s.better ? 'Новый рекорд' : 'Лучший сон · ' + clockText(best[2]) + ' · ' + letters(best[1]) + '/4') +
    '</p>'
  return trim(
    s.mask === 15 ? 'Слово найдено!' : 'Сон до конца',
    summary +
      '<nav class="actions">' +
      row('night-' + s.day, 'Ещё раз', 'rewind', 'primary') +
      row('library', 'Другие сны', 'book') +
      row('home', 'В мансарду', 'home') +
      '</nav>',
    'Ночная библиотека · ' + dateLabel(s.day),
    'nightstand word-result',
  )
}
export function pauseScreen(stage) {
  if (stage.dream)
    return trim(
      'Книга снов',
      '<nav class="actions">' +
        row('resume', 'Продолжить', 'go', 'primary') +
        row('reset', 'К закладке', 'flag') +
        row('night-' + stage.day, 'Начать заново', 'rewind') +
        row('library', 'Другие сны', 'book') +
        row('photo', 'Фоторежим', 'camera') +
        row('settings', 'Настройки', 'settings') +
        row('home', 'В мансарду', 'home') +
        '</nav>',
      dateLabel(stage.day) + ' · ' + clockText(stage.ticks),
      'small nightstand',
    )
  if (stage.sprint)
    return trim(
      'Экспресс',
      '<nav class="actions">' +
        row('resume', 'Продолжить', 'go', 'primary') +
        row('startRace-' + stage.id, 'Начать заново', 'rewind') +
        row('express-' + stage.id, 'Выбрать трассу', 'timer') +
        row('reset', 'К флажку', 'flag') +
        row('settings', 'Настройки', 'settings') +
        row('home', 'В мансарду', 'home') +
        '</nav>',
      SEASONS[stage.id].place + ' · ' + clockText(stage.sprint.score),
      'small',
    )
  const home = stage.id < 0
  return trim(
    'Пауза',
    '<nav class="actions">' +
      row('resume', 'Продолжить', 'go', 'primary') +
      row('book', 'Альбом', 'book') +
      (home ? row('library', 'Книга снов', 'star') : row('atlas-' + stage.id, 'Маршрут и находки', 'path')) +
      row('outfits', 'Гардероб', 'coat') +
      row('photo', 'Фоторежим', 'camera') +
      (home
        ? row('free', 'Свободное разрушение', 'brick')
        : row('reset', stage.room ? 'Выйти из тайника' : 'К сохранению', 'paw')) +
      row('settings', 'Настройки', 'settings') +
      (home ? row('title', 'Главное меню', 'home') : row('home', 'В мансарду', 'home')) +
      '</nav>',
    home ? 'Рига · Мансарда' : SEASONS[stage.id].stage,
    'small',
  )
}
export function settingsScreen(profile) {
  const s = profile.data.settings
  const name = { auto: 'Авто', high: 'Высокая', medium: 'Средняя', low: 'Быстрая' }
  const range = (id, label) => picker(label, Math.round(s[id] * 100) + '%', id)
  return trim(
    'Настройки',
    '<div class="settings">' +
      range('volume', 'Все звуки') +
      range('music', 'Музыка') +
      picker('Графика', name[s.quality] || 'Авто', 'quality') +
      picker('Тряска камеры', s.motion ? 'Да' : 'Нет', 'motion') +
      picker('Инверсия обзора', s.invert ? 'Да' : 'Нет', 'invert') +
      act(
        'saves',
        '<span>Сохранения</span><strong>' + icon('archive') + icon('arrow') + '</strong>',
        'setting transfer',
      ) +
      '</div><div class="commands">' +
      row('controls', 'Управление', 'paw') +
      row('back', 'Готово', 'go', 'primary') +
      '</div>',
    'Мастерская',
    'options',
  )
}
const savedAt = (entry) => entry.time.toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' })
const summary = ({ total, chairs, awards, clothes }) =>
  [
    ['brick', total, 'Детали'],
    ['chair', chairs, 'Стульчики'],
    ['coat', clothes, 'Наряды'],
    ['trophy', awards, 'Достижения'],
  ]
    .map(([key, n, label]) => '<span title="' + label + '">' + icon(key) + n + '</span>')
    .join('')
export function savesScreen(profile, albums) {
  const p = progress(profile.data)
  const scene = SEASONS.map(({ id, count, place }) => {
    const v = p.pages[id]
    return (
      '<div>' +
      tile(id, 'snapshot') +
      '<strong>' +
      place +
      '</strong>' +
      meter(v.count, count) +
      '<small>' +
      v.count +
      ' / ' +
      count +
      '</small></div>'
    )
  }).join('')
  const prev = albums.previous
  const actions =
    '<div class="commands">' +
    row('export', 'Скачать копию', 'savefile', 'primary') +
    row('import', 'Выбрать файл', 'openfile') +
    '</div>'
  const volatile = profile.unsaved || !profile.store
  const text = volatile
    ? 'Браузер не сохраняет игру. Скачай копию перед выходом.'
    : 'Для игры в другом браузере скачай копию и открой её там через «Выбрать файл».'
  const footer = prev
    ? act(
        'undo',
        icon('rewind') + '<span>Вернуть предыдущее сохранение</span><small>' + savedAt(prev) + '</small>',
        'option earlier',
      )
    : ''
  return trim(
    'Сохранения',
    '<div class="saved-scenes">' +
      scene +
      '</div>' +
      '<div class="totals">' +
      summary(p) +
      '</div><p data-status role="status" class="note' +
      (volatile ? ' problem' : '') +
      '">' +
      text +
      '</p>' +
      '<input aria-label="Файл сохранения" type="file" accept=".json,application/json" hidden>' +
      actions +
      footer,
    volatile ? 'Только в этой вкладке' : 'Автосохранение в браузере',
    'saves',
  )
}
export function restoreScreen(profile, pending) {
  const { entry, undo } = pending
  const current = progress(profile.data)
  const candidate = progress(entry.data)
  const next = undo ? 'Из копии' : 'Из файла'
  const compare = [
    ['На полке', current.total, candidate.total, 'brick'],
    ['На полу', current.home, candidate.home, 'home'],
    ['Победы над боссами', current.bosses, candidate.bosses, 'star'],
    ['Стульчики', current.chairs, candidate.chairs, 'chair'],
    ['Наряды', current.clothes, candidate.clothes, 'coat'],
    ['Достижения', current.awards, candidate.awards, 'trophy'],
  ]
    .map(
      ([label, a, b, pic]) =>
        '<tr><th>' + icon(pic) + label + '</th><td>' + a + '</td><td>' + b + '</td></tr>',
    )
    .join('')
  return trim(
    'Заменить сохранение?',
    '<p class="stamp">' +
      savedAt(entry) +
      '</p>' +
      '<table class="comparison"><thead><tr><th>Коллекция</th><th>Сейчас</th><th>' +
      next +
      '</th></tr></thead>' +
      '<tbody>' +
      compare +
      '</tbody></table>' +
      '<p class="note">Ты вернёшься в мансарду. Предыдущее сохранение можно будет вернуть в настройках. Звук и графика останутся как сейчас.</p>' +
      '<div class="commands">' +
      row('decline', 'Отмена', 'close') +
      row('accept', 'Заменить', 'check', 'primary') +
      '</div>',
    undo ? 'Предыдущая копия' : 'Копия из файла',
    'saves restore',
  )
}

function collection(profile, title, where) {
  const sets = SEASONS.map((s) => {
    const n = profile.placed[s.id],
      d = profile.data.worlds[s.id]
    const detail = n === s.count ? 'Собрано' : d.boss ? 'Босс побеждён' : s.season
    const info = title ? 'Соберётся целиком' : detail
    return act(
      where + '-' + s.id,
      tile(s.id) +
        '<span><small>' +
        info +
        '</small><strong>' +
        s.place +
        '</strong></span>' +
        '<span class="row">' +
        (title ? icon('brick') + ' ' + s.count : results(n, s.count) + meter(n, s.count)) +
        '</span>',
      'set-card',
    )
  }).join('')
  return '<div class="sets">' + sets + '</div>'
}
export function freeScreen(profile) {
  return trim(
    'Свободное разрушение',
    '<p>Полные модели и сколько угодно попыток. Твоя коллекция в безопасности.</p>' +
      collection(profile, true, 'try') +
      '<div class="commands">' +
      row('try-all', 'Все четыре сезона', 'brick', 'primary') +
      '</div>',
    'Всё уже собрано',
    'album',
  )
}
function controlRows(controls) {
  const key = controls.key
  const pad = controls.device === 'pad',
    touch = controls.device === 'touch'
  const rows = [
    [key.move, 'Движение'],
    [key.jump, 'Прыжок. Ещё раз в воздухе для двойного'],
    [key.paw, 'Удар лапой'],
    [key.spin, 'Вращение'],
    [key.dash, 'Рывок'],
    [key.walk, touch ? 'Включить тихий шаг или снова бежать' : 'Тихий шаг'],
    [key.use, 'Действие, картины, коробки'],
    [pad ? 'RS' : touch ? 'Вести пальцем' : 'Мышь', 'Поворот камеры'],
    [key.center, 'Вернуть камеру'],
    [key.book, 'Альбом'],
    [key.pause, 'Пауза'],
    [pad || touch ? 'Через паузу' : 'P', 'Фоторежим'],
    [key.sense, 'Кошачье чутьё — ближайшая находка'],
  ]
  return rows.map(([k, label]) => '<p><kbd>' + k + '</kbd>' + label + '</p>').join('')
}
const categories = [
  ['book', 'Наборы', 'brick'],
  ['stamps', 'Марки', 'letter'],
  ['awards', 'Достижения', 'trophy'],
  ['outfits', 'Гардероб', 'coat'],
  ['controls', 'Управление', 'paw'],
]
export const bookTabs = categories.map((t) => t[0])
export function bookScreen(profile, page, controls, stage, stampId) {
  const nav =
    '<div class="tabbar">' +
    categories
      .map(([id, label, img]) => act(id, icon(img) + label, 'tab' + (id === page ? ' current' : '')))
      .join('') +
    '</div>'
  const p = profile.data
  let content = ''
  switch (page) {
    case 'stamps':
      content = postAlbum(profile, stage, stampId)
      break
    case 'outfits': {
      const option = (id) => {
        const isOn = id === p.outfit
        const available = !id || p.clothes.includes(id)
        const name = CLOTHES[id]?.[0] ?? 'Без одежды'
        const found =
          id === 'sun'
            ? 'Скарабеи на Ниле'
            : id === 'sailor'
              ? 'Утята на канале в Риге'
              : id === 'panama'
                ? 'Египет'
                : 'Лапландия'
        const detail =
          id === 'sun'
            ? 'Защищает от жары на 73%'
            : id === 'panama'
              ? 'Защищает от солнца'
              : id
                ? 'Теплее на ' + Math.round((1 - CLOTHES[id][1]) * 100) + '%'
                : 'Родная кожа'
        return act(
          'wear-' + (id || 'none'),
          icon(available ? (id ? 'coat' : 'paw') : 'lock') +
            '<span><b>' +
            name +
            '</b><small>' +
            (available ? (isOn ? 'Сейчас на Орландине' : detail) : found) +
            '</small></span>',
          'catalogue-item' + (isOn ? ' current' : ''),
          available ? '' : 'disabled',
        )
      }
      content =
        '<div class="catalogue clothes">' + ['', ...Object.keys(CLOTHES)].map(option).join('') + '</div>'
      break
    }
    case 'awards': {
      content =
        '<div class="catalogue">' +
        Object.entries(AWARDS)
          .map(([id, [name, text]]) => {
            const got = p.awards.includes(id)
            return (
              '<article class="catalogue-item ' +
              (got ? 'current' : '') +
              '">' +
              icon(got ? 'trophy' : 'lock') +
              '<span><b>' +
              name +
              '</b><small>' +
              text +
              '</small></span></article>'
            )
          })
          .join('') +
        '</div>'
      break
    }
    case 'controls': {
      content =
        '<div class="keys">' +
        controlRows(controls) +
        '</div><p class="note">За край Орландина цепляется сама. Удерживай направление прыжка.</p>'
      break
    }
    default: {
      const home = profile.data.worlds.reduce((n, w, i) => n + profile.count(i, IN_LOFT), 0)
      content =
        collection(profile, false, 'details') +
        '<div class="summary"><span>' +
        icon('brick') +
        results(
          profile.total,
          SEASONS.reduce((s, r) => s + r.count, 0),
        ) +
        '</span><span>' +
        icon('chair') +
        results(profile.chairs, 4 * CHAIR_COUNT) +
        '</span><span>' +
        icon('trophy') +
        results(p.awards.length, Object.keys(AWARDS).length) +
        '</span></div>' +
        (profile.ready
          ? '<div class="commands">' +
            row('finalCheck', 'Соединить четыре сезона', 'star', 'primary') +
            '</div>'
          : home
            ? '<p class="note">В мансарде на полу ещё ' + home + ' дет.</p>'
            : '<p class="note">Собери четыре набора, чтобы соединить их в одну модель.</p>')
    }
  }
  return trim('Альбом', nav + content, 'Рига · Четыре сезона', 'album')
}
export function seasonScreen(profile, id, allowTravel) {
  const s = SEASONS[id],
    w = profile.data.worlds[id],
    n = profile.placed[id]
  const atHome = profile.count(id, IN_LOFT)
  const abroad = profile.count(id, MISSING)
  return (
    '<section class="panel season">' +
    back() +
    tile(id, 'view') +
    '<div class="description">' +
    '<small class="kicker">' +
    s.season +
    ' · ' +
    s.place +
    '</small><h2>' +
    s.stage +
    '</h2>' +
    '<div class="build-info"><span>' +
    icon('brick') +
    s.model +
    '</span>' +
    results(n, s.count) +
    '</div>' +
    meter(n, s.count) +
    '<div class="detail"><span>' +
    icon('chair') +
    ' Стулья ' +
    w.chairs.length +
    ' / ' +
    CHAIR_COUNT +
    '</span><span>' +
    icon('star') +
    (w.boss ? 'Золотая деталь у тебя' : s.boss) +
    '</span></div>' +
    (atHome
      ? '<p class="note">На полу в мансарде ' + atHome + ' дет. В мире осталось ' + abroad + '.</p>'
      : '') +
    '<nav class="actions">' +
    (allowTravel
      ? row('travel-' + id, w.checkpoint ? 'Продолжить с флажка' : 'Войти в картину', 'go', 'primary') +
        row('atlas-' + id, 'Маршрут и находки', 'path') +
        row('model-' + id, 'Рассмотреть набор', 'lens') +
        (w.checkpoint ? row('start-' + id, 'С начала уровня', 'paw') : '') +
        (n === s.count ? row('risk-' + id, 'Сбросить с полки', 'brick') : '') +
        (profile.ready ? row('finalCheck', 'Соединить четыре сезона', 'star') : '')
      : row('model-' + id, 'Рассмотреть набор', 'lens') +
        row('atlas-' + id, 'Маршрут и находки', 'path') +
        row('back', 'Вернуться', 'book', 'primary')) +
    '</nav></div></section>'
  )
}
export function routeScreen(profile, id, stage) {
  const travel = !!stage && !stage.sprint && (stage.id === id || stage.id < 0)
  const local = stage?.id === id
  const w = profile.data.worlds[id]
  const active = local ? stage.checkpoint : w.checkpoint
  const rows = sections(profile, id, local ? stage.level : undefined)
  const secrets = rows.reduce((n, r) => n + r.taken, 0)
  const here = profile.count(id, MISSING)
  const home = profile.count(id, IN_LOFT)
  const description = travel
    ? rows.some((c) => !c.accessible)
      ? 'Флажки открывают новые участки. К любому найденному флажку можно вернуться.'
      : 'Выбери участок, чтобы начать с его флажка.'
    : 'К флажкам можно вернуться из мансарды.'
  const items = rows
    .map((c) => {
      const current = (local || w.checkpoint) && active === c.index
      const face = c.accessible ? (c.explored ? 'check' : current ? 'paw' : 'flag') : 'lock'
      const notes = c.accessible
        ? [
            c.chairs ? icon('chair') + c.chairs : '',
            c.clothes ? icon('coat') + c.clothes : '',
            c.gold ? icon('star') : '',
            c.bell ? icon('bell') : '',
            c.window ? icon(c.window.star ? 'star' : 'stamp') : '',
            c.mail
              ? '<span class="mail-note ' +
                (c.mail.got ? 'done' : '') +
                '">' +
                icon('letter') +
                (c.mail.got ? icon('check') : '') +
                '</span>'
              : '',
          ].join('')
        : ''
      const counter = c.accessible ? icon('brick') + ' ' + c.here : ''
      const available = c.accessible && travel
      return act(
        'visit-' + id + '-' + c.index,
        '<i class="pin">' +
          icon(face) +
          '</i>' +
          '<span><b>' +
          c.name +
          (c.ducks != null ? ' · Утята ' + c.ducks + '/3' : '') +
          (c.sobek != null ? (c.sobek ? ' · Себек ✓' : ' · Себек слева') : '') +
          '</b>' +
          (c.clue ? '<small>' + c.clue + '</small>' : '') +
          (c.window
            ? '<small class="mail-clue">' +
              (c.window.star ? '★ ' : c.window.found ? 'Витраж · ' : 'За рамой · ') +
              c.window.name +
              (c.window.found
                ? c.window.star
                  ? ''
                  : ' · найди звезду'
                : c.window.dir > 0
                  ? ' · справа'
                  : ' · слева') +
              '</small>'
            : '') +
          (c.mail && !c.mail.got
            ? '<small class="mail-clue">За маркой «' +
              c.mail.name +
              '» ' +
              (c.mail.dir > 0 ? 'направо' : 'налево') +
              '</small>'
            : '') +
          '</span>' +
          '<i class="spots">' +
          notes +
          '</i><i class="lost">' +
          counter +
          '</i>' +
          (available ? icon('arrow') : ''),
        'chapter' + (current ? ' here' : '') + (c.explored ? ' cleared' : ''),
        available ? '' : 'disabled',
      )
    })
    .join('')
  return trim(
    'Маршрут и находки',
    '<div class="itinerary"><div class="postcard">' +
      tile(id, 'view') +
      '<h3>' +
      SEASONS[id].stage +
      '</h3><span>' +
      icon('brick') +
      ' В картине осталось ' +
      here +
      '</span>' +
      (home ? '<span>' + icon('home') + ' На полу в мансарде ' + home + '</span>' : '') +
      '<p>' +
      description +
      '</p>' +
      row('ways-' + id, 'Тайные тропы · ' + secrets + ' / 6', 'paw', 'post-link find-secret') +
      row(
        'stamp-' + (id * 3 + Math.max(0, rows.find((c) => c.mail && !c.mail.got)?.mail?.n ?? 0)),
        'Марки Маз · ' + stampCount(w) + ' / 3',
        'letter',
        'post-link',
      ) +
      (travel ? row('express-' + id, 'Экспресс', 'timer', 'post-link') : '') +
      '</div><div class="stops">' +
      items +
      '</div></div>' +
      (!travel ? '<nav class="commands">' + row('back', 'Вернуться', 'book') + '</nav>' : ''),
    SEASONS[id].season + ' · ' + SEASONS[id].place,
    'atlas',
  )
}
export function waysScreen(profile, id, stage) {
  const paths = hiddenWays(profile, id, stage?.id === id ? stage.level : undefined)
  const travel = !!stage && !stage.sprint && !stage.dream && (stage.id === id || stage.id === -1)
  const start = paths.find((p) => p.flag.accessible && !p.found) ?? paths.find((p) => p.flag.accessible)
  const focus = travel && start ? 'seek-' + id + '-' + start.key : 'back'
  const html = trim(
    'Тайные тропы',
    trailChart(paths, id, travel),
    SEASONS[id].season + ' · ' + SEASONS[id].place,
    'trails',
  )
  return { html, focus }
}
export function confirmScreen(id) {
  const finale = id === 'all'
  return trim(
    finale ? 'Четыре сезона' : 'Сбросить с полки?',
    (finale
      ? '<p>Орландина смахнёт общую модель. Часть деталей останется в мансарде, за остальными придётся вернуться в картины. Победы над боссами сохранятся.</p>'
      : '<p>Часть деталей окажется на полу, остальные придётся искать в картине «' +
        SEASONS[id].stage +
        '». Победа над боссом сохранится.</p>') +
      '<div class="commands">' +
      row('back', 'Назад', 'home') +
      row('smash-' + id, finale ? 'Собрать вместе' : 'Толкнуть лапой', 'paw', 'primary') +
      '</div>',
    finale ? 'Финал' : 'Проверка гравитации',
    'confirm',
  )
}
export function filmPause(show) {
  const leave = show.free || !show.result
  const label = show.free ? 'Выйти из режима' : 'Отмена без потери деталей'
  return trim(
    'Пауза',
    '<nav class="actions">' +
      row('continue', 'Продолжить', 'go', 'primary') +
      row(
        'skip',
        show.result ? 'К результату' : show.lastStrike ? 'Ускорить падение' : 'К последнему удару',
        'arrow',
      ) +
      (leave ? row('cancel', label, 'home') : '') +
      '</nav>',
    show.review ? 'Повтор' : show.free ? 'Свободное разрушение' : 'На краю',
    'small',
  )
}
export function resultScreen(result) {
  const free = result.mode === 'free',
    finale = result.mode === 'finale'
  if (finale) {
    return (
      '<section class="finale"><h2>Everything is better<br>when it&#39;s in pieces.</h2><nav class="actions">' +
      row('replayCheck', 'Сыграть заново', 'go', 'primary') +
      row('home', 'Вернуться в мансарду', 'home') +
      row('review', 'Посмотреть падение', 'paw') +
      '</nav></section>'
    )
  }
  return trim(
    free ? 'Ещё раз?' : 'Так и было.',
    free
      ? '<p>Все детали остались в коллекции.</p><nav class="actions">' +
          row('try-' + result.id, 'Смахнуть снова', 'paw', 'primary') +
          row('review', 'Посмотреть повтор', 'go') +
          row('free', 'Другой набор', 'brick') +
          row('back', 'Вернуться', 'home') +
          '</nav>'
      : '<p>На полу осталось ' +
          result.home +
          ' дет. Ещё ' +
          result.missing +
          ' можно найти в картине.</p><div class="commands">' +
          row('home', 'Пойти за деталями', 'go', 'primary') +
          row('review', 'Повтор', 'paw') +
          '</div>',
    'Маз всё видела',
    'confirm',
  )
}
export function replayScreen() {
  return trim(
    'Новое приключение?',
    '<p>Наборы и маршруты начнутся с нуля. Достижения, одежда и деталь № 42 останутся у тебя.</p><div class="commands">' +
      row('back', 'Назад', 'home') +
      row('replay', 'Сыграть заново', 'go', 'primary') +
      '</div>',
    'Четыре сезона',
    'confirm',
  )
}

export class Menu {
  constructor(root, controls, act, sound) {
    this.element = document.createElement('main')
    root.append(this.element)
    this.controls = controls
    this.act = act
    this.sound = sound
    this.selected = 0
    this.buttons = []
    this.element.addEventListener('pointermove', (e) => {
      const btn = e.target.closest('button')
      const at = this.buttons.indexOf(btn)
      if (at >= 0) this.select(at)
    })
    // Browsers can drop the synthetic click immediately following a pinch.
    // Commit a deliberate tap on release, respecting cancelled pan gestures.
    let tap = null,
      last = null
    this.element.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return
      const btn = e.target.closest('button')
      tap = btn && e.isPrimary ? { id: e.pointerId, x: e.clientX, y: e.clientY, btn } : null
    })
    this.element.addEventListener('pointercancel', () => (tap = null))
    this.element.addEventListener('pointerup', (e) => {
      if (tap?.id !== e.pointerId) return
      const { x, y, btn } = tap
      tap = null
      if (btn.disabled || !this.buttons.includes(btn) || Math.hypot(x - e.clientX, y - e.clientY) > 13.5)
        return
      last = { time: e.timeStamp, id: e.pointerId, x: e.clientX, y: e.clientY }
      this.go(btn.dataset.action, e)
    })
    // A page transition on pointerup can put a different button under
    // the same finger before the browser dispatches the follow-up click.
    root.addEventListener(
      'click',
      (e) => {
        if (!e.detail || !last || e.timeStamp - last.time > 640) return
        if (e.pointerType !== 'touch' && !e.sourceCapabilities?.firesTouchEvents) return
        if (e.pointerId === last.id || Math.hypot(last.x - e.clientX, last.y - e.clientY) < 2) {
          e.preventDefault()
          e.stopPropagation()
          last = null
        }
      },
      true,
    )
    this.element.addEventListener('click', (e) => {
      const btn = e.target.closest('button')
      if (!btn || btn.disabled || !this.buttons.includes(btn)) return
      this.go(btn.dataset.action, e)
    })
    this.element.addEventListener('focusin', (e) => {
      const at = this.buttons.indexOf(e.target)
      if (at >= 0) this.select(at)
    })
    this.hide()
  }
  get open() {
    return !this.element.hidden
  }
  hide() {
    this.element.hidden = true
    this.element.innerHTML = ''
    this.buttons = []
    this.controls.clear()
  }
  show(page, html, active, overlay = true) {
    const el = this.element
    this.page = page
    this.lastDevice = this.controls.device
    this.controls.mode = 'menu'
    this.controls.clear()
    el.hidden = false
    el.className = overlay ? 'overlay' : ''
    el.innerHTML = html
    this.panel = el.querySelector('.panel')
    this.buttons = Array.from(el.querySelectorAll('button:not(:disabled)'))
    let at = this.buttons.findIndex((btn) => btn.dataset.action === active)
    if (at < 0)
      at = this.buttons.findIndex(
        (btn) => !btn.classList.contains('close-btn') && !btn.classList.contains('tab'),
      )
    if (at < 0) at = this.buttons.findIndex((btn) => btn.classList.contains('current'))
    this.selected = -1
    this.select(Math.max(0, at), false)
  }
  select(index, audible = true) {
    if (index === this.selected || !this.buttons[index]) return
    if (audible) this.sound('select')
    this.buttons[this.selected]?.classList.remove('selected')
    this.selected = index
    const el = this.buttons[index]
    el.classList.add('selected')
    if (
      audible ||
      this.page === 'atlas' ||
      this.page === 'stamps' ||
      this.page === 'library' ||
      this.page === 'ways'
    )
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  go(name, e) {
    this.sound(name === 'back' ? 'back' : 'ok')
    let change = 1
    if (name.startsWith('tune-') && (e?.detail || e?.pointerType === 'touch')) {
      const r = e.currentTarget === this.element ? e.target.closest('button').getBoundingClientRect() : null
      if (r && e.clientX - r.left < r.width * 0.731) change = -1
    }
    this.act(name, change)
  }
  tick(v, dt = 0) {
    if (!this.buttons.length) return
    if (this.lastDevice !== this.controls.device && this.page === 'controls') {
      this.lastDevice = this.controls.device
      this.element.querySelector('.keys').innerHTML = controlRows(this.controls)
    }
    const panel = this.page === 'atlas' ? this.panel?.querySelector('.stops') : this.panel
    const rightStick = this.controls.camera.y
    if (panel && rightStick && dt)
      panel.scrollTop += rightStick * dt * Math.max(420, panel.clientHeight * 1.56)
    if (v.back) return this.go('back')
    if (v.book && this.page !== 'film' && this.page !== 'finishRace')
      return this.go(bookTabs.includes(this.page) ? 'back' : 'book')
    if (v.mute) return this.act('mute')
    const btn = this.buttons[this.selected]
    if (!btn) return
    if (v.confirm) return this.go(btn.dataset.action)
    const horizontal = v.left || v.right
    const direction = v.up || v.left || v.prev ? -1 : 1
    if (horizontal && btn.dataset.action.startsWith('tune-')) {
      this.sound('select')
      return this.act(btn.dataset.action, direction)
    }
    if (v.prev || v.next) {
      if (bookTabs.includes(this.page))
        return this.act(
          bookTabs[(bookTabs.indexOf(this.page) + direction + bookTabs.length) % bookTabs.length],
        )
    }
    if (!horizontal && (v.up || v.down)) {
      if (this.page === 'settings') {
        // A short landscape window splits the options into two columns.
        // Traverse them in reading order. Left and right adjust the value.
        const n = this.buttons.length - 1
        this.select(1 + ((this.selected - 1 + direction + n) % n))
        return
      }
      if (panel && (this.page === 'controls' || this.page === 'awards')) {
        const delta = panel.scrollHeight - panel.clientHeight
        if (delta > 1 && (direction > 0 ? panel.scrollTop < delta - 1 : panel.scrollTop > 1)) {
          panel.scrollTop += direction * Math.max(62, panel.clientHeight * 0.362)
          return
        }
      }
    }
    if (horizontal || v.up || v.down) {
      const xy = (b) => {
        const r = b.getBoundingClientRect()
        return [r.left + r.width * 0.5, r.top + r.height * 0.5]
      }
      const [x, y] = xy(btn)
      let closest = -1,
        cost = Infinity
      this.buttons.forEach((b, index) => {
        if (b === btn || b.classList.contains('close-btn')) return
        const [u, w] = xy(b)
        const a = (horizontal ? u - x : w - y) * direction
        const d = Math.abs(horizontal ? w - y : u - x)
        if (a < 4 || d > a * 2.7) return
        const value = a + d * 1.72
        if (value < cost) {
          closest = index
          cost = value
        }
      })
      const start = this.buttons[0].classList.contains('close-btn') ? 1 : 0
      if (closest < 0) {
        const len = this.buttons.length - start
        if (!len) return
        closest = start + ((this.selected - start + direction + len) % len)
      }
      this.select(closest)
    }
  }
}

const medal = (i) => '<i class="prize rank-' + i + '">' + icon(i === 3 ? 'flag' : 'trophy') + '</i>'
const medals = (id) =>
  '<span class="race-goals">' +
  podium[id]
    .map(
      (s, i) =>
        '<span title="' + medalNames[i] + '">' + medal(i) + clockText(s * hz).slice(0, -3) + '</span>',
    )
    .join('') +
  '</span>'
export function expressScreen(profile, echo) {
  const cards = SEASONS.map(({ place }, id) => {
    const best = profile.data.races[id]
    const score = best ? scoreTicks(best) : 0
    const record = best ? medal(tier(id, score)) + clockText(score) : icon('timer') + ' Нет рекорда'
    return act(
      'startRace-' + id,
      tile(id) +
        '<span class="race-entry"><b>' +
        place +
        '</b><span class="best-time">' +
        record +
        '</span>' +
        medals(id) +
        '</span>' +
        icon('go'),
      'circuit',
      'aria-label="Старт · ' + place + '"',
    )
  }).join('')
  return trim(
    'Экспресс',
    '<p class="race-copy">От старта до арены на время. Таймер ждёт первого шага. Пролети без промахов, чтобы снять 3, 4 или 5 секунд за рейс.</p>' +
      '<div class="circuits">' +
      cards +
      '</div>' +
      '<div class="race-footer">' +
      act(
        'toggleEcho',
        icon(echo ? 'check' : 'timer') + ' След рекорда · ' + (echo ? 'вкл.' : 'выкл.'),
        'tab' + (echo ? ' current' : ''),
        'aria-pressed="' + echo + '"',
      ) +
      '<small>Загадки решены, боссы отдыхают. Сюжет и коллекция сохранятся как были.</small></div>',
    'Четыре сезона · гонка на время',
    'timetrial',
  )
}

export function finishRaceScreen(stage) {
  const r = stage.sprint,
    id = stage.id
  const rank = tier(id, r.score)
  const detail = r.best
    ? 'Предыдущий рекорд · ' +
      clockText(scoreTicks(r.best)) +
      ' (' +
      deltaText(r.score - scoreTicks(r.best)) +
      ')'
    : 'Первая попытка на этой трассе'
  const lines = [...r.splits, r.score]
    .map((t, j) => {
      const old = r.best && (j === 3 ? scoreTicks(r.best) : r.best.splits[j])
      const dif = old === null ? '' : deltaText(t - old)
      return (
        '<div><b>' +
        (j + 1) * 25 +
        '%</b><span>' +
        clockText(t) +
        '</span><small class="' +
        (old >= t ? 'gain-time' : '') +
        '">' +
        dif +
        '</small></div>'
      )
    })
    .join('')
  return trim(
    r.faster ? 'Личный рекорд!' : 'Финиш',
    '<div class="race-final"><div class="podium">' +
      medal(rank) +
      '<b>' +
      medalNames[rank] +
      '</b>' +
      '<strong>' +
      clockText(r.score) +
      '</strong><span>В пути ' +
      clockText(r.ticks) +
      (r.bonus ? ' · Почта −' + r.bonus + ' с' : ' · Падений ' + r.falls) +
      '</span>' +
      medals(id) +
      '</div><div class="splits">' +
      lines +
      '</div></div>' +
      '<p class="race-delta">' +
      detail +
      '</p><nav class="race-footer">' +
      row('startRace-' + id, 'Ещё раз', 'rewind', 'primary') +
      row('express-' + id, 'Все трассы', 'timer') +
      row('home', 'В мансарду', 'home') +
      '</nav>',
    'Экспресс · ' + SEASONS[id].place,
    'timetrial',
  )
}
