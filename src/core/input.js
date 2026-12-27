import { clamp } from '../cat/kinematics.js'

const bindings = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'jump',
  KeyE: 'use',
  KeyF: 'paw',
  KeyJ: 'paw',
  KeyQ: 'spin',
  KeyK: 'spin',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyV: 'walk',
  Escape: 'pause',
  Tab: 'book',
  Enter: 'confirm',
  NumpadEnter: 'confirm',
  Backspace: 'back',
  KeyP: 'photo',
  KeyR: 'reset',
  KeyZ: 'lookL',
  KeyX: 'lookR',
  KeyC: 'center',
  PageUp: 'prev',
  PageDown: 'next',
  KeyM: 'mute',
}
const controller = [
  'jump',
  'dash',
  'paw',
  'spin',
  'prev',
  'next',
  'walk',
  'use',
  'book',
  'pause',
  'center',
  'center',
  'up',
  'down',
  'left',
  'right',
]
export const labels = {
  keys: {
    sense: 'R',
    jump: 'Пробел',
    paw: 'F',
    spin: 'Q',
    use: 'E',
    dash: 'Shift',
    walk: 'V',
    book: 'Tab',
    pause: 'Esc',
    move: 'WASD',
    center: 'C',
    confirm: 'Enter',
    attack: 'F',
    grab: 'E',
    back: 'Esc',
  },
  pad: {
    sense: 'RB',
    jump: 'A',
    paw: 'X',
    spin: 'Y',
    use: 'RT',
    dash: 'B',
    walk: 'LT',
    book: 'View',
    pause: 'Menu',
    move: 'LS',
    center: 'RS',
    confirm: 'A',
    attack: 'X',
    grab: 'RT',
    back: 'B',
  },
  touch: {
    sense: 'Лапка',
    jump: 'Прыжок',
    paw: 'Лапа',
    spin: 'Вихрь',
    use: 'Действие',
    dash: 'Рывок',
    walk: 'Шаг',
    book: 'Альбом',
    pause: 'Ⅱ',
    move: 'Стик',
    center: 'Два касания',
    confirm: 'Ок',
    attack: 'Лапа',
    grab: 'Действие',
    back: 'Назад',
  },
}

export function radial(x, z, dead = 0.18) {
  const n = Math.hypot(x, z)
  if (n <= dead) return { x: 0, z: 0 }
  const amount = clamp((n - dead) / (1 - dead), 0, 1) / n
  return { x: x * amount, z: z * amount }
}
export function cameraRelative(x, z, yaw) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  return { x: x * c + z * s, z: z * c - x * s }
}
const holdTime = 0.33,
  repeatTime = 0.129
export class Controls {
  constructor(canvas, unlock) {
    this.canvas = canvas
    this.unlock = unlock
    this.device = 'keys'
    this.mode = 'menu'
    this._events = new Set()
    this.down = new Set()
    this.pad = new Set()
    this.padMove = { x: 0, z: 0 }
    this.camera = { x: 0, y: 0 }
    this.stick = { x: 0, z: 0 }
    this.pointer = null
    this.lastDir = ''
    this.repeat = 0
    this.moving = false
    this.rotate = 0
    this.tilt = 0
    this.zoom = 0
    this.bind()
  }
  get key() {
    return labels[this.device]
  }
  clear() {
    this._events.clear()
    this.down.clear()
    this.resetTouch?.()
    this.lastTap = null
    this.pointer = null
    this.stick.x = this.stick.z = 0
    this.rotate = this.tilt = this.zoom = 0
    this.lastDir = ''
  }
  push(key, device) {
    this._events.add(key)
    this.device = device
  }
  bind() {
    const screen = this.canvas
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.metaKey || e.altKey || e.ctrlKey) return
        const key = bindings[e.code]
        if (!key) return
        if (this.mode === 'menu' && e.code === 'Tab') return
        e.preventDefault()
        if (!e.repeat && !this.down.has(key)) {
          this.unlock()
          this.push(key, 'keys')
          this.down.add(key)
        }
      },
      { capture: true },
    )
    window.addEventListener('keyup', (e) => {
      const key = bindings[e.code]
      if (key === 'jump' && this.down.has(key)) this._events.add('shortJump')
      if (key) this.down.delete(key)
    })
    window.addEventListener('blur', () => this.clear())
    window.addEventListener(
      'pointerdown',
      (e) => {
        this.unlock()
        this.device = e.pointerType === 'touch' ? 'touch' : 'keys'
      },
      { capture: true },
    )
    screen.addEventListener('contextmenu', (e) => e.preventDefault())
    screen.addEventListener('pointerdown', (e) => {
      if (this.mode !== 'play' && this.mode !== 'cinema') return
      screen.setPointerCapture(e.pointerId)
      this.pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
    })
    screen.addEventListener('pointerup', (e) => {
      if (this.pointer?.id !== e.pointerId) return
      const touch = e.pointerType === 'touch'
      if (this.pointer.moved) this.lastTap = null
      else if (this.mode === 'cinema' || (this.mode === 'play' && !touch))
        this.push(e.button === 2 ? 'spin' : 'paw', touch ? 'touch' : 'keys')
      else if (touch && this.mode === 'play') {
        const prev = this.lastTap
        if (prev && e.timeStamp - prev.t < 352 && Math.hypot(prev.x - e.clientX, prev.y - e.clientY) < 39) {
          this.push('center', 'touch')
          this.lastTap = null
        } else this.lastTap = { x: e.clientX, y: e.clientY, t: e.timeStamp }
      }
      this.pointer = null
    })
    screen.addEventListener('pointermove', (e) => {
      const p = this.pointer
      if (!p || p.id !== e.pointerId) return
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y
      if (!p.moved && Math.hypot(dx, dy) < 4) return
      p.moved = true
      p.x = e.clientX
      p.y = e.clientY
      this.rotate += dx * 0.005
      this.tilt += dy * 0.0037
    })
    screen.addEventListener('pointercancel', () => (this.pointer = null))
    screen.addEventListener(
      'wheel',
      (e) => {
        if (this.mode !== 'play' && this.mode !== 'cinema') return
        this.zoom += clamp(e.deltaY * 0.0017, -0.35, 0.35)
        e.preventDefault()
      },
      { passive: false },
    )
  }
  linkTouch(root) {
    const presses = new Map()
    const walking = root.querySelector('[data-press="walk"]')
    const toggle = (active) => {
      this.touchWalking = active
      walking.classList.toggle('held', active)
      walking.setAttribute('aria-pressed', String(active))
    }
    walking.onpointerdown = () => toggle(!this.touchWalking)
    for (const node of root.querySelectorAll('[data-press]:not([data-press="walk"])')) {
      const id = node.dataset.press
      node.onpointerdown = (e) => {
        if (presses.has(node)) return
        presses.set(node, e.pointerId)
        node.setPointerCapture(e.pointerId)
        this.push(id, 'touch')
        node.classList.add('held')
        this.down.add(id)
      }
      node.onlostpointercapture = (e) => {
        if (presses.get(node) !== e.pointerId) return
        presses.delete(node)
        if (id === 'jump') this._events.add('shortJump')
        node.classList.remove('held')
        this.down.delete(id)
      }
    }
    const pad = root.querySelector('.stick')
    const thumb = pad.firstElementChild
    let origin = null
    const handle = (e) => {
      if (!origin || origin.id !== e.pointerId) return
      const x = (e.clientX - origin.x) / origin.radius,
        z = (e.clientY - origin.y) / origin.radius
      this.stick = radial(x, z, 0.081)
      thumb.style.transform =
        'translate(' + this.stick.x * origin.radius + 'px,' + this.stick.z * origin.radius + 'px)'
    }
    pad.onpointerdown = (e) => {
      if (origin) return
      pad.setPointerCapture(e.pointerId)
      const r = pad.getBoundingClientRect()
      origin = {
        id: e.pointerId,
        x: r.left + r.width * 0.5,
        y: r.top + r.height * 0.5,
        radius: r.width * 0.35,
      }
      handle(e)
    }
    pad.onpointermove = handle
    const release = () => {
      origin = null
      this.stick.x = this.stick.z = 0
      thumb.style.transform = ''
    }
    pad.onlostpointercapture = (e) => {
      if (origin?.id === e.pointerId) release()
    }
    this.resetTouch = () => {
      for (const node of presses.keys()) node.classList.remove('held')
      presses.clear()
      toggle(false)
      release()
    }
    this.resetTouch()
  }
  pollPad() {
    let pad
    try {
      pad = Array.from(navigator.getGamepads?.() ?? []).find((o) => o?.connected)
    } catch {}
    const next = new Set()
    if (pad) {
      this.padMove = radial(pad.axes[0] ?? 0, pad.axes[1] ?? 0)
      const cam = radial(pad.axes[2] ?? 0, pad.axes[3] ?? 0, 0.22)
      this.camera.x = cam.x
      this.camera.y = cam.z
      if (this.padMove.x || this.padMove.z || cam.x || cam.z) this.device = 'pad'
      for (const [index, key] of controller.entries()) {
        const b = pad.buttons[index]
        if (b?.pressed || b?.value > 0.39) {
          next.add(key)
          if (!this.pad.has(key)) {
            this.push(key, 'pad')
            this.unlock()
          }
        }
      }
    } else {
      this.padMove.x = this.padMove.z = this.camera.x = this.camera.y = 0
      if (this.device === 'pad') this.device = 'keys'
    }
    if (this.pad.has('jump') && !next.has('jump')) this._events.add('shortJump')
    this.pad = next
  }
  held(key) {
    return this.down.has(key) || this.pad.has(key)
  }
  axes() {
    const x = (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0)
    const z = (this.held('down') ? 1 : 0) - (this.held('up') ? 1 : 0)
    if (x || z) return radial(x, z, 0)
    if (this.stick.x || this.stick.z) return this.stick
    return this.padMove
  }
  consume() {
    const obj = {}
    for (const id of this._events) obj[id] = true
    this._events.clear()
    return obj
  }
  player(yaw) {
    const { x, z } = this.axes()
    const v = this.consume()
    if (v.confirm) v.use = true
    return {
      ...v,
      ...cameraRelative(x, z, yaw),
      walk: this.held('walk') || (this.device === 'touch' && !!this.touchWalking),
    }
  }
  orbit(dt) {
    const yaw =
      this.rotate + (this.camera.x + Number(this.held('lookR')) - Number(this.held('lookL'))) * dt * 2.35
    const pitch = this.tilt + this.camera.y * dt * 1.07
    const zoom = this.zoom
    this.rotate = this.tilt = this.zoom = 0
    return { yaw, pitch, zoom }
  }
  menu(dt) {
    const { x, z } = this.axes()
    const dir =
      Math.max(Math.abs(x), Math.abs(z)) < 0.428
        ? ''
        : Math.abs(x) > Math.abs(z)
          ? x < 0
            ? 'left'
            : 'right'
          : z < 0
            ? 'up'
            : 'down'
    const v = this.consume()
    if (dir !== this.lastDir) {
      this.lastDir = dir
      this.repeat = holdTime
      if (dir) v[dir] = true
    } else if (dir) {
      this.repeat -= dt
      if (this.repeat <= 0) {
        v[dir] = true
        this.repeat = repeatTime
      }
    }
    if (v.jump || v.use) v.confirm = true
    if (v.dash || v.pause) v.back = true
    return v
  }
}
