import { randomSeed } from '../core/catalog.js'
import { localDay, pageIndex, passages, shelve } from '../core/dreams.js'
import { createPlayer, movePlayer, spawn } from './avatar.js'
import { platform } from './routes.js'

const { min, max, sin, cos } = Math
export const chapterNames = ['Ветряные полки', 'Чернильные острова', 'Лунные качели', 'Летучие страницы']
export const pageHint =
  'В воздухе нажми {use}, чтобы под лапами появилась страница. Прыгни с неё до того, как она исчезнет.'
export const dreamId = -2
const levels = [
  [0, 0.44, 0.93, 1.31, 1.623, 1.91, 1.33, 0.84, 0.51, 0],
  [0, 0.75, 0.63, 0.19, -0.36, -0.97, -0.58, -0.24, 0.31, 0],
  [0, -0.27, 0.33, 0.8, 1.32, 0.75, 0.26, 0.54, 0.41, 0],
  [0, 0.45, 0.17, 0.72, 0.17, 0.56, 0.81, 1.33, 0.69, 0],
]

// Four authored spreads in a different order each day. The four bookmarks
// and intermediate landings have a guaranteed path even without a paper step.
export function libraryLayout(day) {
  const rng = randomSeed(day * 619 + 1149)
  const order = [0, 1, 2, 3]
  for (let i = 3; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  const route = [],
    branches = [],
    chapters = []
  const word = passages[pageIndex(day)][0]
  const space = 5.953
  let dir = rng() < 0.5 ? 1 : -1
  for (const [ch, theme] of order.entries()) {
    if (ch && (ch === 2 || rng() < 0.61)) dir = -dir
    const base = ch * 9,
      y = levels[theme],
      scale = 0.86 + rng() * 0.19
    const first = rng() > 0.5 ? 1 : -1
    const x = [0, first * 1.93, -first * 1.03, 0, -dir * 2.412, -dir * 3.1, -dir * 2.109, 0, first * 1.63, 0]
    const row = { ch, theme, dir, title: chapterNames[theme], side: [], base }
    chapters.push(row)
    for (let k = 0; k <= (ch === 3 ? 9 : 8); k++) {
      const n = base + k,
        large = k === 0 || k === 9 || k === 3 || k === 7
      const w = k % 9 === 0 ? 6.48 : large ? 5.67 : 4.09 + rng() * 0.54
      const f = platform(n, 'folio', x[k] * scale, y[k], -n * space, w, large ? 5.05 : 4.05)
      Object.assign(f, { ch, theme, k, phase: rng() * 6.28, hub: k % 9 === 0, split: k === 3 ? dir : 0 })
      if (!large) {
        if (theme === 0) f.sail = k === 1 || k === 6 ? 1.14 : 0.57
        if (theme === 1 && [2, 4, 6].includes(k)) f.fade = 2.06
        if (theme === 2) f.float = 0.474
        if (theme === 3) f.surge = k % 2 === 0 ? -0.613 : 0.613
      }
      route.push(f)
    }
    for (let k = 0; k < 3; k++) {
      const n = base + 4 + k
      const f = platform(
        100 + ch * 3 + k,
        'leaf',
        dir * (k === 1 ? 6.59 : 4.554),
        y[4 + k] + (k === 1 ? 1.063 : 0.587),
        -n * space,
        3.319,
        3.561,
      )
      Object.assign(f, { ch, theme, phase: rng() * 6.28, k: k + 4, rare: true })
      if (k === 1) {
        f.letter = word[ch]
        f.sail = 0.444
        f.float = 0.225
      } else if (theme === 0) f.surge = 0.386
      else if (theme === 1) f.sail = 0.499
      else if (theme === 2) f.float = 0.312
      else f.fade = 1.647
      row.side.push(f)
      branches.push(f)
    }
  }
  const sheet = platform(200, 'sheet', 0, 0, 0, 2.52, 2.25)
  sheet.disabled = true
  sheet.life = 0
  const last = route.at(-1)
  last.finish = true
  const books = [...route, ...branches]
  return {
    id: dreamId,
    route,
    books,
    chapters,
    sheet,
    last,
    word,
    surfaces: [...books, sheet],
    catScale: 0.602,
    bounds: { minX: -10, maxX: 10, minZ: last.z - 2.41, maxZ: 2.41 },
  }
}

function flutter(s, dt) {
  const { books, sheet } = s.level
  if (!sheet.disabled) {
    sheet.life = max(0, sheet.life - dt)
    sheet.disabled = !sheet.life
  }
  for (const f of books) {
    const t = s.time * 1.568 + f.phase
    const x = f.x,
      y = f.y,
      z = f.z
    if (f.sail) f.x = f.origin.x + f.sail * sin(t)
    if (f.float) f.y = f.origin.y + f.float * cos(t * 1.382)
    if (f.surge) f.z = f.origin.z + f.surge * sin(t * 1.11)
    if (f.fade) {
      f.timer = max(0, (f.timer || 0) - dt)
      f.disabled = f.timer > 0 && f.timer < 1.46
      f.y = f.origin.y - (f.disabled ? min(1, (1.46 - f.timer) * 4.5, f.timer * 3.5) * 4.32 : 0)
    }
    f.dx = f.x - x
    f.dy = f.y - y
    f.dz = f.z - z
  }
}

export function canWrite(p) {
  return !p.floor && !p.hang && !p.stagger
}

export class Library {
  constructor(profile, emit = () => {}, day = localDay()) {
    this.id = dreamId
    this.dream = true
    this.day = day
    this.emit = emit
    this.items = []
    this.profile = profile
    this.level = libraryLayout(day)
    this.safe = this.level.route[0]
    this.p = createPlayer(this.safe)
    this.p.z += 1.07
    this.running = this.done = this.spent = false
    this.time = this.ticks = this.mask = this.falls = this.chapter = 0
    this.inputEvent = (what, value) => {
      if (what === 'touchdown') this.landing(value)
      this.emit(what, value)
    }
    flutter(this, 0)
  }
  landing(f) {
    if (f === this.level.sheet) return
    this.spent = false
    this.level.sheet.disabled = true
    this.level.sheet.life = 0
    if (f.fade && !f.timer) f.timer = f.fade + 1.46
    if (f.letter && !(this.mask & (1 << f.ch))) {
      this.mask |= 1 << f.ch
      this.emit('letter', f)
    }
    if (f.hub && f.ch > this.chapter) {
      this.chapter = f.ch
      this.emit('nextChapter', this)
    }
    if ((f.split || f.hub) && f.index > this.safe.index && !f.finish) this.safe = f
  }
  respawn(pay = false) {
    if (this.done) return
    if (pay) this.falls++
    spawn(this.p, this.safe)
    this.spent = false
    this.level.sheet.disabled = true
    this.level.sheet.life = 0
    for (const f of this.level.books) if (f.fade) f.timer = 0
    this.emit('wakePage', this)
  }
  unfold() {
    const {
      p,
      level: { sheet },
    } = this
    if (this.spent || !canWrite(p)) return
    this.spent = true
    sheet.disabled = false
    sheet.life = 1.88
    sheet.x = p.x + p.vx * 0.12
    sheet.z = p.z + p.vz * 0.12
    sheet.y = p.y - 0.008
    Object.assign(sheet.origin, { x: sheet.x, y: sheet.y, z: sheet.z })
    p.vy = min(0, p.vy)
    p.burst = 0
    p.queue = 0
    p.vx *= 0.36
    p.vz *= 0.36
    this.emit('unfold', sheet)
  }
  step(dt, i = {}) {
    if (this.done) return
    if (!this.running) {
      this.running = !!(i.jump || i.paw || i.spin || i.dash || Math.hypot(i.x || 0, i.z || 0) > 0.08)
      if (!this.running) return
    }
    this.ticks++
    this.time += dt
    flutter(this, dt)
    if (i.use) this.unfold()
    movePlayer(this.p, this.level, i, dt, this.inputEvent)
    if (this.p.y < this.safe.y - 5.3) return this.respawn(true)
    if (this.p.floor === this.level.last) {
      this.done = true
      this.better = shelve(this.profile, this)
      this.emit('dreamDone', this)
    }
  }
}
