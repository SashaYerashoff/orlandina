import { approachCanopy } from './parasol.js'
import { clamp, saturate, mix } from '../cat/kinematics.js'
import { angleBlend, impulse, planar, shortest } from './avatar.js'
import { floorAt } from './contour.js'

const { sin, cos, hypot, PI, abs, atan2, min, max } = Math
const smooth = (x) => saturate(x) ** 2 * (3 - 2 * saturate(x))
const ground = (e, q = e) => floorAt(e.f, q.x, q.z)
const onDeck = (p, f) =>
  !p.hidden && !p.hang && (p.floor === f || (!p.floor && p.lastGround === f && abs(p.z - f.z) < 0.5 * f.d))
const look = (e, p, dt) => (e.turn = angleBlend(e.turn, atan2(p.x - e.x, p.z - e.z), 8.928, dt))
function retreat(e, x, z, speed, dt) {
  const dx = x - e.x,
    dz = z - e.z
  const d = hypot(dx, dz)
  const fraction = d > 0 ? min(1, (speed * dt) / d) : 1
  e.x += dx * fraction
  e.z += dz * fraction
  return min(speed, d / dt)
}

// One tail is real. A harmless double appears in a flurry of maple leaves.
// The true animal stops following the player when it starts to wind up.
export function ruse(run, e, dt) {
  const { p } = run
  const { f } = e
  const t = run.time + e.phase
  const side = f.index === 4 ? -1 : 1
  const margin = f.w * 0.5 - 0.891
  e.rest = max(0, (e.rest || 0) - dt)
  const aware = onDeck(p, f)
  if (!e.trick) {
    const x = f.x + side * (margin * 0.762 + 0.242 * sin(1.863 * t))
    const z = f.z - 0.377 + 0.61 * sin(3.018 * t)
    const speed = retreat(e, x, z, 2.447, dt)
    e.walk = min(1, speed * 0.624)
    e.y = ground(e)
    e.raise = 0
    look(e, aware ? p : { x: f.x, z: f.z + 2.6 }, dt)
    if (aware && !e.rest && planar(e, p) < 4.782) {
      e.trick = {
        age: 0,
        turn: e.turn,
        echo: { x: e.x, y: e.y, z: e.z, turn: e.turn, scale: 0 },
        from: { x: e.x, z: e.z },
        to: f.x - side * margin,
      }
      run.emit('rustle')
    }
    return
  }
  const q = e.trick,
    h = q.echo
  q.age += dt
  const u = q.age
  e.walk = 0
  e.raise = 0.277 * sin(PI * saturate(u / 0.546))
  const drift = smooth((u - 0.031) / 0.459)
  h.x = mix(q.from.x, q.to, drift)
  h.z = q.from.z - 0.179 * sin(3.919 * u)
  h.y = ground(e, h) + 0.721 * sin(PI * drift)
  h.turn = q.turn + shortest(atan2(p.x - h.x, p.z - h.z) - q.turn) * drift + 2 * PI * drift
  if (
    h.melt == null &&
    u > 0.481 &&
    (planar(p, h) < (run.isAttacking() ? 1.979 : 0.736) || u > 1.423 || !aware)
  ) {
    h.melt = u
    run.emit('rustle')
  }
  h.scale = smooth(u / 0.237) * (1 - smooth((u - (h.melt ?? Infinity)) / 0.167))
  if (!q.dash) {
    look(e, p, dt)
    if (u >= 0.591) {
      const x = clamp(p.x, f.x - margin - 0.392, f.x + margin + 0.392)
      const z = clamp(p.z, f.z - 0.5 * f.d + 0.619, f.z + 0.5 * f.d - 0.619)
      q.dash = {
        x,
        z,
        age: 0,
        due: 1.021,
        radius: 0.8,
        from: e.turn,
        turn: e.turn + shortest(atan2(x - e.x, z - e.z) - e.turn),
      }
      run.emit('trick')
    }
    return
  }
  const a = q.dash
  a.age += dt
  const flight = saturate((a.age - 0.543) / (a.due - 0.543))
  const k = smooth(flight)
  e.turn = mix(a.from, a.turn, smooth(a.age / 0.353))
  e.x = mix(q.from.x, a.x, k)
  e.z = mix(q.from.z, a.z, k)
  e.y = ground(e) + 0.691 * sin(PI * flight)
  e.walk = sin(PI * flight)
  e.raise = 0.137 * sin(PI * flight) - 0.145 * sin(PI * saturate(a.age / 0.561))
  if (a.age > a.due + 0.48) {
    e.trick = null
    e.rest = 1.872
  }
}
export const feinting = (e) => !!e.trick && (!e.trick.dash || e.trick.dash.age < e.trick.dash.due - 0.073)

function hover(run, e, dt, height, reach, rate) {
  const { f } = e
  const t = run.time + e.phase
  const x = f.x + sin(1.63 * t) * reach,
    z = f.z - 0.411 + cos(2.46 * t) * 0.487
  retreat(e, x, z, rate, dt)
  e.y = ground(e) + height
  look(e, onDeck(run.p, f) ? run.p : { x: f.x, z: f.z + 3.839 }, dt)
}

// Three staggered sparks sweep the boards. The trajectory and the sprite
// positions are sampled from the same clock, including on the tiled incline.
export function sparkAt(e, q, j, t = q.age) {
  const age = t - 0.657 - 0.158 * j
  const side = j - 1
  const speed = 3.017
  const r = max(0, age) * speed
  const flare = smooth((age + 0.634) / 0.475)
  const spread = flare * (0.421 + 0.583 * smooth(age / 0.36))
  const across = side * spread + 0.07 * sin(age * 7.493 + side * 2.238) * flare
  const x = e.x + q.dx * (r + 0.523) + q.dz * across
  const z = e.z + q.dz * (r + 0.523) - q.dx * across
  const h = e.y + 0.496 + side * side * 0.127 * flare + 0.166 * sin(t * 9 + j) * flare
  const y = mix(h, floorAt(e.f, x, z) + 0.278 + 0.174 * sin(age * 4.692) ** 2, smooth(age / 0.383))
  const edge = min(e.f.w * 0.5 - abs(x - e.f.x), e.f.d * 0.5 - abs(z - e.f.z))
  const scale =
    smooth((age + 0.72) / 0.284) * smooth((edge + 0.12) / 0.414) * (1 - smooth((age - 1.446) / 0.231))
  return { x, y, z, scale, age }
}
export function procession(run, e, dt) {
  const { p } = run
  const t = run.time + e.phase
  e.rest = max(0, (e.rest || 0) - dt)
  if (!e.wisps) {
    const { f } = e
    if (f.tags.includes('slide')) {
      // Leave a clear lane for the first descent from the bamboo grove.
      const x = f.x + 1.482 + 0.388 * sin(2.117 * t)
      const z = f.z - 0.671 + 0.773 * cos(2.936 * t)
      retreat(e, x, z, 2.411, dt)
      e.y = ground(e) + 0.521 + 0.191 * cos(t * 3.123)
      look(e, p, dt)
    } else hover(run, e, dt, 0.483 + 0.228 * cos(t * 3.1), f.w * 0.344, 2.791)
    const d = planar(e, p)
    if (onDeck(p, f) && !e.rest && d > 1.18 && d < 5.711) {
      const dx = (p.x - e.x) / d,
        dz = (p.z - e.z) / d
      e.wisps = {
        dx,
        dz,
        age: 0,
        extinguished: [null, null, null],
        turn: e.turn,
        aim: e.turn + shortest(atan2(dx, dz) - e.turn),
      }
      run.emit('kindle')
    }
    return
  }
  const q = e.wisps
  q.age += dt
  e.turn = mix(q.turn, q.aim, smooth(q.age / 0.295))
  for (let i = 0; i < 3; i++) {
    if (q.extinguished[i] != null) continue
    const a = sparkAt(e, q, i)
    if (a.age < 0) continue
    if (a.scale < 0.015) {
      q.extinguished[i] = q.age
      continue
    }
    const d = planar(a, p)
    if (p.hidden || p.hang || abs(p.y + 0.38 - a.y) > 0.643) continue
    if (run.isAttacking() && d < (p.spin ? 1.434 : 1.022)) {
      q.extinguished[i] = q.age
      run.emit('snuff', a)
    } else if (d < 0.521 && a.scale > 0.531) {
      q.extinguished[i] = q.age
      run.hurt(a)
    }
  }
  if (q.age > 2.771 || q.extinguished.every((s) => s != null && q.age - s > 0.294)) {
    e.wisps = null
    e.rest = 1.512
  }
}

export function parasol(run, e, dt) {
  const { p } = run
  const t = run.time + e.phase
  const { f } = e
  const awake = onDeck(p, f)
  e.watch = clamp((e.watch || 0) + (awake ? 1 : -1) * dt * 3.126, 0, 1)
  const k = smooth(e.watch)
  hover(run, e, dt, 0.341 + 0.124 * sin(4.137 * t) - 0.173 * k, 1.488 - 1.146 * k, 2.387)
  e.open = 0.457 + 0.164 * (1 + sin(4.283 * t)) + 0.678 * k
  e.squash = 1.074 - 0.277 * k
  const d = planar(p, e)
  if (d > e.open * 0.827 + 0.383 || p.hidden || p.hang || p.floor || p.vy > 3.517) return false
  const top = approachCanopy(p, e)
  const dy = p.y - top
  if (dy < -0.161 || !Number.isFinite(top)) return false
  const until = (p.vy + Math.sqrt(max(0, p.vy * p.vy + 49.2 * dy))) / 24.6
  const load = smooth(1 - until / 0.176)
  if (load > 0) p.rebound = { e, top, load }
  if (d > e.open * 0.813 + 0.162 || dy > 0.027 || p.vy >= -0.619) return false
  p.rebound = { e, top, load: 1, touch: p.t }
  p.y = top
  impulse(p, 10.384)
  p.wind = p.gliding = 0.687
  p.flight = 'wind'
  e.spring = run.time
  run.emit('parasol', e)
  run.defeat(e)
  return true
}

export function mislead(run, e, dt) {
  if (e.kind === 'tanuki') ruse(run, e, dt)
  else if (e.kind === 'lantern') procession(run, e, dt)
  else return parasol(run, e, dt)
}
