import { moor, rideInput, riverStep, nileFall } from './sobek.js'
import { harbour, sail, overboard } from './flotilla.js'
import { approachFrame, stepRoom, leaveRoom } from './inlay.js'
import { postOffice, airInput, resetMail, stamped } from './airmail.js'
import { approachBell, bellFound } from './bells.js'
import { putBack, hidingPrompt } from './cardboard.js'
import { mislead, feinting } from './trick.js'
import { rooftop } from './rookery.js'
import { cleaner } from './cleaner.js'
import { parade, mischief } from './parade.js'
import { canter, antlers, lockAxle } from './clockwork.js'
import { snowPatrol } from './snowball.js'
import { windUp } from './helper.js'
import { reverse } from './belt.js'
import { steam } from './rail.js'
import { inviteRest, nap } from './shelter.js'
import { missedIce } from './lakes.js'
import { approachSeal, readScript, restoreScript, setMirrors, turnMirror } from './temple.js'
import { approachCrate } from './crates.js'
import { pass, approachPond } from './fintail.js'
import { inspect } from './monolith.js'
import { approachCairn } from './cairn.js'
import { dig } from './gravel.js'
import { floorAt, cascades } from './contour.js'
import { makeShoal, scatter, current } from './shoal.js'
import { oasis, springBack, flounder } from './oasis.js'
import { tickPress } from './press.js'
import { tipJar } from './earthenware.js'
import { catchLaundry } from './swing.js'
import { flagAccessible } from './atlas.js'
import { CLOTHES } from '../core/catalog.js'
import { MISSING } from '../core/collection.js'
import { clamp, saturate } from '../cat/kinematics.js'
import { makeCourse, animatePlatforms, launchShape, resetTrain } from './routes.js'
import { createPlayer, hide, spawn, impulse, planar, movePlayer } from './avatar.js'
import { desertPatrol } from './patrol.js'
import { createBoss, tickBoss } from './boss.js'
const { abs, hypot, min, max, PI } = Math
const enemyTips = {
  gargoyle: 'Горгулья брызгается водой. Перепрыгни струю или закружись {spin} рядом с ней.',
  vacuum: 'Подойди и нажми {use}, чтобы оседлать пылесос.',
  statue: 'Крадись {walk} мимо статуи или перепрыгни волну.',
  scarab: 'Отбей солнце лапой {paw} или вращением {spin}.',
  tanuki: 'У настоящего тануки есть полосатый хвост. У двойника его нет.',
  umbrella: 'Прыгни на раскрытый зонтик. Он подкинет тебя ещё выше!',
  lantern: 'Перепрыгни огоньки или погаси их взмахом лапы {paw}.',
}
const advice = [
  'По водостоку можно съехать. На карнизе держись подальше от луж.',
  'Камни осыпаются под лапами. От солнца спасают тени и панамка.',
  'Порыв ветра подбросит тебя вверх. За спиной на гравии останутся следы.',
  'Протяни до ближайшего огня. Одежду можно сменить в паузе.',
]
export class Journey {
  constructor(id, profile, emit = () => {}, fromStart = false, startAt = null) {
    const f = (this.level = makeCourse(id))
    f.catScale = 0.605
    if (id === 1) f.pools = f.route.filter((s) => s.kind === 'oasis').map(oasis)
    if (id === 2) {
      f.school = makeShoal()
      f.sources = cascades
    } else if (id === 3) {
      f.sources = f.markers
        .filter((m) => m.type === 'fire' && m.f.index !== 8 && m.f.kind !== 'station')
        .map((m) => ({ x: m.x, y: m.y + 0.617, z: m.z, near: 3.63, range: 9.667, volume: 0.653 }))
    }
    this.id = id
    this.emit = emit
    this.profile = profile
    this.w = profile.data.worlds[id]
    this.boss = createBoss(f, this.w.boss)
    this.time = 0
    this.heat = 1
    this.bonus = 0
    this.combo = 0
    this.comboTime = 0
    this.deaths = new Map()
    this.prompt = null
    this.ending = 0
    this.ended = false
    this.unlockedExit = false
    this.cooldowns = new Map()
    this.checkpoint = fromStart ? 0 : this.w.checkpoint
    if (!f.route[this.checkpoint]?.tags.includes('save')) this.checkpoint = 0
    if (startAt !== null && flagAccessible(f, this.w, startAt)) {
      // Selecting a later chapter is not the start of a dry run through Riga.
      if (startAt !== this.checkpoint && id === 0 && startAt) this.w.wet = true
      this.checkpoint = startAt
    }
    if (!this.checkpoint) this.w.wet = false
    if (this.w.checkpoint !== this.checkpoint) {
      this.w.checkpoint = this.checkpoint
      profile.touch(true)
    }
    this.tryDry = id === 0 && !this.w.wet
    for (const s of f.surfaces) if (s.distance) resetTrain(s, this.checkpoint)
    this.p = createPlayer(f.route[this.checkpoint])
    this.p.z += this.checkpoint ? this.p.floor.d / 2 - 0.86 : 1.36
    this.p.invuln = 1.62
    if (id === 0) this.flock = harbour(this)
    for (const it of f.items) {
      it.collected = !it.ids.some((n) => this.w.parts[n] === MISSING)
      it.delay = 0
      it.anim = 0
    }
    for (const m of f.markers) {
      if (m.type === 'bell') m.found = bellFound(this.w)
      if (m.type === 'chair') m.gone = this.w.chairs.includes(m.chair)
      if (m.type === 'clothing') m.gone = profile.data.clothes.includes(m.name)
      if (m.seal) m.open = this.w.opened.includes(m.key) || this.w.chairs.includes(1)
      if (m.type === 'mirror' || m.type === 'riddle') {
        m.solved = this.w.opened.includes(m.key) || m.f.index < this.checkpoint
        if (m.solved) {
          m.f.locked = false
          m.angle = m.code
        }
        if (m.type === 'riddle') restoreScript(m, this.w)
        else setMirrors(m, this.w)
      }
    }
    this.inputEvent = (what, data) => {
      if (what === 'touchdown') this.landing(data)
      if (what === 'stoneWakes') this.profile.award('odyssey')
      emit(what, data)
    }
  }
  unlock(m) {
    if (m.solved) return
    m.solved = true
    m.f.locked = false
    this.w.opened.push(m.key)
    this.profile.touch()
    this.emit('solve', m)
  }
  promptFor(m, label, mode = 'use') {
    const d = planar(m, this.p)
    if (this.prompt && this.prompt.distance < d) return false
    this.prompt = { m, label, id: mode, distance: d }
    return true
  }
  isAttacking() {
    const p = this.p
    return p.ride?.spray > 0.061 || p.ride?.push > 0.061 || p.spin > 0.045 || p.paw > 0.035 || p.burst > 0.028
  }
  landing(f) {
    const p = this.p
    if (f.kind === 'lily') scatter(this.level.school, f.x, f.z, 0.959)
    if (f.picture && !this.w.opened.includes('inlay')) {
      const direction = f.picture.gateway.dir > 0 ? 'справа' : 'слева'
      this.hint(
        'glass',
        'Витраж ' + direction + ' ведёт в тайный зал. Запрыгни на площадку и нажми {use}.',
        45,
      )
    }
    if (!this.sprint && f.fork && !stamped(this.w, f.fork.n)) {
      const side = f.fork.dir > 0 ? 'справа' : 'слева'
      this.hint(
        'post' + f.index,
        f === this.level.ferry?.from && !this.w.opened.includes('sobek')
          ? 'Справа почта Маз. Слева крокодил Себек предлагает прокатиться на спине!'
          : 'Почта Маз ' + side + '. Прыгай по конвертам, а в полёте рули влево и вправо.',
        60,
      )
    }
    if (f.kind === 'drum') this.hint('taiko', 'Барабан пружинит. Прыгни с него, чтобы взлететь выше!', 72)
    if (f.tags.includes('save') && f.index !== this.checkpoint) {
      this.w.checkpoint = this.checkpoint = f.index
      this.w.furthest = max(f.index, this.w.furthest)
      this.profile.data.lives = min(9, this.profile.data.lives + 1)
      this.profile.touch(true)
      this.emit('checkpoint', f)
    }
    if (f.tags.includes('wind') || f.tags.includes('swing')) {
      this.hint(
        f.index,
        f.tags.includes('wind')
          ? 'Встань в поток и расправь лапы!'
          : 'Верёвка подбросит тебя сама. Потяни назад, чтобы покачаться ещё.',
        16,
      )
    }
    if (f.kind === 'workshop' && f.index === 19)
      this.hint(
        'belt',
        'По краям ленты можно бежать свободно. Рычаг с красным шариком меняет направление.',
        12,
      )
    if (f.kind === 'carriage') this.hint('train', 'Поезд отправляется. Оставайся на крыше до станции.', 12)
    if (f.kind === 'sled')
      this.hint(
        'sled',
        'Рули влево и вправо. Потяни назад, чтобы затормозить. На трамплине сани подкинут тебя сами!',
        12,
      )
    if (f.gate && !f.gate.solved)
      this.hint(
        f.index,
        f.gate.relay
          ? 'Зеркала работают в паре. Передай свет от одного к другому.'
          : f.gate.type === 'mirror'
            ? 'Подойди к зеркалу и поверни луч к двери.'
            : 'Прочти знаки на двери слева направо. Наступи на плиты в таком порядке.',
        8,
      )
    if (p.vy < -8) this.emit('heavy', p)
  }
  hint(key, text, seconds = 4) {
    if (this.sprint) return
    if ((this.cooldowns.get(key) || 0) > this.time) return
    this.cooldowns.set(key, this.time + seconds)
    this.emit('hint', text)
  }
  wetPaws() {
    this.tryDry = false
    if (this.w.wet) return
    this.w.wet = true
    this.profile.touch(true)
  }
  changeLives() {
    const d = this.profile.data
    d.lives--
    if (d.lives < 1) {
      d.lives = 9
      this.emit('hint', 'Маз одолжила тебе ещё девять жизней. Не спрашивай, откуда они у неё.')
      this.profile.touch(true)
      return true
    }
    this.profile.touch()
    return false
  }
  hurt(source, cause = '') {
    const p = this.p
    if (this.ended || p.invuln > 0 || p.hidden || p.hang || p.rest || this.ending) return false
    p.damageFlash = 0.46
    this.emit('hurt', source)
    if (this.changeLives()) {
      this.respawn(false)
      return true
    }
    p.invuln = 1.64
    p.stagger = 0.199
    p.spin = p.burst = p.paw = 0
    const gap = max(0.01, planar(p, source))
    p.vx = ((p.x - source.x) / gap) * 3.65
    p.vz = ((p.z - source.z) / gap) * 3.65
    if (cause !== 'cold' && p.floor) impulse(p, 3.98)
    return true
  }
  respawn(pay = true) {
    if (this.room) return leaveRoom(this, false)
    const { p, level } = this
    if (pay) {
      this.profile.data.stats.falls++
      const key = p.lastFloor
      const n = 1 + (this.deaths.get(key) || 0)
      this.deaths.set(key, n)
      if (n >= 3) this.profile.award('brain')
      this.changeLives()
    }
    const f = level.route[this.checkpoint]
    this.flight = null
    for (const lane of level.lanes) resetMail(lane)
    if (level.ferry) moor(level.ferry)
    this.emit('reset', p)
    for (const box of level.boxes) putBack(box)
    spawn(p, f)
    p.invuln = 2.2
    p.z += 1.04
    this.heat = 1
    this.combo = 0
    for (const surf of level.surfaces) {
      if (surf.distance) resetTrain(surf, this.checkpoint)
      if (surf.kind === 'sled') surf.toboggan = null
      surf.sink = surf.pressure = surf.tiltX = surf.tiltZ = 0
      surf.loaded = false
    }
    if (!this.w.boss) this.boss = createBoss(level)
  }
  win() {
    const first = this.profile.win(this.id)
    if (this.id === 0 && this.tryDry) this.profile.award('water')
    this.w.checkpoint = this.checkpoint = 0
    this.profile.touch(true)
    this.emit('victory', { id: this.id, first })
    this.ending = 2.4
  }
  claim(it, source = MISSING) {
    const count = this.profile.collect(this.id, it.ids, source)
    if (it.kind === 'crate') this.emit('break', it)
    it.collected = true
    it.anim = 1
    if (count) {
      this.combo = this.comboTime > 0 ? this.combo + 1 : 1
      this.comboTime = 1.65
      this.emit('piece', { it, count, combo: this.combo })
    }
  }
  items(dt) {
    const p = this.p
    const attack = this.isAttacking()
    for (const it of this.level.items) {
      if (it.anim > 0) it.anim = max(0, it.anim - dt * 3.1)
      if (it.collected) continue
      const f = it.f
      it.x = f.x + it.u
      it.z = f.z + it.v
      it.y = (it.prev ? f.y : floorAt(f, it.x, it.z)) + it.h
      // Bridge the actual takeoff and landing points as trams and lifts move.
      if (it.prev) {
        if (f.kind === 'carriage') it.z = f.origin.z + it.v
        it.x = it.prev.kind === 'sled' ? f.x : f.x + (it.prev.x - f.x) * 0.47
        if (f.tags.includes('moveY') || it.prev.tags.includes('moveY')) it.y = max(it.prev.y, f.y) + 1.14
      }
      const radius = p.clean?.spin > 0 ? 2.894 : p.clean?.seated ? 1.52 : attack ? 1.71 : 1.09
      if (abs(p.z - it.z) > max(2.1, radius) || abs(p.y + 0.62 - it.y) > 1.52) continue
      const d = planar(p, it)
      if (it.kind === 'crate') {
        approachCrate(this, it, dt)
      } else if (d < radius && abs(p.y + 0.69 - it.y) < 1.42) this.claim(it)
    }
  }
  defeat(e) {
    if (e.pitch?.ball && !e.pitch.reflected) this.emit('snowBurst', e.pitch.ball)
    e.hit = 0.46
    e.dead = true
    this.emit('defeat', e)
  }
  enemies(dt, i) {
    const { p } = this
    for (const e of this.level.foes) {
      if (e.dead) {
        e.hit = max(0, e.hit - dt)
        continue
      }
      const bird = ['gull', 'pigeon', 'crow', 'lantern', 'umbrella'].includes(e.kind)
      const hard = e.kind === 'statue' || e.kind === 'gargoyle'
      if (e.kind === 'vacuum') {
        if (cleaner(this, e, dt, i)) continue
      } else if (this.id === 0 || e.kind === 'crow') rooftop(this, e, dt)
      else if (this.id === 1) desertPatrol(this, e, dt, i)
      else if (e.kind === 'snowman') snowPatrol(this, e, dt)
      else if (e.kind === 'reindeer') canter(this, e, dt)
      else if (e.kind === 'toy') parade(this, e, dt)
      else if (e.kind === 'elf') mischief(this, e, dt)
      else if (this.id === 2) mislead(this, e, dt)
      if (e.dead) continue
      e.cool = max(0, e.cool - dt)
      if (abs(p.z - e.z) > 7) continue
      if (enemyTips[e.kind] && !this.level.ferry?.active && !this.flight)
        this.hint(e.kind, enemyTips[e.kind], 65)
      const d = planar(e, p)
      if (d > 2.25 || abs(e.y - p.y) > (bird ? 1.33 : 1.27) || p.hidden) continue
      const contact = e.kind === 'reindeer' && antlers(e, p)
      const stomp = e.kind !== 'umbrella' && p.vy < -1 && p.y > e.y + 0.43 && (d < 0.93 || contact)
      const strike =
        this.isAttacking() && !(p.paw && p.tapSnow?.foe === e) && d < (p.spin ? 2.09 : contact ? 2.011 : 1.64)
      if (((stomp && !hard) || (strike && (!hard || p.spin > 0))) && e.cool === 0) {
        if (stomp) impulse(p, 6.81)
        this.defeat(e)
      } else if (e.kind === 'statue' && !e.quake && e.awake < 0.15) continue
      else if (e.kind === 'tanuki' && feinting(e)) continue
      else if (e.kind === 'umbrella' && p.vy > 0) continue
      else if (e.kind === 'pigeon' && e.peck && e.peck.age < e.peck.due - 0.133) continue
      else if ((d < 0.8 || contact) && p.y - e.y < 0.85 && !p.stagger && !p.burst) {
        if (e.kind === 'reindeer') lockAxle(this, e)
        if (p.invuln <= 0) this.hurt(e)
      }
    }
  }
  marks(dt, i) {
    const { p, level } = this
    let warm =
      !!p.floor?.lane ||
      !!p.floor?.ferry ||
      !!level.ferry?.active ||
      this.boss.fighting ||
      (this.boss.dead && p.floor === level.last) ||
      p.floor?.kind === 'sauna' ||
      p.floor?.kind === 'cabin' ||
      p.floor?.tags.includes('warm') ||
      !!p.floor?.belt
    const passage = level.walk
    if (
      p.floor === passage.from &&
      !bellFound(this.w) &&
      this.time > 1.3 &&
      (p.x - p.floor.x) * passage.dir > 1.37
    )
      this.hint('bellPath', passage.hint, 48)
    let shade = !!p.floor?.walk || warm || p.hidden || p.floor?.kind === 'tomb'
    for (const m of level.markers) {
      const f = m.f
      m.x = f.x + m.u
      m.z = f.z + m.v
      m.y = floorAt(f, m.x, m.z)
      const d = planar(m, p)
      if (m.type === 'train' && (d < 19 || f.parcel)) {
        steam(this, m, i, dt)
        continue
      }
      if (m.type === 'lever') {
        reverse(this, m, i, d)
        continue
      }
      if (m.type === 'helper') {
        windUp(this, m, i, d, dt)
        continue
      }
      if (m.type === 'shark') pass(this, m, dt)
      if (m.type === 'cairn') {
        approachCairn(this, m, dt)
        continue
      }
      if (m.type === 'amphora') {
        tipJar(this, m, dt)
        continue
      }
      if (m.type === 'crusher') tickPress(this, m, d)
      if (m.gone || d > 8.5) continue
      if (abs(p.y - f.y) > 2.53) continue
      const on = p.floor === f
      switch (m.type) {
        case 'post':
          postOffice(this, m, i)
          break
        case 'bell':
          approachBell(this, m, d, dt)
          break
        case 'chair':
          if (d < 1.06) {
            m.gone = true
            if (this.profile.chair(level.id, m.chair)) this.emit('chair', m)
          }
          break
        case 'clothing':
          if (d < 1.11) {
            this.profile.wear(m.name)
            m.gone = true
            this.emit('wear', m.name)
          }
          break
        case 'box':
          if (p.clean) break
          if (
            d < 1.49 &&
            on &&
            !p.hidden &&
            this.promptFor(m, 'Спрятаться в коробке') &&
            i.use &&
            !this.handledBox
          ) {
            hide(p, m)
            this.emit('box', m)
          }
          break
        case 'puddle':
          if (on && !p.clean && ((p.x - m.x) / m.rx) ** 2 + ((p.z - m.z) / m.rz) ** 2 < 1) {
            if (!p.dry) {
              p.shake = 0.81
              p.dry = 1.8
              this.emit('splash', p)
            }
            this.wetPaws()
          }
          break
        case 'shade':
          shade = shade || d < 3.96
          break
        case 'fire':
          if (d < 4.8) warm = true
          inviteRest(this, m, i, d < 2.57)
          break
        case 'laser':
          if (m.seal) approachSeal(this, m, d)
          if (d < 3.67 && !m.to.seen && !m.open)
            this.hint(m.key, 'Видишь красную точку? За ней есть боковой путь.', 25)
          if (p.floor === m.to) m.to.seen = true
          break
        case 'mural':
          if (on)
            this.hint('mural', '«Сосуд сам упал». Следы лап датируют третьим тысячелетием до нашей эры.', 45)
          if (on && p.z < m.z + 0.646) {
            p.z = m.z + 0.646
            p.vz = max(0, p.vz)
          }
          break
        case 'monolith':
          inspect(this, m, i)
          break
        case 'shark':
          approachPond(this, m, i, d)
          break
        case 'wind':
        case 'swing':
          if (m.type === 'swing' && on && !p.sling && d < 1.22 && p.vz <= 0.57) {
            catchLaundry(p, m)
            this.emit('linen', m)
          }
          if ((m.type === 'wind' && on && d < 1.22 && p.vz <= 0.2) || (p.sling?.m === m && p.sling.release)) {
            p.sling = null
            const next = level.route[f.index + 1]
            const { speed, duration, forward } = launchShape(f, next, p.z)
            impulse(p, speed, forward, duration * 0.93)
            p.vx = clamp((next.x - p.x) / duration, -3.18, 3.18)
            p.steer = duration * 0.74
            p.wind = p.gliding = duration * 0.978
            p.flight = m.type
            if (m.type === 'wind') {
              m.lastGust = { time: this.time, x: p.x, z: p.z, vx: p.vx, vz: p.vz, duration, speed }
            }
            this.emit(m.type, m)
          }
          break
        case 'riddle':
          readScript(this, m, on, dt)
          break
        case 'mirror':
          turnMirror(this, m, on, i)
          break
        case 'exit':
          if (!this.boss.dead) break
          if (!this.unlockedExit && on) {
            this.unlockedExit = true
            if (this.id === 0 && this.tryDry && this.w.boss) this.profile.award('water')
          }
          if (d < 2.23 && this.promptFor(m, 'Вернуться в мансарду') && i.use) {
            this.w.checkpoint = 0
            this.profile.touch(true)
            this.ended = true
          }
          break
      }
    }
    this.temperature(dt, warm, shade)
    if (p.hidden) this.prompt = hidingPrompt(p)
  }
  temperature(dt, warm, shade) {
    if (this.id !== 1 && this.id !== 3) return
    const p = this.p
    const winter = this.id === 3
    const outfit = this.profile.data.outfit
    const safe = winter ? warm || !!p.hidden : shade
    const insulation = winter
      ? (CLOTHES[outfit]?.[1] ?? 1)
      : outfit === 'sun'
        ? 0.27
        : outfit === 'panama'
          ? 0.45
          : 1
    const previous = this.heat
    this.heat = saturate(this.heat + dt * (safe ? 1.07 : -(winter ? 0.071 : 0.057) * insulation))
    this.sheltered = safe
    p.freeze = winter ? saturate((0.27 - this.heat) * 5) : 0
    if (previous > 0.28 && this.heat <= 0.28) this.emit('temperature', winter)
    if (this.heat <= 0) {
      this.hurt(p, 'cold')
      this.heat = 0.36
    }
  }
  step(dt, i) {
    if (this.room) return stepRoom(this, dt, i)
    if (this.ended || (this.sprint && !this.sprint.start(i))) return
    this.time += dt
    this.comboTime = max(0, this.comboTime - dt)
    this.prompt = null
    const { p, level } = this
    if (p.rest) nap(this, dt, i)
    if (this.ending > 0) {
      this.ending = max(0, this.ending - dt)
      if (!this.ending) {
        this.ended = true
        return
      }
    }
    this.handledBox = !!p.hidden
    if (level.ferry?.active) i = rideInput(this, dt, i)
    i = airInput(this, dt, i)
    animatePlatforms(level, this.time, dt, p)
    if (level.school) current(level.school, this.time, dt, p)
    if (p.plunge && missedIce(this, dt)) return
    if (p.wading) flounder(p, i, dt)
    movePlayer(p, level, this.ending ? {} : i, dt, this.inputEvent)
    if (p.wading && p.floor) flounder(p, i, 0)
    if (level.pools && !p.wading) for (const pool of level.pools) if (springBack(this, pool)) break
    if (this.flock && !this.sprint && overboard(this)) return
    if (level.ferry && !this.sprint && nileFall(this)) return
    if (this.id === 3 && missedIce(this, dt)) return
    if (p.y < max(this.id === 2 ? -0.918 : -4.3, p.lastGround.origin.y - 5.01)) {
      if (this.id === 2) {
        scatter(level.school, p.x, p.z, 1.376)
        this.emit('splash', p)
      }
      this.respawn()
      return
    }
    if (!this.sprint && this.time < dt * 2) this.emit('arrival', advice[this.id])
    this.items(dt)
    if (this.id === 2) dig(this)
    this.marks(dt, i)
    if (this.flock && !this.sprint) sail(this, i, dt)
    if (level.ferry && !this.sprint) riverStep(this, i, dt)
    if (approachFrame(this, i)) return
    this.enemies(dt, i)
    if (this.sprint) this.sprint.update(this)
    else tickBoss(this, i, dt)
  }
}
