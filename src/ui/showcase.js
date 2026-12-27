import { Turntable } from '../world/turntable.js'
import { duration } from '../art/toyMotion.js'
import { SEASONS } from '../core/catalog.js'
import { clamp } from '../cat/kinematics.js'
import { icon } from './icons.js'
import './showcase.css'

const { min, max, log, hypot } = Math
const play = ['Пустить трамвай', 'Открыть тайник', 'Зажечь фонари', 'Отправить поезд']
const reverse = ['Вернуть трамвай', 'Закрыть тайник', 'Встретить утро', 'Вернуть поезд']
const button = (id, content, label, c = '') =>
  '<button class="ivory ' +
  c +
  '" data-action="' +
  id +
  '" aria-label="' +
  label +
  '" title="' +
  label +
  '">' +
  content +
  '</button>'
const move = (n, txt, label = txt) => button('glass-' + n, txt, label)
const span = (id, fallback, style = '') =>
  '<button class="option ' + style + '" data-action="glass-' + id + '">' + fallback + '</button>'
export function galleryPanel(profile, id) {
  const s = SEASONS[id],
    n = profile.placed[id]
  const action = n === s.count ? 'На полке' : n > 0 ? 'Моя сборка' : 'На полке'
  const current = icon('brick') + '<span>' + action + '</span><b>' + n + ' / ' + s.count + '</b>'
  return (
    '<section class="glassbox">' +
    '<div class="turn" aria-label="Перетаскивай, чтобы повернуть набор"></div>' +
    '<header><div><small class="kicker">' +
    s.season +
    ' · ' +
    s.place +
    '</small><h2>' +
    s.model +
    '</h2>' +
    (n > 0 && n < s.count
      ? button('glass-owned', current, 'Посмотреть свои детали', 'personal')
      : '<div class="personal">' + current + '</div>') +
    '</div><nav>' +
    move('near', '+', 'Приблизить') +
    move('far', '−', 'Отдалить') +
    move('reset', icon('center'), 'Начальный ракурс') +
    button('back', icon('close'), 'Назад', 'close-btn') +
    '</nav></header>' +
    button('model-' + ((id + 3) % 4), icon('arrow'), 'Предыдущий набор', 'previous-set') +
    button('model-' + ((id + 1) % 4), icon('arrow'), 'Следующий набор', 'next-set') +
    '<footer><div class="toybar">' +
    '<div class="amount"><input type="range" min="1" max="' +
    s.count +
    '" value="' +
    s.count +
    '" step="1" aria-label="Установлено деталей"><output></output></div>' +
    '<div class="toy-actions">' +
    span('build', 'Собрать заново') +
    span('play', play[id], 'primary') +
    '</div>' +
    '</div><div class="toy-hints"></div></footer></section>'
  )
}

export class Showcase {
  constructor(game, id) {
    this.game = game
    this.id = id
    this.max = SEASONS[id].count
    this.owned = game.profile.placed[id]
    this.stage = new Turntable(game.gl, id, game.quality)
    if (id === 2 || id === 3) game.audio.clip(id === 2 ? 'splosh' : 'whistle')
    this.t = 0
    this.state = { built: this.max, ratio: 0, age: 0, target: 0, building: false, moving: false }
    this.emit = (k, v) => game.audio.event(k, v)
    this.pad = game.menu.element.querySelector('.glassbox')
    this.status = this.pad.querySelector('output')
    this.hint = this.pad.querySelector('.toy-hints')
    this.build = this.pad.querySelector('[data-action="glass-build"]')
    this.play = this.pad.querySelector('[data-action="glass-play"]')
    this.personal = this.pad.querySelector('button.personal')
    this.range = this.pad.querySelector('input')
    this.range.oninput = () => this.goTo(Number(this.range.value))
    this.range.onfocus = () => game.menu.select(game.menu.buttons.indexOf(this.build), false)
    this.link(this.pad.querySelector('.turn'))
    this.update()
  }
  goTo(n) {
    const s = this.state
    if (s.built !== n) this.emit('stack', 4)
    Object.assign(s, { built: n, building: false, ratio: 0, target: 0, age: 0, moving: false })
    this.update()
  }
  link(el) {
    const pointers = new Map(),
      table = this.stage
    const span = () => {
      const [p, q] = pointers.values()
      return q ? max(0.01, hypot(p.x - q.x, p.y - q.y)) : 0
    }
    el.oncontextmenu = (e) => e.preventDefault()
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey })
    }
    el.onpointermove = (e) => {
      const p = pointers.get(e.pointerId)
      if (!p) return
      const step = 1 / min(innerWidth, innerHeight)
      const dx = (e.clientX - p.x) * step,
        dy = (e.clientY - p.y) * step
      const old = span()
      p.x = e.clientX
      p.y = e.clientY
      if (old) table.orbit(0, 0, log(old / span()))
      if (p.pan || old) {
        const speed = (old ? 2.49 : 4.96) * table.zoom
        table.pan = clamp(table.pan - dx * speed, -1.917, 1.917)
        table.height = clamp(table.height + dy * speed, -1.29, 1.94)
      } else table.orbit(5.413 * dx, 2.911 * dy, 0)
    }
    el.onlostpointercapture = (e) => pointers.delete(e.pointerId)
    el.onwheel = (e) => {
      e.preventDefault()
      table.orbit(0, 0, clamp(e.deltaY * 0.0017, -0.351, 0.351))
    }
  }
  action(which) {
    const s = this.state
    if (which === 'reset') this.stage.reset()
    if (which === 'near' || which === 'far') this.stage.orbit(0, 0, which === 'near' ? -0.217 : 0.217)
    if (which === 'owned') this.goTo(s.built === this.owned ? this.max : this.owned)
    if (which === 'build') {
      if (s.built >= this.max) this.goTo(1)
      s.building = !s.building
    }
    if (which === 'play') {
      if (s.built < this.max) this.goTo(this.max)
      s.target = 1 - s.target
      s.moving = true
      if (this.id === 3) this.emit('whistle', { short: true, dir: s.target ? 1 : -1 })
      else if (this.id === 1) this.emit('latchToy')
      else if (this.id === 0) this.emit('clink')
      else this.emit('plop')
    }
    this.update()
  }
  tick(dt, key, orbit) {
    const { state: s, id } = this
    if (key.center) this.stage.reset()
    if (key.paw) this.action('play')
    if (key.spin) this.action('build')
    if (key.prev || key.next) {
      this.game.action('model-' + ((id + (key.next ? 1 : 3)) % 4))
      return true
    }
    this.t += dt
    this.stage.orbit(orbit.yaw, orbit.pitch, orbit.zoom)
    if (s.building) {
      const old = s.built
      s.built = min(this.max, s.built + (dt * this.max) / 7.67)
      if (Math.floor(s.built) > Math.floor(old)) this.emit('stack', 3)
      if (s.built === this.max) {
        s.building = false
        this.emit('clink')
      }
    }
    if (s.moving) {
      const old = s.ratio
      s.ratio = clamp(old + ((s.target ? 1 : -1) * dt) / duration[id], 0, 1)
      if (id === 1 && Math.floor(old * 2) !== Math.floor(s.ratio * 2) && s.ratio !== 1) this.emit('latchToy')
      if ((id === 0 || id === 3) && Math.floor(old * 12) !== Math.floor(s.ratio * 12)) {
        if (id === 3) this.emit('chuff', { speed: 0.27, side: s.target ? -1 : 1 })
        else this.emit('stack', 3)
      }
      if (s.ratio === s.target) {
        s.moving = false
        if (id === 1) this.emit('clink')
        if (id === 0 || id === 3) this.emit('brakes')
      }
    }
    if (s.ratio > 0) s.age += dt
    this.update()
    return false
  }
  update() {
    const s = this.state
    const shown = Math.floor(s.built)
    if (this.last !== shown) {
      this.last = shown
      this.range.value = shown
      this.range.style.setProperty('--filled', (shown / this.max) * 100 + '%')
      this.status.textContent =
        (shown === this.owned ? 'На полке' : shown === this.max ? 'Образец' : 'Шаг') +
        ' ' +
        shown +
        ' / ' +
        this.max
    }
    const label = (el, txt) => {
      if (el.textContent !== txt) el.textContent = txt
    }
    label(this.build, s.building ? 'Остановить' : s.built >= this.max ? 'Собрать заново' : 'Достроить')
    label(this.play, (s.target ? reverse : play)[this.id])
    if (this.personal) {
      const mine = s.built === this.owned
      label(this.personal.querySelector('span'), mine ? 'Все детали' : 'Моя сборка')
      this.personal.classList.toggle('mine', mine)
    }
    const device = this.game.input.device
    label(
      this.hint,
      device === 'pad'
        ? 'RS — обзор · LB / RB — наборы · X — действие'
        : device === 'touch'
          ? 'Вращай одним пальцем, приближай и двигай двумя'
          : 'Мышь — обзор · Колесо — масштаб · Правая кнопка — сдвиг · C — сброс',
    )
  }
  render(gl) {
    const { stage, game } = this
    stage.paint(this.state, this.t, game.settings.motion)
    stage.render(gl, game.aspect)
  }
  dispose() {
    this.stage.dispose()
  }
}
