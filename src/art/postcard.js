const { min, PI, sin, cos } = Math
const TAU = 2 * PI
const palettes = ['#9c4c32', '#a73c4a', '#a0541d', '#a12b24', '#23677a']
const locations = ['Мансарда', 'Рига', 'Египет', 'Япония', 'Лапландия']
const sides = ['Дома в Риге', 'Весна', 'Лето', 'Осень', 'Зима']

function paw(g, x, y, r) {
  g.save()
  g.translate(x, y)
  g.rotate(-0.27)
  g.beginPath()
  g.moveTo(-0.69 * r, 0.411 * r)
  g.bezierCurveTo(-0.58 * r, 0.135 * r, -0.14 * r, -0.217 * r, 0, -0.213 * r)
  g.bezierCurveTo(0.36 * r, -0.156 * r, 0.943 * r, 0.566 * r, 0.601 * r, 0.752 * r)
  g.bezierCurveTo(0.413 * r, 0.861 * r, 0.144 * r, 0.663 * r, 0.016 * r, 0.693 * r)
  g.bezierCurveTo(-0.35 * r, 0.742 * r, -0.851 * r, 0.96 * r, -0.69 * r, 0.411 * r)
  g.fill()
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      g.beginPath()
      g.ellipse(
        s * (i ? 0.76 : 0.287) * r,
        (i ? -0.217 : -0.639) * r,
        0.209 * r,
        0.309 * r,
        s * (i ? 0.419 : 0.193),
        0,
        TAU,
      )
      g.fill()
    }
  }
  g.restore()
}
function stamp(g, x, y, r, c) {
  g.save()
  g.translate(x, y)
  g.rotate(-0.121)
  g.globalAlpha = 0.837
  g.strokeStyle = g.fillStyle = c
  g.lineWidth = r * 0.038
  for (let j = 0; j < 3; j++) {
    g.beginPath()
    for (let i = 0; i <= 49; i++) {
      const t = i / 49
      const x = (-4.342 + 3.516 * t) * r
      const y = (0.168 * sin(t * 9.671) + 0.193 * (j - 1)) * r
      if (i) g.lineTo(x, y)
      else g.moveTo(x, y)
    }
    g.stroke()
  }
  for (let i = 0; i < 2; i++) {
    g.lineWidth = r * (i ? 0.022 : 0.046)
    g.beginPath()
    g.arc(0, 0, r * (i ? 0.738 : 0.967), 0, TAU)
    g.stroke()
  }
  for (let j = 0; j < 34; j++) {
    g.beginPath()
    g.arc(r * 0.846 * sin((TAU * j) / 34), r * 0.846 * cos((TAU * j) / 34), r * 0.033, 0, TAU)
    g.fill()
  }
  paw(g, 0, 0, r * 0.532)
  g.restore()
}
function ornament(g, x, y, w, c) {
  g.save()
  g.translate(x, y)
  g.fillStyle = g.strokeStyle = c
  g.lineWidth = 0.024 * w
  for (const s of [-1, 1]) {
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(s * w, 0)
    g.moveTo(s * w * 0.213, 0)
    g.bezierCurveTo(s * w * 0.452, -w * 0.266, s * w * 0.847, -w * 0.169, s * w * 0.731, -w * 0.048)
    g.bezierCurveTo(s * w * 0.661, w * 0.013, s * w * 0.571, -w * 0.074, s * w * 0.641, -w * 0.092)
    g.stroke()
  }
  g.beginPath()
  g.moveTo(-w * 0.124, 0)
  g.lineTo(0, -w * 0.114)
  g.lineTo(w * 0.124, 0)
  g.lineTo(0, w * 0.114)
  g.fill()
  g.restore()
}

// Render the same travel stationery at screen and file resolutions.
export function postcard(g, id) {
  const { width: w, height: h } = g.canvas
  const narrow = w / h < 0.871
  const size = min(w, h)
  const border = 0.026 * size
  const ribbon = (narrow ? 0.154 : 0.111) * size
  const line = 0.0021 * size
  const c = id === -2 ? '#522873' : palettes[id + 1]
  g.save()
  const sheet = g.createLinearGradient(0, 0, 0.517 * w, h)
  sheet.addColorStop(0, '#fffae7')
  sheet.addColorStop(0.71, '#fff6dc')
  sheet.addColorStop(1, '#ffedc8')
  g.fillStyle = sheet
  g.beginPath()
  g.rect(0, 0, w, h)
  g.rect(border, border, w - 2 * border, h - ribbon - border)
  g.fill('evenodd')
  g.strokeStyle = '#b18651'
  g.lineWidth = line
  g.strokeRect(border * 0.711, border * 0.711, w - 1.422 * border, h - ribbon - 0.47 * border)
  g.strokeStyle = '#fff4c4'
  g.lineWidth = 0.671 * line
  g.strokeRect(border * 1.29, border * 1.29, w - 2.58 * border, h - ribbon - 1.58 * border)
  g.strokeStyle = c
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      g.save()
      g.translate(
        sx < 0 ? w - 0.71 * border : 0.71 * border,
        sy < 0 ? h - ribbon + 0.241 * border : 0.71 * border,
      )
      g.scale(sx, sy)
      g.lineWidth = line * 1.716
      g.beginPath()
      g.moveTo(0, 0.098 * size)
      g.lineTo(0, 0)
      g.lineTo(0.098 * size, 0)
      g.stroke()
      g.restore()
    }
  const middle = h - ribbon * 0.471
  const day = id === -2 ? 'Книга снов' : sides[id + 1]
  const place = id === -2 ? 'Библиотека' : locations[id + 1]
  g.textBaseline = 'middle'
  g.textAlign = 'left'
  g.fillStyle = c
  const major = size * (narrow ? 0.061 : 0.064)
  g.font = '800 ' + major + 'px Alegreya'
  g.fillText(place, 1.411 * border, middle)
  const end = 1.411 * border + g.measureText(place).width
  g.fillStyle = '#755541'
  const small = size * (narrow ? 0.027 : 0.025)
  g.font = '815 ' + small + 'px "Nunito Variable", sans-serif'
  const label = day.toLocaleUpperCase('ru')
  g.fillText(label, end + 0.054 * size, middle + 0.004 * size)
  g.beginPath()
  g.arc(end + 0.027 * size, middle + 0.003 * size, 0.0047 * size, 0, TAU)
  g.fill()
  if (!narrow && w / h > 1.336) {
    g.textAlign = 'center'
    g.fillStyle = '#904b32'
    g.font = '800 ' + 0.045 * size + 'px Alegreya'
    g.fillText('Orlandina', w * 0.527, middle)
    for (const s of [-1, 1]) ornament(g, w * 0.527 + s * 0.169 * size, middle + 0.007 * size, 0.043 * size, c)
  }
  stamp(g, w - 3.508 * border, h - 0.821 * ribbon, 0.073 * size, c)
  g.restore()
}
