import { archive, readArchive, limit } from '../core/backup.js'

function dated(now) {
  const pad = (n) => String(n).padStart(2, '0')
  return (
    now.getFullYear() +
    '-' +
    pad(now.getMonth() + 1) +
    '-' +
    pad(now.getDate()) +
    '-' +
    pad(now.getHours()) +
    pad(now.getMinutes()) +
    pad(now.getSeconds())
  )
}
export function download(blob, name) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.hidden = true
  document.body.append(link)
  try {
    link.click()
  } finally {
    link.remove()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }
}
export function fileLabel(ext, what = '', now = new Date()) {
  return 'Orlandina-' + (what ? what + '-' : '') + dated(now) + '.' + ext
}
const invalid = 'Проверь файл. Подойдёт сохранение .json, скачанное из игры.'

export class Transfer {
  constructor(game) {
    this.game = game
    this.file = null
    this.pending = null
  }
  status(message, problem = false) {
    const target = this.game.menu.element.querySelector('[data-status]')
    if (!target) return
    target.textContent = message
    target.classList.toggle('problem', problem)
  }
  bind() {
    const el = this.game.menu.element
    const zone = el.querySelector('.saves')
    const file = (this.file = zone.querySelector('input[type=file]'))
    this.pending = null
    file.addEventListener('change', () => {
      const f = file.files?.[0]
      file.value = ''
      if (f) this.read(f, file)
    })
    zone.addEventListener('dragover', (e) => {
      e.preventDefault()
      zone.classList.add('receiving')
      e.dataTransfer.dropEffect = 'copy'
    })
    zone.addEventListener('dragleave', (e) => {
      if (!zone.contains(e.relatedTarget)) zone.classList.remove('receiving')
    })
    zone.addEventListener('drop', (e) => {
      e.preventDefault()
      zone.classList.remove('receiving')
      if (e.dataTransfer.files.length === 1) this.read(e.dataTransfer.files[0], file)
      else this.status('Выбери одно сохранение.', true)
    })
  }
  write() {
    try {
      const bytes = archive(this.game.profile.data)
      download(new Blob([bytes], { type: 'application/json' }), fileLabel('json'))
      this.status('Ищи файл Orlandina в загрузках браузера.')
    } catch {
      this.status('Браузер заблокировал загрузку. Разреши скачивание файлов и попробуй снова.', true)
    }
  }
  choose() {
    if (!this.file?.isConnected) return
    try {
      if (this.file.showPicker) this.file.showPicker()
      else this.file.click()
    } catch {
      this.status('Нажми «Выбрать файл» мышью или перетащи сохранение в это окно.', true)
    }
  }
  async read(f, input) {
    if (!f.size || f.size > limit) return this.status(invalid, true)
    let candidate
    try {
      candidate = readArchive(await f.text())
    } catch {}
    if (!input.isConnected || this.file !== input || this.game.menu.page !== 'saves') return
    if (!candidate) return this.status(invalid, true)
    this.preview(candidate, false)
  }
  preview(entry, undo) {
    if (!entry || this.game.menu.page !== 'saves') return
    this.pending = { entry, undo }
    this.game.open('restore', 'decline')
  }
  async apply() {
    const { game, pending } = this
    if (game.menu.page !== 'restore' || !pending) return
    this.pending = null
    if (!game.albums.exchange(pending.entry)) return
    game.pending.length = 0
    await game.travel(-1)
    if (game.profile.unsaved)
      game.hud.say('Сохранение загружено до закрытия вкладки. Скачай копию перед выходом.', 6.54)
    else game.hud.say('Коллекция восстановлена. В настройках можно вернуть предыдущую.', 4.77)
  }
}
