import { SEASONS } from '../core/catalog.js'
import { stampName, stamped, replies, totalStamps } from '../play/airmail.js'
import { makeCourse } from '../play/routes.js'
import { flagAccessible } from '../play/atlas.js'
import { districtNames } from '../play/districts.js'
import { icon } from './icons.js'

// Miniature travel posters. The same engraved stamp appears enlarged on
// the letter, without a second set of images to load in the offline build.
const paper = '#fff1c8',
  amber = '#ffba44',
  red = '#c8362b',
  jade = '#169789',
  blue = '#215175',
  ink = '#143749'
const colors = [
  ['#107367', '#82d9c0', '#183f55', '#fb7442'],
  ['#a04922', '#ffce74', '#683449', '#189c94'],
  ['#982b31', '#fec49b', '#593353', '#cc3530'],
  ['#283967', '#4467a0', '#1b2342', '#51e8ce'],
]
const path = (d, c, p = '', w = 1.5) =>
  '<path d="' +
  d +
  '" fill="' +
  (c || 'none') +
  '"' +
  (p ? ' stroke="' + p + '" stroke-width="' + w + '"' : '') +
  '/>'
const rect = (x, y, w, h, c, r = 0) =>
  '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + c + '"/>'
const orb = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'
const many = (n, paint) => Array.from({ length: n }, (_, i) => paint(i)).join('')
const waves = many(3, (i) =>
  path(
    'M6 ' + (54 + i * 4) + 'q5 3 10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0',
    null,
    i === 0 ? paper : '#65c6b6',
    1.33,
  ),
)
const mast = path('M44 47V17m-3 3h7', null, ink, 2.1)
const hull = path('M15 42l8 13h44l12-13z', ink) + path('M17 43h59l-3 4H20z', red)
const cord = path('M5 46Q31 54 51 24Q72 37 87 25', null, paper)
const deck = rect(5, 49, 82, 16, blue)
const pine = (x, y, c) => path('M' + x + ' ' + y + 'l-5 12h2l-5 9h3l-5 8h20l-5-8h3l-5-9h2z', c)
const moon = orb(69, 23, 11, paper)
const line = (d, c = ink, w = 2) => path(d, null, c, w)
function drawing(k) {
  switch (k) {
    case 0:
      return (
        rect(19, 31, 54, 30, ink) +
        rect(23, 33, 46, 22, amber) +
        many(5, (i) => path('M' + (21 + 10 * i) + ' 17h10l4 14q-6 10-12 0z', i % 2 ? paper : red)) +
        path('M21 17l-7 14q5 9 10 0z', red) +
        many(
          4,
          (i) => orb(26 + 13 * i, 48, 6, i % 2 ? jade : red) + line('M' + (26 + i * 13) + ' 43l2-4', ink),
        ) +
        rect(15, 54, 63, 5, '#995133') +
        rect(15, 53, 63, 2, paper)
      )
    case 1:
      return (
        moon +
        deck +
        mast +
        path('M44 18l14 3-14 3z', red) +
        rect(24, 28, 40, 17, paper, 2) +
        rect(21, 27, 46, 3, ink, 1.3) +
        many(4, (i) => rect(27 + 9 * i, 32, 7, 8, jade, 1)) +
        hull +
        orb(48, 47, 5, paper) +
        orb(48, 47, 2, ink) +
        waves
      )
    case 2:
      return (
        moon +
        deck +
        line('M18 53l12-33l8 33M15 53h29M19 30L66 14l-2 6-45 14z', ink, 3) +
        line('M63 20v16q5 4 0 6q-4 0-3-3', ink) +
        rect(51, 41, 23, 14, red, 1.2) +
        rect(61, 41, 3, 14, paper) +
        rect(51, 45, 23, 2, amber) +
        rect(22, 28, 14, 9, amber, 1) +
        rect(25, 29, 8, 6, blue)
      )
    case 3:
      return (
        orb(62, 30, 14, red) +
        path('M9 55l27-19 31 19', amber) +
        line('M44 58q-4-16-2-29', ink, 5) +
        many(
          7,
          (i) =>
            '<g transform="rotate(' +
            (i - 3) * 34 +
            ' 42 30)">' +
            path('M42 30Q46 9 64 17Q48 19 42 30', i % 2 ? ink : '#087573') +
            '</g>',
        ) +
        many(3, (i) => orb(38 + i * 4, 32 + (i % 2) * 4, 3, '#9b4120')) +
        path('M5 55Q41 51 87 57v8H5z', jade)
      )
    case 4:
      return (
        orb(43, 27, 14, '#dc4725') +
        deck +
        mast +
        path('M42 10L14 38l28 3z', paper) +
        path('M48 18v22l19-2z', jade) +
        path('M14 37Q37 58 79 31Q59 57 43 54Q19 54 14 37', ink) +
        waves
      )
    case 5:
      return (
        orb(46, 27, 15, paper) +
        line('M46 15v41M16 28L76 23M35 55h22', ink, 3.8) +
        orb(46, 23, 5, red) +
        many(
          2,
          (i) =>
            '<g transform="translate(' +
            (22 + 47 * i) +
            ' ' +
            (27 - 4 * i) +
            ')">' +
            line('M0 0L-10 18H10z', ink, 1.4) +
            path('M-12 18Q0 34 12 18z', jade, ink, 1.6) +
            '</g>',
        )
      )
    case 6:
      return (
        orb(69, 27, 10, paper) +
        cord +
        line('M46 45q-12 4-9 10t-14 3', ink, 1.8) +
        path('M24 24l21-12 20 12-19 23z', red, ink) +
        path('M25 24l21 23V24L45 12z', paper) +
        line('M26 24h38M45 13l1 33', ink, 1.35) +
        path('M22 30l-11 5v-8zM67 28l10-6v10zM35 49l-6-4v9z', jade)
      )
    case 7:
      return (
        line('M6 9Q41 25 86 8', ink) +
        orb(46, 35, 20, red) +
        many(5, (i) =>
          line(
            'M' +
              (28 + (i - 2) ** 2) +
              ' ' +
              (23 + i * 6) +
              'q' +
              (18 - (i - 2) ** 2) +
              ' 4 ' +
              (36 - 2 * (i - 2) ** 2) +
              ' 0',
            '#ff9641',
            1.65,
          ),
        ) +
        rect(35, 14, 22, 5, ink, 1) +
        rect(35, 51, 22, 5, ink, 1) +
        rect(44, 55, 4, 8, red) +
        orb(46, 36, 9, paper) +
        path('M43 32l3-3 3 3 4 2-3 4-4 5-4-5-3-4z', red)
      )
    case 8:
      return (
        line('M19 58l41-31m-34 2 41 29', ink, 5) +
        rect(23, 30, 47, 24, red, 8) +
        many(8, (i) => line('M' + (26 + i * 5) + ' 33l' + (i % 2 ? -4 : 4) + ' 16', amber, 1.84)) +
        rect(21, 45, 50, 5, ink, 2) +
        rect(20, 25, 52, 10, ink, 4) +
        '<ellipse cx="46" cy="27" rx="25" ry="6" fill="' +
        paper +
        '"/>' +
        orb(46, 27, 4, red) +
        line('M22 11l15 11M70 11L55 22', ink, 3)
      )
    case 9:
      return (
        moon +
        pine(17, 30, ink) +
        pine(76, 31, ink) +
        path('M5 56Q38 50 87 57v8H5z', paper) +
        rect(25, 29, 42, 27, red, 2) +
        rect(22, 24, 48, 10, '#ed5a39', 2) +
        rect(43, 24, 7, 32, amber) +
        line('M46 23C26 27 24 6 37 14L46 23C69 26 70 7 56 14L46 23', amber, 3.7)
      )
    case 10:
      return (
        path('M5 13Q35 41 55 18Q68 7 87 9V28Q70 21 55 34Q38 51 5 17', '#53d9be') +
        path('M5 13Q31 42 60 15Q37 49 5 13', paper) +
        many(6, (i) => orb(15 + i * 12, 13 + ((i * 19) % 29), 1.3, paper)) +
        many(6, (i) => pine(16 + i * 12, 26 + ((i * 19) % 12), i % 2 ? '#182545' : blue)) +
        path('M5 59Q39 50 87 57v8H5z', paper)
      )
    case 11:
      return (
        orb(46, 36, 26, amber) +
        orb(46, 36, 23, red) +
        orb(46, 36, 20, paper) +
        many(12, (i) =>
          orb(
            46 + 16 * Math.sin((i * Math.PI) / 6),
            36 - 16 * Math.cos((i * Math.PI) / 6),
            i % 3 ? 1 : 1.75,
            ink,
          ),
        ) +
        line('M46 23v13l10 4', ink, 3) +
        orb(46, 36, 3, red) +
        line('M16 12l8 8m52-8-8 8', amber, 3)
      )
  }
}
export function vignette(k) {
  const [trim, sky, dark, bright] = colors[Math.floor(k / 3)]
  return (
    '<svg class="postprint" aria-hidden="true" viewBox="0 0 92 72" stroke-linecap="round" stroke-linejoin="round">' +
    rect(0, 0, 92, 72, paper) +
    rect(3, 3, 86, 66, trim) +
    rect(5, 5, 82, 60, sky) +
    path('M5 47l17-10 15 11 19-9 31 13v13H5Z', bright) +
    path('M5 55l12-6 11 4 31-4 28 8v8H5Z', dark) +
    drawing(k) +
    rect(5, 62, 82, 5, trim) +
    rect(6, 6, 14, 14, paper, 7) +
    '<text x="13" y="16" font-size="9" font-weight="900" text-anchor="middle" fill="' +
    trim +
    '">' +
    String(k + 1).padStart(2, '0') +
    '</text></svg>'
  )
}

export function postAlbum(profile, stage, pick) {
  const k = pick ?? 0
  const id = Math.floor(k / 3),
    n = k % 3
  const w = profile.data.worlds[id]
  const level = stage?.id === id ? stage.level : makeCourse(id)
  const lane = level.lanes[n],
    flag = lane.from.index - 1
  const known = flagAccessible(level, w, flag)
  const ride = known && stage && !stage.sprint && (stage.id === id || stage.id < 0)
  const found = stamped(w, n)
  const cards = profile.data.worlds
    .map(
      (world, i) =>
        '<div class="folio"><small>' +
        SEASONS[i].place +
        '</small>' +
        many(3, (j) => {
          const index = i * 3 + j,
            got = stamped(world, j)
          return (
            '<button class="stamp' +
            (got ? ' earned' : '') +
            (index === k ? ' chosen' : '') +
            '" data-action="stamp-' +
            index +
            '" aria-pressed="' +
            (index === k) +
            '" aria-label="' +
            SEASONS[i].place +
            ' · ' +
            stampName(i, j) +
            (got ? ' · Получена' : ' · Не собрана') +
            '">' +
            vignette(index) +
            (got ? '<i>' + icon('check') + '</i>' : '') +
            '</button>'
          )
        }) +
        '</div>',
    )
    .join('')
  const address = (lane.dir > 0 ? 'справа' : 'слева') + ' после флажка'
  const note = known
    ? 'Ищи конверты ' + address + '. Пролети сквозь все кольца, чтобы получить марку.'
    : 'Дойди до флажка «' + districtNames[id][n] + '». Ищи конверты ' + address + '.'
  return (
    '<section class="post-office"><div class="stamp-book"><div class="mail-title"><b>Почта Маз</b><span>' +
    icon('letter') +
    totalStamps(profile) +
    ' / 12</span></div>' +
    cards +
    '</div><div class="correspondence"><article class="letterhead">' +
    '<div class="stamp-line"><span>' +
    SEASONS[id].place +
    '<small>Рейс ' +
    (n + 1) +
    ' · ' +
    (n + 1) +
    ' ' +
    ['кольцо', 'кольца', 'кольца'][n] +
    '</small></span>' +
    '<i class="imprint' +
    (found ? '' : ' sample') +
    '">' +
    vignette(k) +
    '</i></div>' +
    '<h3>' +
    stampName(id, n) +
    '</h3>' +
    (found ? '<p>«' + replies[id][n] + '»</p><footer>Твоя Маз</footer>' : '<p>' + note + '</p>') +
    '</article><button class="option primary" data-action="' +
    (ride ? 'seek-' + id + '-mail' + n : 'atlas-' + id) +
    '">' +
    icon(ride ? 'go' : 'path') +
    '<span>' +
    (ride ? (found ? 'Повторить рейс' : 'По следу к марке') : 'Показать маршрут') +
    '</span></button></div></section>'
  )
}
