import { subjects } from '../smash/chase.js'
import { icon } from './icons.js'
import './cinema.css'

const speed = { auto: 'Авто', slow: '× 0,16', normal: '× 1' }
const button = (key, name, img, label = '') =>
  '<button data-cue="' +
  key +
  '" title="' +
  name +
  '" aria-label="' +
  name +
  '">' +
  (img ? icon(img) : '') +
  label +
  '</button>'
export class Cinema {
  constructor(game) {
    this.game = game
    const node = (this.node = document.createElement('section'))
    node.hidden = true
    node.className = 'cinema'
    node.innerHTML =
      '<header>' +
      button('pause', 'Пауза', 'pause') +
      '</header>' +
      '<nav class="follow">' +
      button('previous', 'Предыдущий ракурс', 'arrow') +
      button('camera', 'Сменить ракурс', 'lens', '<span>Общий план</span>') +
      button('next', 'Следующий ракурс', 'arrow') +
      '</nav>' +
      '<div class="cue">' +
      button('paw', 'Подвинуть лапой', 'paw', '<span></span><i></i>') +
      '</div>' +
      '<div class="playback">' +
      button('hold', 'Остановить или запустить повтор', 'pause') +
      '<input type="range" min="0" max="1" step=".001" value="0" aria-label="Момент повтора">' +
      button('speed', 'Изменить скорость', '', '<span></span>') +
      button('end', 'Закрыть повтор', 'close') +
      '</div>' +
      '<section class="film-error" role="status">Не удалось загрузить физику. Коллекция в порядке.' +
      button('cancel', 'Вернуться', 'home', 'Вернуться') +
      '</section>'
    game.el.append(node)
    const find = (s) => node.querySelector(s)
    this.cue = find('.cue')
    this.follow = find('.follow')
    this.subject = this.follow.querySelector('span')
    this.bar = find('.playback')
    this.error = find('.film-error')
    this.timeline = find('input')
    this.timeline.oninput = () => {
      const movie = game.show
      if (movie?.review) movie.scrub(Number(this.timeline.value) * movie.record.last)
    }
    node.onclick = (e) => {
      const cue = e.target.closest('button')?.dataset.cue
      if (!cue || game.busy || game.menu.open || game.phase !== 'smash') return
      const show = game.show
      if (['previous', 'camera', 'next'].includes(cue)) show.focus(cue === 'previous' ? -1 : 1)
      if (cue === 'cancel') game.leaveShow()
      if (cue === 'hold') show.togglePlayback()
      if (cue === 'pause') game.pause()
      if (cue === 'speed') show.changeSpeed()
      if (cue === 'paw') game.input.push('paw', game.input.device)
      if (cue === 'end') show.finish()
    }
    this.hold = find('[data-cue="hold"]')
    this.end = find('[data-cue="end"]')
    this.speed = find('[data-cue="speed"] span')
    this.label = find('.cue span')
    this.marks = find('.cue i')
  }
  update(show) {
    this.node.hidden = !show
    if (!show) return
    const { state, index, free, review, frozen, record, fall } = show
    const { device, key } = this.game.input
    this.cue.hidden = !free || !['idle', 'tap'].includes(state) || (index === 3 && state === 'tap')
    this.follow.hidden = state !== 'fall' || !review || !record.complete
    if (!this.follow.hidden) {
      const label = subjects[show.chase?.name] ?? 'Общий план'
      if (this.subject.textContent !== label) this.subject.textContent = label
      this.follow.classList.toggle('focused', !!show.chase)
    }
    this.bar.hidden = state !== 'fall' || (!review && !free)
    this.error.hidden = state !== 'error'
    if (!this.cue.hidden) {
      const buffered = state === 'idle' && index === 3 && show.queue && !record.ready
      const strike = state === 'idle' ? index : index + 1
      const caption = buffered ? 'Секунду…' : strike === 3 ? 'Смахнуть' : 'Чуть подвинуть'
      if (this.caption !== caption || this.device !== device) {
        this.label.innerHTML = (device === 'touch' ? '' : '<kbd>' + key.paw + '</kbd> ') + caption
        this.caption = caption
        this.device = device
      }
      if (this.strike !== strike) {
        this.marks.innerHTML = [0, 1, 2, 3]
          .map((k) => '<b' + (k < strike ? ' class="on"' : '') + '></b>')
          .join('')
        this.strike = strike
      }
      this.cue.classList.toggle('wait', state === 'tap' || buffered)
    }
    if (!this.bar.hidden) {
      this.timeline.hidden = this.end.hidden = this.hold.hidden = !review
      this.bar.classList.toggle('review', review)
      if (review) {
        this.timeline.value = fall / record.last
        if (this.frozen !== frozen) {
          this.frozen = frozen
          this.hold.innerHTML = icon(frozen ? 'go' : 'pause')
        }
      }
      this.speed.textContent = speed[show.speed]
    }
  }
}
