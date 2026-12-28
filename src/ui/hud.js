import { phrase } from '../core/dreams.js'
import { pageHint } from '../play/library.js'
import { clockText, deltaText, hz } from '../core/records.js'
import { cueFor } from '../play/sobek.js'
import { ringTolerance, steeringLimit } from '../play/airmail.js'
import { AWARDS, CLOTHES, CHAIR_COUNT, SEASONS } from '../core/catalog.js'
import { IN_LOFT } from '../core/collection.js'
import { Guidance, hintText } from './guidance.js'
import { Tracker } from './tracker.js'
import { icon } from './icons.js'
const total = SEASONS.reduce((s, o) => s + o.count, 0)
const bind = (action, img, label) =>
  '<button data-quick="' +
  action +
  '" class="medal" aria-label="' +
  label +
  '" title="' +
  label +
  '">' +
  icon(img) +
  '</button>'
const tap = (id, label, pic) =>
  '<button data-press="' + id + '" aria-label="' + label + '">' + (pic ? icon(pic) : label) + '</button>'
const signal = (i, id) => '<div class="token" id="' + id + '">' + icon(i) + '<b></b></div>'
export class Hud {
  constructor(el, input, act) {
    this.input = input
    this.guide = new Guidance()
    this.root = document.createElement('div')
    this.root.className = 'display'
    this.root.innerHTML =
      '<div id="burn"></div><div class="screen-rim"></div>' +
      '<div class="vitals">' +
      signal('heart', 'lives') +
      signal('brick', 'blocks') +
      signal('chair', 'chairs') +
      '<div class="token watch">' +
      icon('timer') +
      '<b></b><small></small></div>' +
      '</div>' +
      '<div class="top-tools">' +
      bind('sense', 'paw', 'Кошачье чутьё') +
      bind('book', 'book', 'Альбом') +
      bind('pause', 'pause', 'Пауза') +
      '</div>' +
      '<div class="gain" aria-live="polite"></div><section id="boss"><span></span><i></i></section>' +
      '<div class="comfort"><div class="symbol"></div><i class="meter"><i></i></i></div>' +
      '<div class="tip" role="status"></div><aside class="talk" role="status"></aside>' +
      '<aside class="notice" role="status"></aside><div class="prompt"></div>' +
      '<aside class="runway" hidden><span></span><i><u></u><b></b></i><strong></strong></aside>' +
      '<div class="touch">' +
      tap('walk', 'Шаг') +
      '<div class="stick"><i></i></div><div class="tap">' +
      tap('use', 'Действие') +
      tap('spin', 'Вихрь') +
      tap('paw', 'Лапа', 'paw') +
      tap('dash', 'Рывок') +
      tap('jump', 'Прыжок') +
      '</div></div><div class="start-tip"></div>'
    el.append(this.root)
    this.curtain = document.createElement('div')
    this.curtain.className = 'curtain'
    el.append(this.curtain)
    this.curtain.hidden = true
    const find = (s) => this.root.querySelector(s)
    for (const k of ['lives', 'blocks', 'chairs', 'boss', 'burn']) this[k] = find('#' + k)
    for (const k of ['talk', 'tip', 'prompt', 'touch', 'comfort', 'notice', 'gain', 'runway', 'watch'])
      this[k] = find('.' + k)
    this.seed = find('.start-tip')
    this.energy = find('.comfort .meter i')
    this.symbol = find('.comfort .symbol')
    this.bossName = find('#boss span')
    this.bossHP = find('#boss i')
    this.root.querySelectorAll('button[data-quick]').forEach((btn) => {
      // A second finger doesn't reliably generate a browser click.
      btn.onpointerup = (e) => {
        if (e.pointerType === 'touch' && document.elementFromPoint(e.clientX, e.clientY) === btn)
          act(btn.dataset.quick)
      }
      btn.onclick = (e) => {
        if (!this.root.hidden && e.pointerType !== 'touch') act(btn.dataset.quick)
      }
    })
    this.tracker = new Tracker(this.root, input)
    input.linkTouch(this.touch)
    this.reset()
  }
  reset() {
    this.tracker.reset()
    this.queue = []
    this.tt = this.st = this.nt = this.hold = this.gt = this.gained = 0
    this.runway.hidden = this.gain.hidden = true
    this.hp = -1
    this.last = ''
    this.id = -2
    this.ttl = 0
    this.root.hidden = true
    this.prompt.hidden = this.notice.hidden = this.tip.hidden = this.talk.hidden = this.seed.hidden = true
  }
  begin(stage) {
    this.reset()
    this.id = stage.id
    this.guide.start(stage)
    this.root.classList.remove('boss-on')
    this.root.hidden = false
    const w = stage.id
    this.comfort.hidden = ![1, 3].includes(w)
    if (w < 0 && stage.items.some((it) => !it.collected)) {
      this.say('Пробегись по деталям на полу. Они вернутся на полку.', 4.337)
    }
    this.symbol.innerHTML = icon(w === 1 ? 'sun' : 'snow')
    this.comfort.className = w === 1 ? 'comfort noon' : 'comfort'
    this.lives.hidden = !!stage.dream
    this.root.classList.toggle('reading', !!stage.dream)
    this.hold = stage.dream ? 0 : w < 0 ? 6.31 : 4.71
    this.root.classList.toggle('racing', !!stage.sprint)
    this.watch.hidden = !stage.sprint && !stage.dream
    this.blocks.hidden = !!stage.sprint || !!stage.dream
    this.inHall = false
    this.watch.firstChild.outerHTML = icon(stage.dream ? 'book' : 'timer')
    this.watch.lastChild.classList.remove('behind')
    if (stage.dream) this.push(stage.level.chapters[0].title, 'Глава 1 из 4', 'book')
    this.chairs.hidden = w < 0 || !!stage.sprint
    this.lastPiece = -1
    this.boss.hidden = true
  }
  loading(label = '') {
    this.curtain.hidden = !label
    this.curtain.innerHTML = label ? '<div>' + icon('paw') + ' ' + label + '</div>' : ''
  }
  push(title, sub = '', img = 'paw') {
    this.queue.push({ title, sub, img })
  }
  say(text, duration = 3.47, maz = false) {
    this.tt = duration
    this.seed.hidden = true
    if (maz) {
      this.tip.hidden = true
      this.talk.hidden = false
      this.talk.innerHTML =
        '<i class="maz-face"></i><div><b>Маз Каната</b><span>' +
        text +
        '</span></div><kbd>' +
        this.input.key.use +
        '</kbd>'
    } else {
      this.talk.hidden = true
      this.tip.hidden = false
      this.text = text
      this.showTip(text)
    }
  }
  showTip(text) {
    if (this.shown === text && this.device === this.input.device) return
    this.device = this.input.device
    this.shown = text
    hintText(this.tip, text, this.input.key)
  }
  event(name, arg) {
    this.guide.record(name, arg)
    switch (name) {
      case 'hint':
      case 'warning':
        this.say(arg, Math.min(7, 2.1 + arg.length * 0.032))
        break
      case 'aside':
        this.say('Маз · ' + arg, 3.98)
        break
      case 'maz':
        this.say(arg, 4.76, true)
        break
      case 'piece':
        pulse(this.blocks)
        if (arg.it.kind === 'answer') this.say('Деталь № 42 останется с тобой навсегда.')
        break
      case 'recover':
        this.gained = this.gt > 0.497 ? this.gained + arg.count : arg.count
        this.gt = 1.171
        this.gain.hidden = false
        this.gain.innerHTML = icon('brick') + ' +' + this.gained
        pulse(this.gain)
        break
      case 'wakeHelper':
        this.say('Тюк отправился за тобой. Один раз он сумеет сорвать упаковку!', 4.273)
        break
      case 'buoy':
        this.say('Утята выручили! ' + (arg ? 'Кругов в запасе · ' + arg : 'Это был последний круг.'), 3.096)
        break
      case 'rescue':
        this.say('Тюк пережёг ленту. Выбирайся!', 2.671)
        break
      case 'gift':
        this.say(
          arg.life
            ? 'Посылка с орбиты! Внутри тепло и ещё одна жизнь.'
            : 'Посылка с орбиты! Внутри тёплая грелка.',
          3.77,
        )
        pulse(this.comfort)
        break
      case 'nextChapter':
        this.push(arg.level.chapters[arg.chapter].title, 'Глава ' + (arg.chapter + 1) + ' из 4', 'book')
        break
      case 'letter':
        pulse(this.watch)
        this.say('Закладка «' + arg.letter + '» · ' + (arg.ch + 1) + '-я буква', 1.967)
        break
      case 'wakePage':
        this.say(pageHint, 3.98)
        break
      case 'behind':
        this.tracker.reset()
        this.say(arg.info.hint, 5.84)
        this.push(arg.info.name, 'Тайный зал', 'stamp')
        break
      case 'inlayFall':
        this.say(arg.falls > 1 ? arg.info.hint : 'Ещё попытка. Все жизни на месте!', 3.57)
        break
      case 'outside':
        this.tt = 0
        break
      case 'windowPrize':
        this.push(
          arg.title,
          (arg.first ? 'Витражи · ' + arg.glass : 'Звёзды · ' + arg.stars) + ' из 4',
          arg.star ? 'star' : 'stamp',
        )
        break
      case 'inlayStar':
        this.say('Звезда у тебя. Донеси её до витража у выхода!', 3.74)
        break
      case 'sunRide':
      case 'paperFlight':
        this.tt = 0
        this.runway.hidden = false
        break
      case 'postage':
        this.push(arg.name, 'Марки Маз · ' + arg.total + ' из 12', 'letter')
        break
      case 'keepsake':
        this.push(arg.name, 'В мансарде · ' + arg.total + ' из 4', 'bell')
        break
      case 'chair':
        this.push('Миниатюрный стул', 'Для полки в мансарде', 'chair')
        break
      case 'checkpoint':
        if (!this.watch.hidden) break
        this.push('Флажок', 'Место сохранено', 'paw')
        break
      case 'badge':
        this.push(AWARDS[arg][0], 'Достижение', 'trophy')
        break
      case 'complete':
        this.push(SEASONS[arg.i].model, 'Набор собран', 'brick')
        break
      case 'wear':
        this.push(CLOTHES[arg][0], 'В гардеробе', 'coat')
        break
      case 'bossIntro':
        this.say(arg.line, 5.3)
        break
      case 'warn':
        if (arg?.id === 2) this.say('Выйди из круга и перепрыгни волну!', 2.78)
        if (arg?.id === 3 && arg.straps > 0) this.say('Берегись красных лент. Их можно перепрыгнуть.', 2.37)
        break
      case 'smash':
        if (arg?.id === 2) this.say('Перепрыгни волну и ударь застрявшую лапу!', 2.436)
        break
      case 'wrapped':
        this.say('Скорее! Порви ленту лапой или выпрыгни!', 1.57)
        break
      case 'unwrap':
        if (arg.freed) this.say('Тюк тебя выручил. Бей робота!', 2.97)
        else this.say('Упаковщика заклинило! Подбеги и ударь!', 2.37)
        break
      case 'jam':
        this.say('Монета попала в шестерёнки! Бей лапой!', 2.24)
        break
      case 'victory':
        this.say(arg.first ? 'Золотая деталь у тебя!' : 'Готово!', 2.7)
        break
      case 'passage':
        this.say('Тайный ход! Интересно, кто оставил здесь отпечаток лапы?', 3.1)
        break
      case 'linked':
        this.say('Луч пойман! Перейди ко второму зеркалу.', 2.91)
        break
      case 'glyph':
        this.say(arg.progress === 1 ? 'Первый знак зажёгся!' : 'Остался один знак.', 1.623)
        break
      case 'solve':
        this.say('Дверь открыта.', 1.61)
        break
      case 'nap':
        this.say('Тихо. Она спит.', 1.37)
        break
      case 'rested':
        if (arg > 0) {
          pulse(this.lives)
          this.say('Снова все девять!', 1.976)
        }
        break
      case 'temperature':
        this.say(arg ? 'Мёрзнут лапы! Ищи огонь.' : 'Слишком жарко. Беги в тень.', 2.6)
        break
      case 'reset':
        this.tt = 0
        break
      case 'hurt':
        pulse(this.lives)
        break
    }
  }
  sense(stage) {
    if (stage.level?.ferry?.active) {
      this.say('Прыгай {jump}, когда шкала позеленеет. За последним скарабеем прыгни дважды!', 3.16)
      return true
    }
    if (stage.dream) {
      this.say(pageHint, 4.87)
      return true
    }
    if (stage.room) {
      this.say(stage.room.info.hint, 4.87)
      return true
    }
    if (stage.boss?.fighting || stage.ending) return false
    const tracking = !!this.tracker.search.spot
    if (this.tracker.search.toggle(stage)) {
      this.guide.record('sense')
      pulse(this.tracker.button)
      return true
    }
    if (!tracking)
      this.say(
        stage.id >= 0 && stage.profile.count(stage.id, IN_LOFT)
          ? 'Здесь всё найдено. Оставшиеся детали лежат на полу в мансарде.'
          : 'Здесь всё найдено!',
        2.7,
      )
    return false
  }
  step(dt, stage, camera) {
    this.tracker.step(stage, dt, camera)
    const { profile, p, id } = stage
    const info = this.input.key
    const home = id < 0
    this.tt = Math.max(0, this.tt - dt)
    this.nt = Math.max(0, this.nt - dt)
    this.gt = Math.max(0, this.gt - dt)
    this.gain.hidden = this.gt === 0
    if (this.gt) this.gain.style.opacity = Math.min(1, this.gt * 5.7)
    this.hold = Math.max(0, this.hold - dt)
    if (!this.talk.hidden && home && stage.talking === 0) this.tt = 0
    const airborne = stage.flight
    const ride = stage.level.ferry?.active ? stage.level.ferry : null
    this.runway.hidden = !airborne && !ride
    if (ride) {
      const cue = cueFor(ride, p)
      const meter = this.runway.children[1]
      meter.firstChild.hidden = false
      meter.firstChild.style.left = '0%'
      meter.firstChild.style.width = meter.lastChild.style.left = cue.progress * 100 + '%'
      this.runway.classList.toggle('aimed', cue.ready)
      assign(this.runway.firstChild, cue.text)
      assign(this.runway.lastChild, ride.score + ' / 3')
    }
    if (airborne) {
      const ring = airborne.rings.find((r) => !r.state)
      const score = airborne.rings.filter((r) => r.state > 0).length
      const meter = this.runway.children[1]
      meter.firstChild.hidden = !ring
      const distance = (ring?.offset ?? airborne.shift) - airborne.shift
      const aligned = Math.abs(distance) < ringTolerance
      if (ring) {
        const left = Math.max(-steeringLimit, ring.offset - ringTolerance)
        const right = Math.min(steeringLimit, ring.offset + ringTolerance)
        meter.firstChild.style.left = 50 * (1 + left / steeringLimit) + '%'
        meter.firstChild.style.width = (50 * (right - left)) / steeringLimit + '%'
      }
      meter.lastChild.style.left = 50 * (1 + airborne.shift / steeringLimit) + '%'
      this.runway.classList.toggle('aimed', aligned)
      assign(this.runway.lastChild, score + ' / ' + airborne.rings.length)
      assign(
        this.runway.firstChild,
        ring ? (aligned ? 'Держи курс' : distance > 0 ? 'Вправо →' : '← Влево') : 'Посадка',
      )
    }
    if (stage.sprint) {
      const r = stage.sprint
      const msg = r.note && r.ticks - r.note.at < 2.31 * hz ? r.note : null
      assign(this.watch.children[1], clockText(r.score))
      const aux = msg
        ? msg.amount
          ? '−' + msg.amount + ' с'
          : msg.delta != null
            ? deltaText(msg.delta)
            : msg.percent + '%'
        : r.bonus
          ? '−' + r.bonus + ' с'
          : ''
      assign(this.watch.lastChild, aux)
      this.watch.lastChild.classList.toggle('behind', !!msg && msg.delta > 0)
    }
    const room = stage.room
    if (stage.dream) {
      assign(this.watch.children[1], phrase(stage.day, stage.mask))
      const q = stage.level.sheet
      assign(this.watch.lastChild, !q.disabled ? '✦ ' + q.life.toFixed(1) + ' с' : clockText(stage.ticks))
      this.watch.lastChild.classList.toggle('behind', !q.disabled && q.life < 0.68)
    } else if (!stage.sprint) {
      this.blocks.hidden = !!room
      this.chairs.hidden = !!room || home
      this.watch.hidden = !room
      if (room) {
        if (!this.inHall) this.watch.firstChild.outerHTML = icon('star')
        assign(this.watch.children[1], room.star ? 'Звезда у тебя' : room.info.name)
        assign(
          this.watch.lastChild,
          room.hold
            ? '❄ ' + Math.ceil(room.hold) + ' с'
            : room.recharge
              ? Math.ceil(room.recharge) + ' с'
              : '',
        )
      }
    }
    if (!room && this.inHall) this.watch.firstChild.outerHTML = icon('timer')
    this.inHall = !!room
    const note = stage.dream
      ? !stage.running
        ? 'Найди четыре буквы на золотых книгах. ' + pageHint
        : p.floor?.split
          ? p.floor.split > 0
            ? 'За буквой направо →'
            : '← За буквой налево'
          : p.floor?.timer > 1.46
            ? 'Прыгай! Книга сейчас нырнёт.'
            : ''
      : room
        ? ''
        : stage.sprint
          ? stage.sprint.running
            ? ''
            : 'Экспресс · Сделай шаг, чтобы запустить таймер'
          : this.guide.suggestion(
              stage,
              dt,
              this.tt > 0 || !!this.tracker.search.spot || !!airborne || !!ride,
            )
    if (this.tt === 0) {
      this.talk.hidden = true
      this.tip.hidden = !note
      if (note) this.showTip(note)
    } else if (!this.tip.hidden && this.text) this.showTip(this.text)
    if (this.nt <= 0) {
      this.notice.hidden = true
      if (this.queue.length) {
        const { title, sub, img } = this.queue.shift()
        this.notice.innerHTML = icon(img) + '<div><small>' + sub + '</small><b>' + title + '</b></div>'
        this.nt = 2.84
        this.notice.hidden = false
        pulse(this.notice)
      }
    }
    const count = home ? profile.total : profile.placed[id]
    if (this.lastPiece !== count) {
      const n = home ? total : SEASONS[id].count
      this.blocks.lastChild.innerHTML = count + '<small> / ' + n + '</small>'
      this.lastPiece = count
    }
    if (!home) {
      assign(this.chairs.lastChild, profile.data.worlds[id].chairs.length + ' / ' + CHAIR_COUNT)
      const b = stage.boss
      this.boss.hidden = !b.fighting
      this.root.classList.toggle('boss-on', b.fighting)
      if (b.fighting) {
        assign(this.bossName, SEASONS[id].boss)
        if (this.hp !== b.hp) {
          this.bossHP.innerHTML = '<u></u>'.repeat(b.hp)
          this.hp = b.hp
        }
      }
      if (id === 1 || id === 3) {
        this.comfort.classList.toggle('danger', stage.heat < 0.28)
        this.comfort.hidden = !!room || b.fighting
        this.energy.style.width = stage.heat * 100 + '%'
      }
    }
    assign(this.lives.lastChild, profile.data.lives)
    this.burn.style.opacity = String(Math.min(1, p.damageFlash * 1.72))
    const touch = this.input.device === 'touch'
    this.touch.hidden = !touch
    this.root.classList.toggle('mobile', touch)
    const m = stage.prompt
    this.prompt.hidden =
      !m ||
      (m.m?.type === 'gramophone' && stage.deck?.last < 3.621) ||
      (home && p.jarGaze != null && p.t - p.jarGaze < 1.17) ||
      (m.m?.type === 'maz' && !this.talk.hidden)
    if (m) {
      const html = '<kbd>' + (info[m.id] ?? info.use) + '</kbd><span>' + m.label + '</span>'
      if (html !== this.last) {
        this.prompt.innerHTML = html
        this.last = html
      }
    }
    const tutorial =
      home &&
      !this.tracker.search.spot &&
      !touch &&
      !m &&
      !p.rest &&
      !p.visit &&
      !p.caper &&
      !p.recoil &&
      p.jarGaze == null &&
      !p.consult &&
      !p.showOff &&
      this.tt <= 0 &&
      this.hold > 0 &&
      stage.profile.total < 1
    this.seed.hidden = !tutorial
    if (tutorial) {
      const label =
        '<kbd>' +
        info.move +
        '</kbd> Идти к картинам <kbd>' +
        info.jump +
        '</kbd> Прыжок <kbd>' +
        info.use +
        '</kbd> Действие'
      if (this.prev !== label) {
        this.seed.innerHTML = label
        this.prev = label
      }
    }
  }
}
function assign(el, text) {
  if (el.textContent !== String(text)) el.textContent = String(text)
}
function pulse(el) {
  el.getAnimations?.().forEach((a) => a.cancel())
  el.animate([{ scale: 1 }, { scale: 1.168, offset: 0.34 }, { scale: 1 }], {
    duration: 226,
    easing: 'ease-out',
  })
}
