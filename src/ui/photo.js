import { Photograph } from '../art/photograph.js'
import { postcard } from '../art/postcard.js'
import { clamp } from '../cat/kinematics.js'
import { SEASONS } from '../core/catalog.js'
import { icon } from './icons.js'
import { download, fileLabel } from './transfer.js'
import './photo.css'

const { min, max, hypot, log } = Math
const tool = (id, content, label, extra = '') =>
  '<button class="camera-tool ' +
  extra +
  '" data-action="snap-' +
  id +
  '" title="' +
  label +
  '" aria-label="' +
  label +
  '">' +
  content +
  '</button>'

export function photoPanel() {
  return (
    '<section class="viewfinder">' +
    '<div class="tripod" aria-label="Перетаскивай, чтобы повернуть камеру"></div>' +
    '<canvas class="stationery" hidden></canvas>' +
    '<header><b>' +
    icon('camera') +
    'Фоторежим</b><div class="camera-group">' +
    tool('near', '+', 'Приблизить') +
    tool('far', '−', 'Отдалить') +
    tool('reset', icon('center'), 'Игровой вид') +
    '<button class="camera-tool close-btn" data-action="back" title="Закрыть" aria-label="Назад">' +
    icon('close') +
    '</button>' +
    '</div></header>' +
    '<output aria-live="polite"></output>' +
    '<footer><div class="camera-strip">' +
    '<div class="camera-group">' +
    tool('previous', icon('arrow'), 'Предыдущий ракурс', 'previous') +
    tool('subject', 'Момент', 'Сменить ракурс', 'subject') +
    tool('next', icon('arrow'), 'Следующий ракурс') +
    '</div>' +
    tool('card', icon('stamp') + '<span>Открытка</span>', 'Рамка открытки', 'card') +
    tool('save', icon('camera') + '<span>Снять</span>', 'Скачать снимок в PNG', 'shutter') +
    '</div><div class="camera-help"></div></footer></section>'
  )
}

const labels = {
  keys: 'Мышь — поворот   ·   Колесо — зум   ·   WASD — сдвиг   ·   Q — открытка   ·   F — снимок   ·   Esc — назад',
  touch: 'Одним пальцем поворачивай, двумя приближай и сдвигай.',
  pad: 'RS — поворот   ·   LS — сдвиг   ·   LT / RT — зум   ·   LB / RB — ракурс   ·   Y — открытка   ·   X — снимок',
}

export class Darkroom {
  constructor(game) {
    this.game = game
    this.photo = new Photograph(game)
    const panel = (this.panel = game.menu.element.querySelector('.viewfinder'))
    this.over = panel.querySelector('canvas')
    this.hint = panel.querySelector('.camera-help')
    this.output = panel.querySelector('output')
    this.left = 0
    this.quiet = 0
    panel.addEventListener('pointermove', () => this.reveal())
    panel.addEventListener('pointerdown', () => this.reveal(), { capture: true })
    panel.addEventListener('focusin', () => this.reveal())
    panel.addEventListener('wheel', () => this.reveal(), { passive: true })
    this.connect(panel.querySelector('.tripod'))
    this.update()
    this.repaint()
  }
  connect(stage) {
    const pointers = new Map()
    const spread = () => {
      const [p, q] = pointers.values()
      return q ? max(0.01, hypot(p.x - q.x, p.y - q.y)) : 0
    }
    const photo = this.photo
    stage.oncontextmenu = (e) => e.preventDefault()
    stage.onpointerdown = (e) => {
      stage.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey })
    }
    stage.onpointermove = (e) => {
      const p = pointers.get(e.pointerId)
      if (!p) return
      const step = 1 / innerHeight
      const dx = (e.clientX - p.x) * step,
        dy = (e.clientY - p.y) * step
      const before = spread()
      p.x = e.clientX
      p.y = e.clientY
      if (before) photo.move(0, 0, log(before / spread()), dx * 0.5, dy * 0.5)
      else if (p.pan) photo.move(0, 0, 0, dx, dy)
      else photo.move(-dx * 3.294, dy * 2.821 * (this.game.settings.invert ? -1 : 1))
    }
    stage.onlostpointercapture = (e) => pointers.delete(e.pointerId)
    stage.onwheel = (e) => {
      e.preventDefault()
      photo.move(0, 0, clamp(e.deltaY * 0.00136, -0.381, 0.381))
    }
  }
  reveal() {
    this.quiet = 0
    if (this.hidden) {
      this.hidden = false
      this.panel.classList.remove('clear')
    }
  }
  message(text) {
    this.output.textContent = text
    this.left = 2.34
  }
  tick(dt) {
    const { input, menu, settings } = this.game
    const v = input.consume()
    if (
      Object.keys(v).length ||
      input.down.size ||
      input.pad.size ||
      input.padMove.x ||
      input.padMove.z ||
      input.camera.x ||
      input.camera.y
    )
      this.reveal()
    else this.quiet += dt
    if (!this.hidden && this.quiet > 3.183) {
      this.hidden = true
      this.panel.classList.add('clear')
    }
    if (v.pause || v.back || v.dash || v.photo) return menu.go('back')
    if (v.mute) this.game.audio.toggle()
    const held = (name) => Number(input.held(name))
    const speed = 0.728 * dt
    const pad = input.device === 'pad'
    const { yaw, pitch, zoom } = input.orbit(dt)
    const x = pad ? -input.padMove.x : held('left') - held('right')
    const y = pad ? -input.padMove.z : held('up') - held('down')
    const dolly = pad ? (held('walk') - held('use')) * dt * 1.287 : 0
    this.photo.move(yaw, pitch * (settings.invert ? -1 : 1), zoom + dolly, x * speed, y * speed)
    if (v.paw) this.action('save')
    if (v.prev || v.next) this.action(v.next ? 'next' : 'previous')
    if (v.spin) this.action('card')
    if (v.center || v.reset) this.action('reset')
    if (v.jump || v.confirm || (v.use && !pad))
      return menu.go(menu.buttons[menu.selected]?.dataset.action ?? 'snap-save')
    if (pad) menu.tick({ left: v.left, right: v.right, up: v.up, down: v.down })
    if (this.last !== input.device) this.update()
    if (this.left > 0) {
      this.left -= dt
      if (this.left <= 0) this.output.textContent = ''
    }
  }
  action(key) {
    this.reveal()
    const p = this.photo
    if (key === 'next' || key === 'subject' || key === 'previous')
      p.select(p.index + (key === 'previous' ? -1 : 1))
    if (key === 'reset') p.select(0)
    if (key === 'near' || key === 'far') p.move(0, 0, key === 'near' ? -0.184 : 0.184)
    if (key === 'card') {
      p.card = !p.card
      this.repaint()
    }
    if (key === 'save') this.save()
    this.update()
  }
  repaint() {
    const over = this.over
    over.hidden = !this.photo.card
    this.panel.classList.toggle('post', this.photo.card)
    if (over.hidden) return
    const density = min(2, window.devicePixelRatio || 1)
    over.width = Math.round(innerWidth * density)
    over.height = Math.round(innerHeight * density)
    postcard(over.getContext('2d'), this.game.stage.id)
  }
  update() {
    this.last = this.game.input.device
    this.hint.textContent = labels[this.last]
    this.panel.querySelector('.subject').textContent = this.photo.spots[this.photo.index]
    this.panel.querySelector('.card').setAttribute('aria-pressed', String(this.photo.card))
  }
  save() {
    if (this.busy) return
    const id = this.game.stage.id
    const name = fileLabel('png', id === -2 ? 'library' : id === -1 ? 'home' : SEASONS[id].key)
    const fail = () => {
      this.busy = false
      this.message('Браузер не смог сохранить снимок.')
    }
    try {
      this.busy = true
      const image = this.photo.capture()
      if (this.photo.card) postcard(image.getContext('2d'), id)
      image.toBlob((blob) => {
        if (!blob) return fail()
        try {
          download(blob, name)
        } catch {
          return fail()
        }
        this.busy = false
        this.message('В загрузках  ·  PNG  ·  ' + image.width + ' × ' + image.height)
      }, 'image/png')
    } catch {
      fail()
    }
  }
  render(gl) {
    const photo = this.photo
    if (photo.needsDraw) {
      photo.render(gl)
      photo.needsDraw = false
    }
  }
  resize() {
    if (this.photo.custom) this.photo.frame()
    else this.photo.select(this.photo.index)
    this.repaint()
  }
  dispose() {
    for (const [o, visible] of this.photo.silhouettes) o.visible = visible
    this.game.view.reverse?.(false)
    this.game.photo = null
  }
}
