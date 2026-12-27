import { Darkroom, photoPanel } from '../ui/photo.js'
import { Showcase, galleryPanel } from '../ui/showcase.js'
import { prepareSeat } from '../cat/maz.js'
import { sleeve } from '../play/records.js'
import * as T from 'three'
import { Transfer } from '../ui/transfer.js'
import { Albums } from './backup.js'
import { Collection } from './collection.js'
import { Controls } from './input.js'
import { Sound } from './audio.js'
import { FollowCamera } from './camera.js'
import { SEASONS } from './catalog.js'
import { Loft } from '../play/loft.js'
import { trailFor } from '../play/atlas.js'
import { Library, dreamId } from '../play/library.js'
import { bookSize, localDay } from './dreams.js'
import { express } from '../play/express.js'
import { Journey } from '../play/journey.js'
import { makeCat } from '../cat/rig.js'
import { TravelLens } from '../art/look.js'
import { preload } from '../art/craft.js'
import { Cover } from '../world/cover.js'
import { prepareCabinet } from '../art/cabinet.js'
import { LoftView, homeTextures } from '../world/loftView.js'
import * as panels from '../ui/menu.js'
import { Hud } from '../ui/hud.js'
import { Cinema } from '../ui/cinema.js'
const DT = 1 / 120
const nextFrame = () => new Promise((r) => requestAnimationFrame(r))
const { bookTabs } = panels

export class Game {
  constructor() {
    this.el = document.getElementById('game')
    this.canvas = document.getElementById('world')
    this.gl = new T.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    })
    this.gl.toneMapping = T.ACESFilmicToneMapping
    this.gl.toneMappingExposure = 1.023
    this.gl.shadowMap.type = T.PCFShadowMap
    this.gl.shadowMap.enabled = true
    this.emit = this.signal.bind(this)
    this.act = this.action.bind(this)
    this.follow = new FollowCamera()
    let store
    try {
      store = localStorage
    } catch {}
    this.profile = new Collection(store, this.emit)
    this.albums = new Albums(this.profile)
    this.transfer = new Transfer(this)
    this.settings = this.profile.data.settings
    this.audio = new Sound(this.settings)
    this.input = new Controls(this.canvas, () => this.audio.unlock())
    this.menu = new panels.Menu(this.el, this.input, this.act, (k) => this.audio.event(k))
    this.hud = new Hud(this.el, this.input, this.act)
    this.cinema = new Cinema(this)
    this.frame = this.frame.bind(this)
    this.phase = 'boot'
    this.stage = null
    this.view = null
    this.prev = 0
    this.acc = 0
    this.advance = 0
    this.sampling = 0
    this.quality = 'high'
    this.adaptive = 1
    this.chosen = 0
    this.ratio = 0
    this.pages = []
    this.busy = false
    this.show = null
    this.pending = []
    this.fixed = import.meta.env.DEV && new URLSearchParams(location.search).has('fixed')
    this.resize()
  }
  async init() {
    const [cat] = await Promise.all([
      makeCat(),
      prepareSeat(),
      prepareCabinet(),
      preload(homeTextures, this.gl),
      document.fonts.ready,
      document.fonts.load('800 32px Alegreya', 'Vērmanes dārzs · Kaķu iela').catch(() => {}),
    ])
    this.cat = cat
    this.createCover()
    this.draw(0)
    document.getElementById('splash').hidden = true
    window.addEventListener('resize', () => this.resize())
    window.addEventListener('blur', () => this.leave())
    window.addEventListener('pagehide', () => this.profile.save())
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.leave()
      this.audio.silent(document.hidden || (this.phase === 'smash' && this.menu.open))
      this.prev = performance.now()
    })
    this.canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault()
      this.leave()
      this.hud.loading('Восстанавливаю изображение…')
    })
    this.canvas.addEventListener('webglcontextrestored', () => {
      this.hud.loading()
      this.resize()
      this.draw(0)
    })
    this.ready = true
    if (!this.fixed) this.gl.setAnimationLoop(this.frame)
  }
  leave() {
    this.profile.save()
    if ((this.phase === 'play' || this.phase === 'smash') && !this.menu.open && !this.busy) this.pause()
    this.input.clear()
    this.acc = 0
  }
  get aspect() {
    return innerWidth / Math.max(1, innerHeight)
  }
  resize() {
    this.redraw = true
    const q = this.settings.quality
    const dpr = Math.min(window.devicePixelRatio || 1, q === 'low' ? 1 : 1.75)
    const area = innerWidth * innerHeight
    const budget = q === 'high' ? 4350000 : q === 'medium' ? 2030000 : q === 'low' ? 1080000 : 3230000
    const pixelRatio = Math.min(dpr, Math.sqrt(budget / area)) * (q === 'auto' ? this.adaptive : 1)
    this.gl.setPixelRatio(Math.max(0.45, pixelRatio))
    this.gl.setSize(innerWidth, innerHeight, false)
    this.quality =
      q === 'auto' ? (this.adaptive < 0.681 ? 'low' : this.adaptive < 0.88 ? 'medium' : 'high') : q
    this.gl.shadowMap.enabled = this.quality !== 'low'
    if (this.lens && (this.quality !== 'high' || this.phase !== 'play')) {
      this.lens.dispose()
      this.lens = null
    }
    if (this.phase === 'play') this.view.quality = this.quality
    this.follow.aspect(this.aspect)
    this.view?.resize?.(this.aspect)
    this.photo?.resize()
  }
  createCover() {
    this.view?.dispose()
    this.show = null
    this.suspended = null
    this.cinema.update(null)
    this.view = new Cover(this.cat)
    this.view.resize(this.aspect)
    this.stage = null
    this.phase = 'title'
    this.pages = []
    this.hud.reset()
    this.open('title')
    this.audio.play('loft')
  }
  open(page, selected, replace = false) {
    this.redraw = true
    const { profile, menu, stage, input } = this
    this.photo?.dispose()
    if (this.gallery) {
      this.gallery.dispose()
      this.gallery = null
    }
    if (!replace && menu.open && page !== menu.page && page !== 'title')
      this.pages.push({
        page: menu.page,
        chosen: this.chosen,
        stampId: this.stampId,
        active: menu.buttons[menu.selected]?.dataset.action,
      })
    if (page === 'title' || page === 'pause') this.pages = []
    this.hud.root.hidden = true
    const show = (html, active, overlay) => menu.show(page, html, selected ?? active, overlay)
    if (page === 'title') show(panels.mainMenu(profile), 'home', false)
    else if (page === 'pause') show(panels.pauseScreen(stage), 'resume')
    else if (page === 'library')
      show(panels.libraryScreen(profile, this.bookDay, input.key), 'night-' + this.bookDay)
    else if (page === 'dreamDone') show(panels.endDream(stage), 'night-' + stage.day)
    else if (page === 'express')
      show(
        panels.expressScreen(profile, this.ghost !== false),
        'startRace-' + (this.raceId ?? Math.max(0, stage?.id ?? 0)),
      )
    else if (page === 'finishRace') show(panels.finishRaceScreen(stage), 'startRace-' + stage.id)
    else if (page === 'settings') show(panels.settingsScreen(profile))
    else if (page === 'saves') {
      show(panels.savesScreen(profile, this.albums), 'export')
      this.transfer.bind()
    } else if (page === 'restore') show(panels.restoreScreen(profile, this.transfer.pending), 'decline')
    else if (page === 'photo') {
      show(photoPanel(), 'snap-save', false)
      this.photo = new Darkroom(this)
    } else if (page === 'easel') show(panels.easelScreen(), 'back')
    else if (page === 'free') show(panels.freeScreen(profile))
    else if (bookTabs.includes(page)) {
      const active =
        page === 'outfits' ? 'wear-' + (profile.data.outfit || 'none') : page === 'book' ? 'details-0' : page
      if (page === 'stamps') this.stampId ??= Math.max(0, stage?.id ?? 0) * 3
      show(
        panels.bookScreen(profile, page, input, stage, this.stampId),
        page === 'stamps' ? 'stamp-' + this.stampId : active,
      )
    } else if (page === 'model') {
      show(galleryPanel(profile, this.chosen), 'glass-play', false)
      this.gallery = new Showcase(this, this.chosen)
    } else if (page === 'portal') show(panels.seasonScreen(profile, this.chosen, stage?.id === -1))
    else if (page === 'ways') {
      const guide = panels.waysScreen(profile, this.chosen, stage)
      show(guide.html, guide.focus)
    } else if (page === 'atlas') {
      const id = this.chosen
      const checkpoint = stage?.id === id ? stage.checkpoint : profile.data.worlds[id].checkpoint
      show(panels.routeScreen(profile, id, stage), 'visit-' + id + '-' + checkpoint)
    } else if (page === 'risk') show(panels.confirmScreen(this.chosen), 'back')
    else if (page === 'replayCheck') show(panels.replayScreen(), 'back')
    else if (page === 'result')
      show(panels.resultScreen(this.result), this.result.mode === 'finale' ? 'home' : undefined, true)
    else if (page === 'film') show(panels.filmPause(this.show), 'continue')
    this.profile.save()
  }
  pause() {
    if (this.phase === 'smash') {
      this.pages = []
      this.cinema.update(null)
      this.open('film')
      this.audio.silent(true)
    } else if (this.stage) this.open('pause')
  }
  continueShow() {
    this.menu.hide()
    this.pages = []
    this.phase = 'smash'
    this.input.mode = 'cinema'
    this.audio.silent(false)
    this.prev = performance.now()
  }
  leaveShow() {
    this.audio.endClatter()
    this.audio.silent(false)
    if (this.returnTo === 'title') this.createCover()
    else this.travel(-1, false, this.suspended)
  }
  resume() {
    this.photo?.dispose()
    this.menu.hide()
    this.hud.root.hidden = false
    this.pages = []
    this.input.mode = 'play'
    this.prev = performance.now()
    this.acc = 0
  }
  back() {
    const prev = this.pages.pop()
    if (prev) {
      this.chosen = prev.chosen
      this.stampId = prev.stampId
      this.open(prev.page, prev.active, true)
    } else if (this.stage?.sprint?.done || (this.stage?.dream && this.stage.done)) this.travel(-1)
    else if (this.phase === 'play') this.resume()
    else if (this.phase === 'title') this.open('title')
    else if (this.phase === 'smash') this.continueShow()
    else if (this.phase === 'result') this.leaveShow()
  }
  tune(name, sign) {
    const s = this.settings
    const k = name.slice(5)
    if (k === 'volume' || k === 'music') {
      s[k] = Math.max(0, Math.min(1, Math.round((s[k] + sign * 0.1) * 10) / 10))
      this.audio.apply()
    } else if (k === 'quality') {
      const options = ['auto', 'low', 'medium', 'high']
      s.quality = options[(options.indexOf(s.quality) + 4 + sign) % 4]
      this.adaptive = 1
      this.resize()
    } else if (k === 'motion' || k === 'invert') s[k] = !s[k]
    this.profile.touch()
    this.open('settings', name, true)
  }
  action(cmd, step = 1) {
    if (this.busy) return
    const [key, which, at] = cmd.split('-')
    const selected = which === 'all' ? 'all' : Number(which)
    switch (key) {
      case 'home':
        this.travel(-1)
        break
      case 'title':
        this.createCover()
        break
      case 'photo':
        if (this.phase === 'play') this.open('photo')
        break
      case 'sense':
        if (this.phase === 'play' && !this.menu.open && !this.stage.sprint && this.hud.sense(this.stage))
          this.audio.event('sniff')
        break
      case 'snap':
        this.photo?.action(which)
        break
      case 'export':
        this.transfer.write()
        break
      case 'import':
        this.transfer.choose()
        break
      case 'undo':
        this.transfer.preview(this.albums.previous, true)
        break
      case 'accept':
        this.transfer.apply()
        break
      case 'decline':
        this.back()
        break
      case 'saves':
      case 'settings':
      case 'free':
      case 'replayCheck':
        this.open(cmd)
        break
      case 'stamp':
        this.stampId = selected
        this.open('stamps', cmd, this.menu.page === 'stamps')
        break
      case 'stamps':
      case 'controls':
      case 'book':
      case 'awards':
      case 'outfits':
        if (key === 'book' && this.stage?.dream) return this.action('library')
        this.open(key, undefined, this.menu.open && bookTabs.includes(this.menu.page))
        break
      case 'pause':
        this.pause()
        break
      case 'resume':
        this.resume()
        break
      case 'back':
        this.back()
        break
      case 'library':
        this.bookDay = localDay()
        this.open('library')
        break
      case 'night':
        if (
          Number.isSafeInteger(selected) &&
          (this.stage?.day === selected || (selected <= this.bookDay && selected > this.bookDay - bookSize))
        ) {
          this.travel(dreamId, false, new Library(this.profile, this.emit, selected))
        }
        break
      case 'express':
        this.raceId = Number.isInteger(selected) ? selected : Math.max(0, this.stage?.id ?? this.raceId ?? 0)
        this.open('express')
        break
      case 'toggleEcho':
        this.ghost = this.ghost === false
        this.open('express', 'toggleEcho', true)
        break
      case 'startRace':
        if (SEASONS[selected]) {
          this.raceId = selected
          this.travel(selected, false, express(selected, this.profile, this.emit, this.ghost !== false))
        }
        break
      case 'travel':
      case 'start':
        this.travel(selected, key === 'start')
        break
      case 'model':
        this.chosen = selected
        this.open('model')
        break
      case 'glass':
        this.gallery?.action(which)
        break
      case 'details':
        this.chosen = selected
        this.open('portal')
        break
      case 'atlas':
        this.chosen = selected
        this.open('atlas')
        break
      case 'ways':
        this.chosen = selected
        this.open('ways')
        break
      case 'seek': {
        if (
          !this.stage ||
          this.stage.sprint ||
          this.stage.dream ||
          !(this.stage.id === selected || this.stage.id === -1) ||
          !SEASONS[selected]
        )
          break
        const local = this.stage.id === selected
        const trail = trailFor(this.profile, selected, at, local ? this.stage.level : undefined)
        if (trail) this.travel(selected, false, null, trail.flag.index, at)
        break
      }
      case 'visit':
        this.travel(selected, false, null, Number(at))
        break
      case 'reset':
        this.stage?.respawn?.(false)
        this.resume()
        break
      case 'wear':
        this.profile.data.outfit = which === 'none' ? '' : which
        this.profile.touch()
        this.open('outfits', cmd, true)
        break
      case 'try':
        this.crash(selected, 'free')
        break
      case 'continue':
        this.continueShow()
        break
      case 'cancel':
        this.leaveShow()
        break
      case 'skip':
        this.continueShow()
        this.show.skip()
        break
      case 'review':
        this.continueShow()
        this.show.replay()
        break
      case 'risk':
      case 'finalCheck': {
        const before = this.chosen
        this.chosen = key === 'risk' ? selected : 'all'
        this.open('risk')
        if (this.pages.length) this.pages.at(-1).chosen = before
        break
      }
      case 'smash':
        this.crash(selected, selected === 'all' ? 'finale' : 'story')
        break
      case 'replay':
        this.albums.remember()
        this.profile.replay()
        this.travel(-1)
        break
      case 'tune':
        this.tune(cmd, step)
        break
      case 'mute':
        this.hud.say(this.audio.toggle() ? 'Звук выключен' : 'Звук включён', 1.9)
        break
    }
  }
  async swap(label, job) {
    if (this.busy) return
    this.busy = true
    this.profile.save()
    this.hud.loading(label)
    this.input.clear()
    await nextFrame()
    try {
      await job()
      this.resize()
      if (this.phase === 'play') await this.prepareWorld()
      this.draw(0)
      await nextFrame()
    } catch (e) {
      console.error(e)
      this.createCover()
    } finally {
      this.busy = false
      this.prev = performance.now()
      this.hud.loading()
    }
  }
  // Compile the hidden rooms, costumes, opponents and lamps while the
  // transition is still on screen. Use the same render target as gameplay
  // so the display transform matches on every graphics preset.
  async prepareWorld() {
    const { gl, stage, view, follow } = this
    this.cat.wardrobe.wear(this.profile.data.outfit)
    follow.step(stage, 0, {}, this.settings.motion, this.settings.invert)
    view.step(0, follow.camera)
    const previous = gl.getRenderTarget()
    try {
      if (this.quality === 'high') {
        this.lens ??= new TravelLens(gl)
        if (this.lens.available) gl.setRenderTarget(this.lens.target)
      }
      await gl.compileAsync(view.scene, follow.camera)
      // Even a culled actor may have compiled materials. Three resolves
      // the uniforms and releases its temporary shaders on first use.
      // Do this behind the curtain for programs that have finished linking.
      for (const program of gl.info.programs) {
        if (program.isReady?.()) program.getUniforms?.()
      }
    } finally {
      gl.setRenderTarget(previous)
    }
  }
  travel(id, fromStart = false, restore = null, startAt = null, target = null) {
    const dream = id === dreamId
    const home = id === -1
    const back = this.stage?.id ?? -1
    return this.swap(dream ? 'Ночная библиотека' : home ? 'Мансарда в Риге' : SEASONS[id].stage, async () => {
      const next =
        restore ??
        (home
          ? new Loft(this.profile, this.emit, back)
          : new Journey(id, this.profile, this.emit, fromStart, startAt))
      const View = dream
        ? (await import('../world/libraryView.js')).LibraryView
        : home
          ? LoftView
          : await this.course(id)
      this.view?.dispose()
      this.suspended = null
      this.cinema.update(null)
      this.stage = next
      this.stage.focusId = back
      this.view = new View(next, this.cat, this.quality, home && back >= 0)
      this.phase = 'play'
      this.follow.reset()
      this.resume()
      this.hud.begin(next)
      if (target) {
        const trail = trailFor(this.profile, id, target, next.level)
        if (trail) {
          this.hud.tracker.search.follow(next, trail)
          this.hud.push(trail.title, 'По следу · ' + trail.type, trail.icon)
        }
      }
      for (const id of this.pending) this.hud.event('badge', id)
      this.audio.play(
        dream ? 'loft' : home ? sleeve[next.deck.slot][0] : SEASONS[id].key,
        0.49,
        true,
        home && next.deck.cue >= 0,
      )
      this.show = null
      this.pending.length = 0
    })
  }
  async course(id) {
    const [{ CourseView }] = await Promise.all([
      import('../world/courseView.js'),
      preload(
        [
          SEASONS[id].key,
          ...(id === 1
            ? ['mural', 'faience']
            : id === 0
              ? ['baltic', 'orchard', 'grounds']
              : id === 2
                ? ['orchard', 'grounds', 'hikari']
                : ['kuura', 'spruce', 'joulu']),
        ],
        this.gl,
      ),
      id === 1 ? import('../art/idol.js').then((o) => o.preloadSculpture()) : null,
    ])
    return CourseView
  }
  async crash(id, mode) {
    if (this.phase !== 'result') {
      this.returnTo = this.phase
      this.suspended = mode === 'free' ? this.stage : null
    }
    this.audio.clip('clatter')
    return this.swap(id === 'all' ? 'Четыре сезона' : SEASONS[id].model, async () => {
      const { Smash } = await import('../world/smash.js')
      const walker = await Smash.init()
      this.view?.dispose()
      this.stage = null
      this.phase = 'smash'
      this.menu.hide()
      this.show = this.view = new Smash(
        this.cat,
        this.profile,
        this.emit,
        id,
        mode,
        this.quality,
        walker,
        this.fixed ? 7 : undefined,
      )
      this.hud.reset()
      this.input.mode = 'cinema'
    })
  }
  signal(name, arg) {
    this.audio.event(name, arg)
    this.hud.event(name, arg)
    if (name === 'postage') this.stampId = arg.index
    this.view?.event?.(name, arg)
    switch (name) {
      case 'badge':
        if (this.phase === 'smash') this.pending.push(arg)
        break
      case 'portal':
        this.chosen = arg
        this.open('portal')
        break
      case 'nightBook':
        this.action('library')
        break
      case 'dreamDone':
        this.pages = []
        this.open('dreamDone')
        break
      case 'journal':
        this.open('book')
        break
      case 'picture':
        this.open('easel')
        break
      case 'behind':
      case 'wakePage':
      case 'inlayFall':
      case 'outside':
      case 'reset':
        this.follow.reset()
        if (this.stage?.boss?.fighting) this.audio.play(SEASONS[this.stage.id].key)
        break
      case 'smash':
      case 'bossHit': {
        const strength =
          arg?.type === 'crusher'
            ? Math.max(0.09, 0.971 - 0.107 * Math.hypot(arg.x - this.stage.p.x, arg.z - this.stage.p.z))
            : 0.97
        this.follow.impact(strength)
        break
      }
      case 'hurt':
      case 'break':
        this.follow.impact(0.58)
        break
      case 'passage':
      case 'jam':
      case 'heavy':
        this.follow.impact(0.31)
        break
      case 'music':
        this.audio.play(arg.name, arg.fade, arg.loop, arg.record)
        break
      case 'finishRace':
        this.pages = []
        this.open('finishRace')
        break
      case 'bossIntro':
        this.audio.play('boss')
        break
      case 'done':
        this.cinema.update(null)
        this.result = arg
        this.phase = 'result'
        this.pages = []
        this.open('result')
        break
    }
  }
  step(dt) {
    if (this.busy) return
    this.input.pollPad()
    this.profile.step(dt)
    if (this.menu.open) {
      if (this.photo) return this.photo.tick(dt)
      const v = this.input.menu(dt)
      if (this.gallery && this.gallery.tick(dt, v, this.input.orbit(dt))) return
      this.menu.tick(v, dt)
      return
    }
    if (this.phase === 'smash') {
      const i = this.input.player(0)
      if (i.pause || i.back || i.dash) {
        this.pause()
        return
      }
      if (i.mute) this.audio.toggle()
      this.show.step(dt, i, this.input.orbit(dt))
      return
    }
    if (this.phase !== 'play') return
    this.acc = Math.min(this.acc + dt, 0.119)
    while (this.acc + 1e-8 >= DT) {
      this.acc -= DT
      const input = this.input.player(this.follow.relativeYaw)
      if (input.pause || input.back) {
        this.pause()
        break
      }
      if (input.photo) {
        this.open('photo')
        break
      }
      if (input.book) {
        if (this.stage.dream) this.action('library')
        else this.open(this.stage.sprint ? 'express' : 'book')
        break
      }
      if (input.mute) this.action('mute')
      if (!this.stage.sprint && (input.reset || input.next)) this.action('sense')
      if (input.center) {
        this.follow.yaw = this.follow.pitch = this.follow.zoom = 0
      }
      this.stage.step(DT, input)
      if (this.stage.ended) {
        this.travel(-1)
        break
      }
      if (this.menu.open) break
    }
  }
  draw(dt) {
    const gl = this.gl,
      view = this.view
    if (!view) return
    if (this.photo) return this.photo.render(gl)
    if (this.gallery) return this.gallery.render(gl, this.aspect)
    this.cat.wardrobe.wear(this.phase === 'title' ? '' : this.profile.data.outfit)
    if (this.phase === 'title') {
      view.step(dt, this.settings.motion)
    } else if (this.phase === 'play') {
      if (!this.menu.open || this.follow.cut) {
        this.follow.step(this.stage, dt, this.input.orbit(dt), this.settings.motion, this.settings.invert)
        view.step(dt, this.follow.camera)
        this.follow.camera.updateMatrixWorld()
        this.audio.local.step(this.stage, this.follow.camera)
        this.hud.step(dt, this.stage, this.follow.camera)
      }
    }
    this.cinema.update(this.phase === 'smash' && !this.menu.open ? this.show : null)
    if (view.render) view.render(gl)
    else if (this.phase === 'play' && this.quality === 'high') {
      this.lens ??= new TravelLens(gl)
      this.lens.render(gl, view.scene, this.follow, this.stage.id)
    } else gl.render(view.scene, view.camera ?? this.follow.camera)
  }
  frame(ms) {
    const time = this.prev ? (ms - this.prev) * 0.001 : 0.016
    this.prev = ms
    if (document.hidden || this.busy) return
    const dt = Math.max(0.00001, Math.min(0.092, time))
    this.step(dt)
    if (this.busy) return
    // Keep polling menus and controllers. A still background only needs
    // drawing once on entry, settings change, resize or context restore.
    const still = this.menu.open && this.menu.page !== 'title' && !this.gallery && !this.photo
    if (still && !this.redraw) return
    this.draw(dt)
    this.redraw = false
    if (this.settings.quality === 'auto' && this.phase === 'play' && !this.menu.open && time > 0) {
      this.sampling += Math.min(0.134, time)
      this.advance++
      if (this.sampling > 3.9) {
        const fps = this.advance / this.sampling
        this.sampling = this.advance = 0
        const scale = this.adaptive
        if (fps < 42) this.adaptive = Math.max(0.62, this.adaptive - 0.135)
        else if (fps >= 58) this.adaptive = Math.min(1, this.adaptive + 0.064)
        if (this.adaptive !== scale) this.resize()
      }
    }
  }
}
