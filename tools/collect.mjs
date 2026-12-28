import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { planar } from '../src/play/avatar.js'
import { Pilot, steer, destination } from './traverse.mjs'

const { abs, min, max, hypot, sign } = Math
const clip = (x, l) => max(-l, min(l, x))
const launch = (f) => f.tags.includes('wind') || f.tags.includes('swing')
const side = (f) => f.branchOf !== undefined
const fmt = (n) => n.toFixed(2)
const details = (it) => [it.f.index, it.kind ?? it.type, fmt(it.u), fmt(it.v)].join('/')

export class Collector extends Pilot {
  constructor(run, trace) {
    super(run, trace)
    this.current = -1
    this.goals = []
    this.times = []
  }
  arrive(f) {
    const { p, level, time } = this.run
    if (this.trace) console.log(fmt(time), 'Reached', f.index, f.kind, fmt(p.x - f.x), fmt(p.z - f.z))
    this.current = f.index
    this.start = time
    this.branch = level.sides.find((b) => b.branchOf === f.index)
    this.goals = this.targets(f)
    this.jumpTo = null
    this.times.push([this.current, time])
  }
  targets(f) {
    const { level } = this.run
    return [
      ...level.items.filter((it) => it.f === f && it.kind !== 'arc' && !it.collected),
      ...level.markers.filter((m) => m.f === f && ['chair', 'clothing'].includes(m.type) && !m.gone),
    ].sort((a, b) => b.v - a.v)
  }
  fly(next) {
    const { p } = this.run
    const f = p.lastGround
    const i = steer(p, next.x, next.z)
    const sideways = side(f) || side(next)
    const gap = sideways ? abs(p.x - next.x) - next.w / 2 : p.z - next.z - next.d / 2
    if (p.remaining === 1 && p.vy < 0.31 && p.vy > -0.55 && (p.y < next.y + 0.88 || gap > 1.41) && !p.boost)
      i.jump = true
    return i
  }
  branchJump(f, next) {
    const { p } = this.run
    const s = sign(next.x - f.x)
    const fromEdge = f.w / 2 - (p.x - f.x) * s
    const i = steer(p, p.x + 3 * s, f.z + 0.33)
    const onIce = f.tags.includes('ice')
    if (onIce) i.z = clip((f.z + 0.33 - p.z) * 2 - p.vz * 0.55, 1)
    if (fromEdge < 0.51) i.jump = true
    return i
  }
  cross(f, next) {
    const { p } = this.run
    if (side(f) || side(next)) return this.branchJump(f, next)
    if (f.tags.includes('train') && f.ride < 0.99) return steer(p, f.x, f.z)
    if (launch(f)) return steer(p, f.x, f.z - 1)
    const edge = p.z - (f.z - f.d / 2)
    const target = f.x + clip((next.x - f.x) * 0.5, f.radial ? 0.39 : f.w / 2 - 0.75)
    const i = steer(p, target, p.z - 3)
    if (edge < 0.72 && abs(next.x - p.x) < 3.57) i.jump = true
    else if (edge < 1.38 && abs(next.x - p.x) >= 3.57) i.z = 0
    return i
  }
  getInput() {
    const { p, level, boss: b, time } = this.run
    const f = p.lastGround
    if (this.current !== f.index) this.arrive(f)
    if (f === level.last) return this.fight()
    const r = level.ferry
    const boat = r && !this.run.sprint && !this.run.profile.data.clothes.includes('sun') && f === r.from
    if (r?.active) {
      const gem = r.gems.find((g) => !g.state)
      if (!gem) return {}
      const gap = p.z - gem.z
      return {
        jump: p.floor ? gap < (gem.high ? 3.88 : 2.14) : gem.high && p.remaining === 1 && p.vy <= 0.21,
      }
    }
    if (f === r?.f && !r.arrived && p.floor) return { use: true }
    const cut = this.branch
    const detour = cut && this.targets(cut).length
    const next = boat
      ? r.f
      : f === r?.f
        ? r.to
        : side(f)
          ? level.route[f.branchOf]
          : detour
            ? cut
            : level.route[f.index + 1]
    if (!next) return {}
    const temp = time - this.start
    let i = {}
    const hit = level.foes.some((e) => !e.dead && planar(e, p) < 2.78)
    const box = this.goals.some((it) => it.kind === 'crate' && !it.collected && planar(it, p) < 2.15)
    const target = this.goals.find((it) => !it.collected && !it.gone)
    const duck = this.run.flock?.ducks.find((d) => d.f === f && !d.slot)
    if (!p.floor) {
      i = this.fly(this.jumpTo || next)
    } else if (duck && !this.run.profile.data.clothes.includes('sailor')) {
      i = steer(p, duck.x + 0.667, duck.z + 0.34)
      i.use = this.run.prompt?.m === duck
    } else if (target && !launch(f) && !f.tags.includes('sink') && temp < 4) {
      i = steer(p, target.x, target.z)
      if (f.tags.includes('ice')) {
        i.x = clip((target.x - p.x) * 2.8 - p.vx * 0.57, 1)
        i.z = clip((target.z - p.z) * 2.8 - p.vz * 0.57, 1)
      }
    } else if (f.locked) {
      const g = destination(f.gate)
      i = steer(p, g.x, g.z)
      if (planar(g, p) < 2 && time > this.nextUse) {
        this.nextUse = time + 0.21
        i.use = true
      }
    } else {
      i = this.cross(f, next)
      if (i.jump) this.jumpTo = next
    }
    if (
      !p.attackCD &&
      (hit ||
        box ||
        launch(f) ||
        f.tags.some((k) => ['slide', 'sink', 'ice', 'sled'].includes(k)) ||
        !p.floor)
    )
      i.spin = true
    return i
  }
}
export function collect(
  id,
  { trace = false, fps = 120, offset = 0, limit = 185, profile, fromStart = true } = {},
) {
  const data = profile ?? new Collection({ setItem() {} })
  const events = []
  const run = new Journey(
    id,
    data,
    (tag, arg) => {
      if (
        [
          'reset',
          'hurt',
          'grip',
          'bossIntro',
          'bossHit',
          'victory',
          'solve',
          'mural',
          'wear',
          'chair',
          'splash',
          'swing',
          'wind',
        ].includes(tag)
      ) {
        events.push([tag, run.time, run.p.lastGround.index])
        if (trace) console.log('  ', tag, fmt(run.time), run.p.lastGround.index)
      }
    },
    fromStart,
  )
  const pilot = new Collector(run, trace)
  const partial = run.level.items.filter((a) => !a.collected)
  const p = run.p
  while (run.time < limit && !run.ended) {
    const i = run.time < offset ? {} : pilot.getInput()
    run.step(1 / fps, i)
    if (trace)
      for (const it of partial) {
        if (it.collected || planar(it, p) > 4) continue
        const d = planar(it, p),
          y = p.y + 0.69 - it.y,
          r = hypot(d, y)
        if (!it.best || it.best > r) {
          it.best = r
          it.closest = [fmt(d), fmt(y), fmt(p.spin), fmt(run.time)]
        }
      }
    if (!run.boss.fighting && !run.ending && run.time - pilot.start > 13) break
  }
  const missed = run.level.items.filter((a) => !a.collected)
  const extras = run.level.markers.filter((a) => ['chair', 'clothing'].includes(a.type) && !a.gone)
  return { run, data, pilot, events, missed, extras }
}
if (import.meta.main)
  for (const id of process.argv.length > 2 ? process.argv.slice(2).map(Number) : [0, 1, 2, 3]) {
    const { run, data, pilot, events, missed, extras } = collect(id, {
      trace: !!process.env.TRACE,
      offset: +process.env.OFFSET || 0,
    })
    console.log(
      run.level.site.place,
      run.ended ? 'OK' : 'STOP',
      fmt(run.time),
      'last',
      pilot.current,
      'hp',
      run.boss.hp,
      'falls',
      data.data.stats.falls,
      'pieces',
      data.total,
      'rescues',
      events.filter((e) => e[0] === 'grip').length,
      'life',
      data.data.lives,
      data.data.awards,
    )
    if (!run.ended) console.log('events', events.slice(-9), 'location', run.p.x, run.p.y, run.p.z)
    console.log(
      'missed',
      missed.length,
      extras.length,
      missed.map(details).join(' '),
      extras.map(details).join(' '),
    )
    if (process.env.TRACE) for (const it of missed) console.log(details(it), it.closest ?? '')
  }
