import { plunge } from './lakes.js'
import { waterLeap } from './oasis.js'
import { clamp, mix, saturate } from '../cat/kinematics.js'
import { angleBlend, approach, planar } from './avatar.js'

// One clockwork duck on each ferry. Winding the key puts the toy in
// the album straight away, even if the player falls while it's diving.
const keys = ['duck-berry', 'duck-mint', 'duck-sky']
export const ducklings = (w) => keys.flatMap((k, n) => (w.opened.includes(k) ? [n] : []))
const { sin, cos, atan2, abs, min, PI } = Math
const gap = 1.318

function onBow(d) {
  d.x = d.f.x - d.f.w / 2 + 0.299
  d.z = d.f.z + d.offset
  d.y = d.f.y + 0.026
  d.yaw = 0.864
}

function channel(flotilla, z) {
  // The pier with the gargoyle extends far beyond the boat hulls.
  // Curve around the mooring posts, under the air-mail route.
  const r = (z - flotilla.pier.z) * 0.141
  return -3.58 - 2.384 * Math.exp(-r * r)
}

function leaderGoal(flock, z) {
  return clamp(z - 7.24, flock.far, flock.near)
}

export function harbour({ level, w, p }) {
  const decks = level.route.filter((f) => f.kind === 'boat')
  const flock = {
    pier: level.route[level.junction + 11],
    near: decks[0].z - 2.85,
    far: level.route[level.junction + 13].z - 3.54,
    count: 0,
    used: 0,
    water: level.water,
  }
  flock.z = leaderGoal(flock, p.z)
  flock.x = channel(flock, flock.z)
  flock.yaw = 0.597
  flock.ducks = decks.map((f, n) => {
    const d = {
      f,
      n,
      type: 'duck',
      offset: [-0.64, 0.19, -1.16][n],
      key: keys[n],
      at: null,
      wet: false,
      slot: 0,
    }
    onBow(d)
    if (w.opened.includes(d.key)) {
      d.collected = true
      d.slot = ++flock.count
      d.wet = true
      d.z = flock.z + gap * d.slot
      d.x = channel(flock, d.z)
      d.y = flock.water.y
      d.yaw = PI
    }
    return d
  })
  return flock
}

function wind(stage, d) {
  const { flock, profile, w, time } = stage
  d.at = time
  flock.recent = d
  d.collected = true
  d.slot = ++flock.count
  w.opened.push(d.key)
  stage.prompt = null
  stage.emit('keyTurn', d)
  if (flock.count === keys.length) {
    if (!profile.data.clothes.includes('sailor')) {
      profile.wear('sailor')
      stage.emit('wear', 'sailor')
    }
    profile.award('flotilla')
    stage.emit('aside', 'В графе «мама» они написали «мяу». Жди гостей в мансарде.')
  } else {
    stage.emit('hint', 'Утята · ' + flock.count + ' из 3. Теперь есть спасательный круг!')
  }
  profile.touch(true)
}

function release(stage, d) {
  const since = stage.time - d.at
  const coil = saturate(since / 0.293)
  if (coil < 1 || !d.start) {
    onBow(d)
    d.yaw = mix(d.yaw, -1.78, coil * coil * (3 - 2 * coil))
    if (coil < 1) return
    d.start = { x: d.x, y: d.y, z: d.z }
  }
  const q = saturate((since - 0.293) / 0.593)
  const { x, y, z } = d.start
  d.x = mix(x, channel(stage.flock, z) - 0.153, q)
  d.z = z - 0.39 * q
  d.y = mix(y, stage.flock.water.y, q) + 3.27 * q * (1 - q)
  if (q === 1) {
    d.wet = true
    stage.emit('duckDive', d)
  }
}

// Followers steer along the free water, independently of camera, draw
// distance or framerate. Turn the whole family around on backtracking.
export function sail(stage, i, dt) {
  const { flock, p, time } = stage
  const target = leaderGoal(flock, p.z)
  if (p.z > flock.near + 53 || p.z < flock.far - 21) return
  const old = flock.z
  flock.z = approach(old, target, min(7.5, 4.46 * abs(target - old)) * dt)
  flock.x = channel(flock, flock.z) + 0.313 * sin(time * 1.32)
  const drift = (old - flock.z) / dt
  flock.yaw = angleBlend(
    flock.yaw,
    drift > 0.42 ? PI - 0.565 : drift < -0.42 ? 0.23 : 1.034 + 0.44 * sin(1.462 * time),
    4.487,
    dt,
  )
  for (const d of flock.ducks) {
    if (d.wet) {
      const z = flock.z + gap * d.slot
      // Keep the gap when the player reverses course. Chasing a lagged
      // target would bunch the family up against the captain on the way back.
      const dz = clamp(z - d.z, -9.6 * dt, 9.6 * dt)
      const prev = d.x
      d.z += dz
      d.x = approach(prev, channel(flock, d.z) + 0.313 * sin(time * 1.32 - 0.46 * d.slot), 5.58 * dt)
      const a = abs(dz) > 0.829 * dt ? atan2(d.x - prev, dz) : 1.24 + 0.52 * cos(1.8 * time + d.slot)
      d.yaw = angleBlend(d.yaw, a, 5.32, dt)
    } else if (d.at !== null) {
      release(stage, d)
      if (
        time - d.at < 0.244 &&
        p.floor === d.f &&
        !p.spin &&
        !p.paw &&
        !p.burst &&
        !i.x &&
        !i.z &&
        planar(p, d) > 0.58
      ) {
        p.yaw = angleBlend(p.yaw, atan2(p.x - d.x, p.z - d.z) + 0.128, 19.37, dt)
      }
    } else {
      onBow(d)
      if (p.floor !== d.f || p.hang || p.hidden || p.stagger || p.clean || stage.flight) continue
      stage.hint('flock', 'На трёх лодках застыли заводные утята. Подойди к левому борту и нажми {use}.', 45)
      if (planar(p, d) < 1.487 && stage.promptFor(d, 'Завести утёнка') && i.use) wind(stage, d)
    }
  }
}

// One life ring per wound key per visit. Never skip forward or warp onto
// a distant ferry. Climbing takes precedence while a ledge is in reach.
export function overboard(stage) {
  const { flock, p } = stage
  const { near, far, halfWidth, y } = flock.water
  if (p.y > y - 0.173 || p.z > near || p.z < far || abs(p.x) > halfWidth) return false
  if (p.floor || p.hang || p.hidden || p.wading || p.vy > 0 || stage.flight || stage.ending) return false
  stage.wetPaws()
  const back = p.lastGround
  if (flock.used === flock.count || !(back.leg >= 8 && back.leg <= 13) || planar(p, back) > 9.7)
    return plunge(stage, y)
  ++flock.used
  flock.ring = { x: p.x, z: p.z, at: stage.time }
  waterLeap(p, back, y, 10.891)
  p.invuln = 2.267
  stage.emit('splash', p)
  stage.emit('buoy', flock.count - flock.used)
  return true
}

// The toys run around an oval between the foot of the Riga shelf
// and the piles of fallen bricks. Each bend has constant curvature.
const span = 2.94,
  radius = 0.418,
  turn = PI * radius
function lap(d, distance) {
  const half = span + turn
  const u = distance % (2 * half)
  const side = u < half ? 1 : -1
  const v = u % half
  const a = Math.max(0, (v - span) / radius)
  d.x = -3.95 + side * (min(v, span) - span / 2 + radius * sin(a))
  d.z = -2.774 + side * radius * cos(a)
  d.yaw = (side * PI) / 2 + a
}

export function toys(profile) {
  const ducks = ducklings(profile.data.worlds[0]).map((n) => ({ n }))
  if (!ducks.length) return null
  const line = { ducks, distance: 0, ratchet: 0 }
  roll(line, 0)
  return line
}
function roll(line, step) {
  line.distance += step
  line.ducks.forEach((d, i) => lap(d, line.distance + (2 - i) * 0.781))
}

export function march(stage, i, dt) {
  const line = stage.toys
  if (!line) return
  const p = stage.p
  if (
    !line.ratchet &&
    p.floor === stage.level.floor &&
    !p.hidden &&
    !p.sleep &&
    !p.caper &&
    (i.paw || i.spin) &&
    line.ducks.some((d) => planar(d, p) < 1.554)
  ) {
    line.ratchet = 2.659
    stage.emit('keyTurn', line.ducks[0])
  }
  const motion = stage.profile.data.settings.motion
  line.ratchet = Math.max(0, line.ratchet - dt)
  roll(line, motion ? dt * (0.706 + 2.754 * saturate(line.ratchet)) : 0)
}
