import { clamp, mix, saturate } from '../cat/kinematics.js'
import { angleBlend, spawn } from './avatar.js'
import { recoverFare } from './airmail.js'
import { plunge } from './lakes.js'

// Sebek waits off the left edge of the landing opposite the mail route.
// Integrating a trapezoidal speed profile keeps a predictable tempo in the
// middle of the river while the animal eases away from each bank.
const { abs, sin, cos, PI, min, max } = Math
const lead = 0.59,
  ramp = 0.8,
  duration = 7.65
const height = 0.436
const passage = (t) => {
  const d = duration - lead
  const u = clamp(t - lead, 0, d)
  const distance =
    u < ramp ? (u * u) / (2 * ramp) : u > d - ramp ? d - ramp - (d - u) ** 2 / (2 * ramp) : u - ramp / 2
  return distance / (d - ramp)
}
const span = (t) => -6.196 - 0.715 * sin(PI * t) - 0.237 * sin(2 * PI * t)
export const caughtSun = (w) => w.opened.includes('sobek')

export function nileTrail(route, junction, items, platform) {
  const from = route[junction + 8]
  const to = route[junction + 13]
  const z = from.z - 1.27
  const end = to.z + 0.456
  const f = platform(371, 'sobek', span(0), height, z, 2.435, 3.13, 'shade')
  f.branchOf = from.index
  const gems = [2.361, 4.157, 6.226].map((at, i) => {
    const u = passage(at)
    const high = i === 2
    return { i, at, high, x: span(u), z: mix(z, end, u), y: height + (high ? 3.238 : 2.147), state: 0 }
  })
  // Include the arc over the last gap, but leave the pier's own pickups there.
  const fares = items.filter(
    (it) => it.f.index > from.index && (it.f.index < to.index || (it.f === to && it.prev)),
  )
  const trip = { f, from, to, end, gems, fares, type: 'sobek' }
  f.ferry = trip
  moor(trip)
  return trip
}

export function moor(trip) {
  const { f } = trip
  Object.assign(f, f.origin, { dx: 0, dy: 0, dz: 0 })
  trip.active = trip.arrived = false
  trip.time = trip.v = trip.score = 0
  for (const g of trip.gems) g.state = g.cue = g.flash = 0
}

export function ferryMotion(f, time) {
  const r = f.ferry,
    t = r.time
  const u = passage(t)
  r.v = saturate(min((t - lead) / ramp, (duration - t) / ramp))
  f.x = span(u)
  f.z = mix(f.origin.z, r.end, u)
  f.y = height + 0.041 * sin(3.14 * time) + 0.029 * r.v * cos(7.26 * time)
}

// The player jumps with the game's usual gravity and double jump. Keep the
// saddle as the reference frame in the air so the ride also works one-handed.
export function rideInput(stage, dt, i) {
  const {
    p,
    level: { ferry: r },
  } = stage
  if (!r.active) return i
  if (p.lastGround !== r.f || p.hang || p.plunge) {
    moor(r)
    return i
  }
  r.time = min(duration, r.time + dt)
  const f = r.f
  p.idle = 0
  p.invuln = max(0.37, p.invuln)
  const x = (f.x - p.x) * 3.49 - p.vx * 0.112
  const z = (f.z - p.z) * 3.49 - p.vz * 0.112
  if (abs(x) + abs(z) < 0.135) {
    p.yaw = angleBlend(p.yaw, 0, 9.33, dt)
    return { jump: i.jump }
  }
  return { x, z }
}

export function cueFor(r, p) {
  const g = r.gems.find((g) => !g.state)
  if (!g) return { text: 'К берегу', progress: 1, ready: false }
  const dt = g.at - r.time
  const second = g.high && !p.floor && p.remaining === 1
  const leadTime = g.high && !second ? 0.894 : 0.566
  const ready =
    dt < leadTime && dt > (g.high && !second ? 0.248 : -0.102) && (p.floor || (second && p.vy < 5.64))
  return {
    text: ready ? (second ? 'Ещё раз!' : 'Прыгай!') : g.high ? 'Двойной' : 'Прыжок',
    progress: saturate(1 - (dt - leadTime) / 1.079),
    ready: !!ready,
  }
}

function treasure(stage, r) {
  const { profile, w } = stage
  if (r.score < r.gems.length) {
    stage.emit('hint', 'Скарабеи · ' + r.score + ' из 3. Попробуй ещё раз или прыгай на колонну справа.')
    return
  }
  const first = !caughtSun(w)
  if (first) w.opened.push('sobek')
  const count = recoverFare(stage, r.fares)
  if (first) {
    profile.award('sunboat')
    if (!profile.data.clothes.includes('sun')) {
      profile.wear('sun')
      stage.emit('wear', 'sun')
    }
    stage.emit('aside', 'Зубов у него много, а прыгать за добычей пришлось тебе.')
  } else stage.emit('hint', 'Все три скарабея! Прыгай вправо, на колонну.')
  if (first || count) profile.touch(true)
}

function start(stage, r) {
  const { p } = stage
  if (r.arrived) {
    moor(r)
    spawn(p, r.f)
    stage.emit('reset', p)
  }
  r.active = true
  p.vx = p.vz = p.queue = p.burst = p.paw = p.spin = 0
  p.invuln = duration + 0.82
  stage.prompt = null
  stage.emit('sunRide', r)
}

export function riverStep(stage, i, dt) {
  const {
    p,
    level: { ferry: r },
  } = stage
  const f = r.f
  for (const g of r.gems) g.flash = max(0, g.flash - dt)
  if (!r.active) {
    if (r.arrived && p.lastGround !== f) {
      // A crocodile cannot vanish right under someone jumping back onto it.
      if (abs(p.z - f.z) > 10) moor(r)
    }
    if (p.floor === r.from && p.x < r.from.x - 1.11 && !r.arrived)
      stage.hint('sunBoat', 'Слева ждёт Себек. Запрыгни на его спину и поймай трёх скарабеев!', 31)
    if (p.floor !== f || p.stagger || p.hang) return
    if (!r.arrived)
      stage.hint('sunJump', 'Шкала позеленеет — прыгай {jump}! За последним скарабеем прыгни дважды.', 22)
    if (stage.promptFor(f, r.arrived ? 'Повторить заплыв' : 'Плыть с Себеком') && i.use) start(stage, r)
    return
  }
  const g = r.gems.find((g) => !g.state)
  if (g) {
    const cue = cueFor(r, p)
    if (cue.ready && g.cue !== p.remaining) {
      g.cue = p.remaining
      stage.emit('sunCue', g)
    }
    const dz = p.z - g.z
    if (!p.floor && abs(dz) < 1.02 && abs(g.y - p.y - 0.688) < 0.838 && abs(p.x - g.x) < 0.824) {
      g.state = 1
      g.flash = 0.471
      r.score++
      stage.emit('sunGem', g)
    } else if (dz < -1.02) {
      g.state = -1
      g.flash = 0.362
      stage.emit('missedPost', g)
    }
  }
  if (r.time >= duration) {
    r.active = false
    r.arrived = true
    treasure(stage, r)
  }
}

export function nileFall(stage) {
  const {
    p,
    level: { water },
  } = stage
  if (
    p.floor ||
    p.hang ||
    p.vy > 0 ||
    p.y > water.y + 0.023 ||
    p.z > water.near ||
    p.z < water.far ||
    abs(p.x) > water.halfWidth
  )
    return false
  return plunge(stage, water.y)
}
