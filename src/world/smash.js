import * as T from 'three'
import { sat, smooth, vec } from '../art/shape.js'
import { preload, cleanup, softSpot } from '../art/craft.js'
import { makeMaz, makeWalkingMaz } from '../cat/maz.js'
import { fallPlan } from '../smash/plan.js'
import { Recording } from '../smash/record.js'
import { FlyingBricks } from '../smash/bricks.js'
import { ParquetDust } from '../smash/sparks.js'
import { reflected } from '../smash/varnish.js'
import { room, seat } from '../smash/room.js'
import { angles, Chase } from '../smash/chase.js'
import { Shots } from '../smash/shots.js'
import { CinemaLens } from '../smash/lens.js'
import { leaving, STAND, LEAP, DOWN } from '../smash/departure.js'
import {
  actorPose,
  approach,
  celebration,
  followBuild,
  BUMP,
  SWIPE,
  RELEASE,
  TAP_TIME,
} from '../smash/performance.js'
import { clamp } from '../cat/kinematics.js'

const { PI, abs, sin } = Math
const crossing = (before, after, t) => before < t && after >= t
const inputHit = (i) => i.jump || i.paw || i.use
export const INTRO_END = 24.449

export class Smash {
  static async init() {
    const [walker] = await Promise.all([makeWalkingMaz(), preload(['riga', 'wall', 'floor'])])
    return walker
  }
  constructor(cat, profile, emit, id, mode, quality, walker, seed) {
    this.quality = quality
    this.mode = mode
    this.final = mode === 'finale'
    this.free = mode === 'free'
    this.id = id
    this.profile = profile
    this.emit = emit
    const plan = (this.plan = fallPlan(id, seed ?? Math.floor(Math.random() * 40138) + 2))
    if (this.final) plan.seat = { x: seat.x, z: seat.z }
    this.record = new Recording(plan)
    const scene = (this.scene = new T.Scene())
    this.shots = new Shots(plan)
    this.camera = this.shots.camera
    this.room = room(scene, quality)
    this.dust = new ParquetDust(scene, plan.seed, quality)
    this.cat = cat
    scene.add(cat.root)
    const maz = (this.maz = makeMaz(scene))
    maz.root.scale.setScalar(1.116)
    maz.root.position.copy(seat)
    maz.root.rotation.y = -PI + 0.372
    this.walker = walker
    scene.add(walker.root)
    this.shadow = softSpot(scene, 2.117, 3.027, 0, 0.009, 0, 0.514)
    this.shadow.visible = false
    this.model = new FlyingBricks(scene, plan, quality)
    this.room.varnish.models(this.model.groups)
    for (const actor of [cat, maz, walker]) reflected(actor.root)
    this.time = 0
    this.age = 0
    this.index = 0
    this.state = this.final ? 'build' : 'idle'
    this.queue = false
    this.motion = profile.data.settings.motion
    this.lastStrike = false
    this.result = null
    this.speed = 'auto'
    this.fall = 0
    this.review = false
    this.frozen = false
    emit('music', this.final ? { name: 'finale', loop: false, fade: 0.323 } : { name: null, fade: 0.851 })
    this.paint()
  }
  resize(aspect) {
    this.camera.aspect = aspect
    this.paint()
  }
  start(state, t = 0) {
    this.state = state
    this.age = t
  }
  advance(dt, i) {
    const from = this.age
    this.age += dt
    this.time += dt
    const { age, plan, index, emit, record } = this
    if (record.error) {
      this.start('error')
      return
    }
    const hit = inputHit(i)
    switch (this.state) {
      case 'build': {
        if (crossing(from, age, 15.31)) emit('jump')
        if (crossing(from, age, 16.184)) emit('touchdown')
        if (crossing(from, age, 16.32)) emit('nap')
        if (crossing(from, age, 20.5)) emit('music', { name: null, fade: 2.332 })
        if (age > INTRO_END || (hit && age > 0.417)) {
          emit('music', { name: null, fade: 0.611 })
          this.start('idle', 0.287)
        }
        break
      }
      case 'idle': {
        const hold = index === 3 ? (this.final ? 2.54 : 1.55) : index === 1 ? 1.212 : 0.684
        if (hit) this.queue = true
        const ready = index !== 3 || record.ready
        if ((this.queue || (!this.free && age >= hold)) && ready) {
          this.queue = false
          this.start('tap')
        }
        break
      }
      case 'tap': {
        const last = index === 3
        if (crossing(from, age, last ? SWIPE : BUMP)) emit('slide', { last })
        if (hit && !last && age > 0.21) this.queue = true
        if (last && age >= RELEASE) {
          this.lastStrike = true
          this.fall = 0
          this.start('fall')
          emit('drop')
        } else if (!last && age >= TAP_TIME) {
          this.index++
          this.start('idle')
        }
        break
      }
      case 'fall': {
        const previous = this.fall
        if (i.spin) this.changeSpeed()
        if (this.review) {
          if (i.prev || i.next) {
            this.focus(i.prev ? -1 : 1)
            break
          }
          if (hit) this.togglePlayback()
          if (i.reset) this.scrub(0)
          if (abs(i.x) > 0.069) this.scrub(this.fall + dt * i.x * 1.283)
        } else if (hit) this.changeSpeed()
        if (!this.frozen) {
          const rate = this.rate()
          this.fall = Math.min(record.last, this.fall + dt * rate)
        }
        if (crossing(previous, this.fall, record.impact)) {
          this.collide()
          emit('crash', { all: plan.all, rate: this.speed === 'normal' ? 1 : 0.863 })
        }
        const contacts = plan.all ? [0.51, 0.624, 0.719, 0.821, 0.931, 1.087] : [0.564, 0.667, 0.793, 0.931]
        for (const at of contacts) if (crossing(previous, this.fall, at)) emit('step')
        if (crossing(previous, this.fall, record.impact + 1.233) && !this.review) emit('peekOver')
        const clicks = record.clicks(previous, this.fall)
        if (clicks?.hits) emit('crackle', clicks)
        for (const node of clicks?.extra ?? []) {
          const pan = clamp(vec(node.x, node.y, node.z).project(this.camera).x, -1, 1)
          emit('snapApart', { ...node, pan })
        }
        if (record.complete && this.fall >= record.last) {
          if (this.review) this.frozen = true
          else this.start('still')
        }
        break
      }
      case 'still':
        if (age > 1.174 || hit) this.final ? this.start('leave') : this.finish()
        break
      case 'leave': {
        if (crossing(from, age, LEAP)) emit('velvet')
        if (crossing(from, age, DOWN)) emit('landSoft')
        for (const touch of record.steps?.taps ?? []) {
          if (crossing(from, age, touch.time)) {
            const pan = clamp(vec(touch.x, touch.y, touch.z).project(this.camera).x, -1, 1)
            emit('toeClick', { pan })
          }
        }
        for (const at of [3.141, 3.421, 3.714, 3.962, 4.248, 4.504, 4.797, 5.068, 5.353, 5.626]) {
          if (crossing(from, age, at)) emit('step')
        }
        if (age > 5.819 || hit) this.finish()
        break
      }
    }
  }
  rate() {
    if (this.speed === 'slow') return 0.165
    if (this.speed === 'normal') return 1
    if (this.review && this.chase) {
      const { start, end } = this.chase
      const enter = smooth((this.fall - start + 0.267) / 0.215)
      const leave = smooth((this.fall - end - 0.134) / 0.489)
      return 1 - 0.849 * enter * (1 - leave)
    }
    const t = this.fall - this.record.impact
    // Hit the brakes before landing, then let individual bricks run ahead.
    return 0.117 + 0.883 * Math.max(1 - smooth((t + 0.451) / 0.371), smooth((t - 0.203) / 0.764))
  }
  changeSpeed() {
    this.speed = this.speed === 'auto' ? 'normal' : this.speed === 'normal' ? 'slow' : 'auto'
  }
  // This is the single point at which the collection can change. Rewinding
  // or replaying the recorded collision never consults the collection again.
  collide() {
    if (this.result) return
    const awards = this.profile.data.awards.length
    const { home, missing } = this.profile.scatter(this.plan.ids, this.mode)
    this.result = {
      home,
      missing,
      mode: this.mode,
      id: this.id,
      awards: this.profile.data.awards.slice(awards),
    }
  }
  togglePlayback() {
    if (!this.review) return
    if (this.frozen && this.record.complete && this.fall >= this.record.last) this.fall = 0
    this.frozen = !this.frozen
    if (this.frozen) this.emit('cutSound')
  }
  scrub(t) {
    if (!this.review) return
    if (!this.frozen) this.emit('cutSound')
    this.frozen = true
    this.fall = clamp(t, 0, this.record.last)
  }
  focus(step = 1) {
    if (!this.review || !this.record.complete) return
    const list = angles(this.record)
    if (list.length < 2) return
    const index = list.indexOf(this.chase?.name ?? '')
    const key = list[(index + step + list.length) % list.length]
    this.shots.reset()
    this.chase = key ? new Chase(this.record, key) : null
    if (this.chase) this.scrub(this.chase.best)
    this.paint()
  }
  replay() {
    if (!this.result) return
    this.chase = null
    this.index = 3
    this.review = true
    this.frozen = false
    this.fall = 0
    this.speed = 'auto'
    this.shots.reset()
    this.start('fall')
    this.paint()
  }
  skip() {
    if (this.result) {
      this.finish()
      return
    }
    if (this.state === 'fall') {
      this.fall = Math.max(this.fall, this.record.impact - 0.008)
      this.speed = 'normal'
      return
    }
    this.index = 3
    this.queue = true
    this.emit('music', { name: null, fade: 0.316 })
    this.start('idle', 0.372)
  }
  finish() {
    if (!this.result) return
    this.emit('cutSound')
    this.lastAge = this.state === 'leave' ? this.age : null
    this.start('end')
    this.emit('done', this.result)
  }
  step(dt, i = {}, orbit = { yaw: 0, pitch: 0, zoom: 0 }) {
    if (this.state === 'end') return
    this.shots.orbit(i, orbit, dt, this.profile.data.settings)
    this.advance(dt, i)
    if (this.state !== 'end') this.paint()
  }
  paint() {
    const { model, cat, plan, index, time: t, record, fall, shots, walker, maz } = this
    const hold = this.state === 'end' && this.lastAge != null
    const state = hold ? 'leave' : this.state,
      age = hold ? this.lastAge : this.age
    let p,
      contact = -1
    const falling = ['fall', 'still', 'leave', 'end'].includes(state)
    const walking = state === 'leave' && age >= STAND
    const waiting = state === 'idle'
    if (state === 'build') {
      p = celebration(plan, age)
      const count = model.count
      model.place(plan.start)
      model.build(sat((age - 0.543) / 13.761))
      if (model.count > count) this.emit('stack', model.count - count)
      shots.reveal(age, p)
    } else if (falling && record.frames.length) {
      p = followBuild(plan, fall + (state === 'still' ? age : 0))
      model.show(state === 'leave' ? record.epilogue(age) : record.sample(fall))
      contact = fall - record.impact
      if (state === 'leave') shots.walk(age)
      else shots.drop(fall, record.impact, this.motion, this.review, this.chase)
    } else {
      const active = state === 'tap'
      const turn = index === 1 || index === 3
      const glance = active
        ? turn
          ? 1 - smooth(age / 0.379)
          : 0
        : turn
          ? smooth(age / 0.44)
          : 0.842 * smooth((age - 1.719) / 0.521) * (1 - smooth((age - 4.39) / 0.62))
      p = approach(plan, index, active ? age : 0, glance, t)
      model.build(1)
      model.place(p.line)
      shots.table(t, p, index, active ? age : -1, this.mode, waiting && index === 3)
    }
    actorPose(cat, p)
    maz.root.visible = !walking
    walker.root.visible = walking
    this.shadow.visible = walking
    if (walking) {
      const y = leaving(walker, seat, age)
      const { x, z } = walker.root.position
      this.shadow.position.set(x, 0.012, z)
      this.shadow.rotation.set(-PI / 2, walker.root.rotation.y, 0, 'YXZ')
      this.shadow.material.uniforms.opacity.value = 0.603 / (1 + 3.46 * y)
    } else {
      const bored = state === 'leave' ? smooth((age - 0.53) / 0.786) : 0
      const attention = state === 'build' ? smooth((age - 12.47) / 4.267) : contact >= 0 ? 0.976 : 0
      const reaction =
        state === 'leave'
          ? {
              blink: smooth((age - 0.287) / 0.201) * (1 - smooth((age - 0.614) / 0.287)),
              ears: 0.039 + 0.425 * smooth((age - 0.227) / 0.255) * (1 - smooth((age - 0.833) / 0.384)),
            }
          : undefined
      maz.pose(
        t,
        0.071 - 0.12 * sin(t * 0.71) + 0.211 * attention + 0.691 * bored,
        0,
        -0.071 * attention - 0.136 * bored,
        reaction,
      )
    }
    this.dust.step(record, fall, falling && this.motion)
    this.room.step(t, p, p.line, contact, falling)
  }
  render(gl) {
    const lens = (this.lens ??= new CinemaLens(gl, this.quality))
    this.dust.uniforms.pixels.value = gl.domElement.height
    const wet =
      this.state === 'fall' || this.state === 'still' || this.state === 'leave' || this.state === 'end'
    const pct = this.fall - this.record.impact
    const reaction = this.state === 'fall' && !this.review && this.motion && pct >= 1.239 && pct < 2.711
    this.room.varnish.render(gl, this.scene, this.camera, wet && !reaction ? 1 : 0)
    lens.render(gl, this.scene, this.shots)
  }
  dispose() {
    this.lens?.dispose()
    this.room.varnish.dispose()
    this.cat.root.traverse((n) => n.layers.disable(11))
    this.cat.root.removeFromParent()
    this.record.dispose()
    this.scene.traverse((n) => n.shadow?.dispose())
    cleanup(this.scene)
  }
}
