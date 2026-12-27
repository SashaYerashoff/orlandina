import { icon } from './icons.js'
import { randomSeed } from '../core/catalog.js'

const paper = '#fff1cc',
  ink = '#633952',
  gilt = '#cc914e'
const groups = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
const path = (d, c, s = 'none', w = 1.5) =>
  '<path d="' + d + '" fill="' + c + '" stroke="' + s + '" stroke-width="' + w + '"/>'
const line = (d, c = ink, w = 1.55) => path(d, 'none', c, w)
const rect = (x, y, w, h, c, r = 0) =>
  '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + c + '"/>'
const dot = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'
const era = [
  ['#317d78', '#a13e39', '#c5d391', '#f9e3b2', '#8ecbc0'],
  ['#147a89', '#a63f24', '#e7a65a', '#ffe2a1', '#7fcbcb'],
  ['#285756', '#bc3033', '#e69759', '#ffdeac', '#a6cfc6'],
  ['#266180', '#952941', '#a4cad5', '#eff1dd', '#75b7c9'],
]
function motif(id, i) {
  const [fir, red, ochre] = era[id]
  if (id === 0) {
    const c = ['#efc477', '#dc8559', '#7eaba0'][i % 3]
    return (
      rect(-13, -21, 26, 22, c) +
      path('M-16-21L-2-36H2L16-21Z', red) +
      rect(6, -35, 4, 9, red) +
      rect(-3, -8, 6, 9, ink, 2) +
      dot(0, -26, 2.1, paper) +
      groups(3, (n) => rect(-9 + n * 7, -17, 4, 6, ink, 0.96) + rect(-9 + n * 7, -17, 3, 4, paper))
    )
  }
  if (id === 1)
    return i % 2
      ? path('M-23 0L-3-31L24 0Z', ochre, ink, 1) +
          path('M-3-31L3 0H24Z', '#ad5235') +
          path('M-3-31L-8-23H4Z', paper) +
          line('M-27 2H21m-32 4h35', gilt, 1.3)
      : path('M-4 0Q3-11-3-27Q6-15 2 0Z', '#934735') +
          groups(
            5,
            (n) =>
              '<g transform="translate(-1,-24) rotate(' +
              (n * 48 - 184) +
              ')">' +
              path('M0 0Q7-12 21 3Q10-2 0 2Z', fir) +
              '</g>',
          )
  if (id === 2)
    return i % 2
      ? line('M-11 0v-24M11 0v-24M-16-17h32M0-24v6', red, 3.8) +
          path('M-21-30Q0-26 21-30L18-24H-18Z', ink) +
          line('M-16-22h32', red, 2)
      : line('M-2 1L0-27M-1-8L-11-22M0-14L11-25', ink, 2.6) +
          groups(11, (k) =>
            dot(
              Math.sin(k * 2.15) * 12,
              -22 + 9 * Math.cos(k * 2.23),
              5.83,
              ['#cf4333', '#e8793a', '#b83929'][k % 3],
            ),
          )
  return groups(
    2,
    (k) =>
      '<g transform="translate(' +
      (k ? 8 : -6) +
      ',0) scale(' +
      (k ? 0.68 : 1) +
      ')">' +
      rect(-2, -18, 4, 18, ink) +
      path('M0-36L-10-19H-6L-14-8H14L6-19H10Z', fir) +
      path('M0-36L-8-23L-3-24L1-20L7-24Z', paper) +
      '</g>',
  )
}

function chart(ways, id, active) {
  const [fir, red, land, sky, water] = era[id]
  const rng = randomSeed(7964 + id * 57)
  const rows = ways.map((w, i) => {
    const x = 172 + Math.round(20 * Math.sin(i * 1.78 + id)),
      y = 339 - i * 66,
      dir = w.dir
    const px = x + dir * 94,
      py = y - 17
    return { i, w, x, y, px, py }
  })
  const folds = groups(
    3,
    (i) => '<path d="M' + (49 + 118 * i) + ' 4v396" stroke="#7b5036" stroke-dasharray="3,4" opacity=".34"/>',
  )
  const border = rect(1, 1, 342, 402, ink, 14) + rect(4, 4, 336, 396, gilt, 11) + rect(6, 6, 332, 392, sky, 9)
  const coast = path('M10 296Q78 287 132 318T334 252V389H10Z', land)
  const lake = path('M11 155Q51 181 116 147T333 131V209Q282 173 191 194T11 207Z', water)
  const stream = groups(6, (i) =>
    line(
      'M14 ' + (172 + 5 * i) + 'Q58 ' + (191 + 5 * i) + ' 132 ' + (163 + 5 * i) + 'T330 ' + (148 + 5 * i),
      paper,
      1.139,
    ),
  )
  const pieces = groups(125, (i) =>
    dot(14 + rng() * 317, 14 + rng() * 377, 0.47 + rng(), i % 3 ? gilt : paper),
  )
  const burg = rows
    .map(({ i, w, x, y }) => {
      const f = x - w.dir * 95
      return (
        '<g transform="translate(' +
        f +
        ',' +
        (y + 5) +
        ')">' +
        groups(
          3,
          (k) =>
            '<g transform="translate(' +
            (k - 1) * 25 +
            ',' +
            (k === 1 ? -7 : 0) +
            ') scale(' +
            (k === 1 ? 1.18 : 0.782) +
            ')">' +
            motif(id, (i + 2 * k) % 5) +
            '</g>',
        ) +
        '</g>'
      )
    })
    .join('')
  const track =
    'M166 375' + rows.map(({ x, y }) => 'Q' + x + ' ' + (y + 32) + ' ' + x + ' ' + y).join('') + 'L174 33'
  const promenade =
    line(track, paper, 12) +
    '<path d="' +
    track +
    '" stroke="' +
    fir +
    '" stroke-width="3.7" fill="none" stroke-dasharray="3 7"/>'
  const stems = rows
    .map(({ i, w, x, y, px, py }) => {
      const c = w.found ? fir : w.flag.accessible ? red : '#9c8b7b'
      return (
        '<g class="track-' +
        i +
        '">' +
        line('M' + x + ' ' + y + 'Q' + (x + w.dir * 36) + ' ' + (y - 33) + ' ' + px + ' ' + py, paper, 7) +
        '<path d="M' +
        x +
        ' ' +
        y +
        'Q' +
        (x + w.dir * 36) +
        ' ' +
        (y - 33) +
        ' ' +
        px +
        ' ' +
        py +
        '" fill="none" stroke="' +
        c +
        '" stroke-width="3" stroke-dasharray="4 5"/>' +
        dot(x, y, 7, ink) +
        dot(x, y, 4.7, paper) +
        dot(px, py, 22, paper) +
        dot(px, py, 19, c) +
        '<text x="' +
        px +
        '" y="' +
        (py + 8) +
        '" text-anchor="middle" fill="' +
        paper +
        '" font-size="24" font-weight="900">' +
        (w.flag.accessible ? i + 1 : '?') +
        '</text>' +
        (w.found
          ? dot(px + 16, py - 15, 9, fir) + line('M' + (px + 12) + ' ' + (py - 15) + 'l3 3 6-7', paper, 2.4)
          : '') +
        '</g>'
      )
    })
    .join('')
  const start =
    dot(166, 375, 11, ink) +
    dot(166, 375, 7, paper) +
    line('M174 35V14', ink, 2.6) +
    path('M174 13l25 6-25 6Z', red)
  const labels = active
    ? rows
        .map(({ w, i, px, py }) =>
          w.flag.accessible
            ? '<label class="chart-point focus-' +
              i +
              '" aria-hidden="true" for="explore-' +
              w.key +
              '" style="left:' +
              px / 3.44 +
              '%;top:' +
              py / 4.04 +
              '%"></label>'
            : '',
        )
        .join('')
    : ''
  return (
    '<figure class="trail-chart"><svg viewBox="0 0 344 404" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    border +
    coast +
    lake +
    stream +
    pieces +
    folds +
    burg +
    promenade +
    stems +
    start +
    '</svg>' +
    labels +
    '</figure>'
  )
}
export function trailChart(paths, id, active) {
  const count = paths.reduce((sum, w) => sum + w.count, 0)
  const options = paths
    .map((w, i) => {
      const open = w.flag.accessible,
        can = active && open
      const name = open ? w.title : 'Дойди до флажка'
      const note = open
        ? w.key === 'bell'
          ? w.guide
          : (w.dir > 0 ? 'Вправо' : 'Влево') + ' · ' + w.guide
        : '«' + w.flag.name + '»'
      const state = open ? (w.found ? icon('check') : w.count + '/' + w.total) : icon('lock')
      return (
        '<button class="trace-button' +
        (w.found ? ' done' : '') +
        '" id="explore-' +
        w.key +
        '" data-action="seek-' +
        id +
        '-' +
        w.key +
        '" ' +
        (can ? '' : 'disabled') +
        '>' +
        '<i>' +
        (i + 1) +
        '</i><span><b>' +
        icon(open ? w.icon : 'flag') +
        name +
        '</b><small>' +
        note +
        '</small></span><strong>' +
        state +
        '</strong></button>'
      )
    })
    .join('')
  const label = active
    ? 'Выбери тропу. От флажка к тайнику тебя поведёт кошачье чутьё.'
    : 'Начать поиск можно в мансарде или в самой картине.'
  return (
    '<div class="trail-layout">' +
    chart(paths, id, active) +
    '<div class="trail-notes"><p>' +
    icon('star') +
    count +
    ' из 6　·　' +
    label +
    '</p><nav>' +
    options +
    '</nav></div></div>'
  )
}
