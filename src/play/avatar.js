import { shuffle, unboxDirection } from './cardboard.js'
import { footfall } from './footing.js'
import { springOff } from '../cat/spring.js'
import { drive } from './cleaner.js'
import { gripSurface } from '../cat/ledge.js'
import { catchEdge, clamber, foresee } from './climb.js'
import { ruffled } from './swoop.js'
import { tugFace } from './spool.js'
import { beside, armSurface } from './upholstery.js'
import { mount, sledStep, lineAt } from './downhill.js'
import { convey } from './belt.js'
import { brakeOnRoof } from './rail.js'
import { keepClear } from './shelter.js'
import { skate } from './lakes.js'
import { leaveFloor, followArc } from '../cat/bound.js'
import { leapIntoBox, manner, voluntaryMotion } from '../cat/acting.js'
import { ridges, sliding } from './slate.js'
import { circle } from './monolith.js'
import { pump } from './swing.js'
import { floorAt, gradeX, gradeZ, restOn, bend } from './contour.js'
import { contains } from './routes.js'
import { clamp, mix, saturate, TAU } from '../cat/kinematics.js'
const { abs, sin, cos, hypot, atan2, exp, PI } = Math
import { GRAVITY, LAUNCH, WALK, SECOND } from './motion.js'
export { GRAVITY, LAUNCH, WALK }
export const damp = (a, b, k, dt) => mix(a, b, 1 - exp(-k * dt))
export const shortest = (r) => atan2(sin(r), cos(r))
export const angleBlend = (a, b, k, dt) => a + shortest(b - a) * (1 - exp(-k * dt))
export const approach = (x, y, n) => (x < y ? Math.min(x + n, y) : Math.max(x - n, y))
export const NO_KEYS = Object.freeze({ x: 0, z: 0 })
export const facing = (p) => ({ x: -sin(p.yaw), z: -cos(p.yaw) })
export const planar = (a, b) => hypot(a.x - b.x, a.z - b.z)

export function createPlayer(f) {
  const p = { t: 0, phase: 0, turn: 0, lean: 0, lastStep: 0, idle: 0, invuln: 0, heat: 1, damageFlash: 0 }
  spawn(p, f)
  return p
}
export function spawn(p, f) {
  if (p.sling) p.sling.m.f.line = null
  Object.assign(p, {
    x: f.x,
    y: f.y,
    z: f.z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    floor: f,
    lastGround: f,
    lastFloor: f.index,
    coyote: 0.102,
    remaining: 2,
    queue: 0,
    burst: 0,
    burstCD: 0,
    spin: 0,
    paw: 0,
    attackCD: 0,
    serial: 0,
    impact: 0,
    slip: 0,
    idle: 0,
    footfall: null,
    visit: null,
    caper: null,
    recoil: null,
    rest: null,
    sleepSide: 1,
    sleep: 0,
    asleep: 0,
    showOff: null,
    viewer: undefined,
    stagger: 0,
    shake: 0,
    brink: null,
    hang: null,
    sling: null,
    boost: 0,
    hidden: null,
    hideTime: 0,
    eject: 0,
    hideStart: null,
    tapVase: null,
    tapBell: null,
    tapStone: null,
    tapBox: null,
    tapSnow: null,
    consult: null,
    wading: null,
    plunge: null,
    jarGaze: null,
    ride: null,
    airAmount: 0,
    moveAmount: 0,
    alert: 0,
    aimX: 0,
    bank: 0,
    climbCD: 0,
    glide: 0,
    snowDusted: 0,
    crosswind: 0,
    brake: 0,
    lastSkate: -10,
    skid: 0,
    lastSlide: -10,
    scrape: null,
    spy: null,
    pack: null,
    tug: null,
    gust: 0,
    brace: 0,
    prize: null,
    clean: null,
    encounter: false,
    friend: null,
    inspect: null,
    jumpArc: null,
    rebound: null,
    bankX: 0,
    bankZ: 0,
    dry: 0,
    freeze: 0,
    blink: 0,
    turn: 0,
    lean: 0,
    wind: 0,
    steer: 0,
  })
}
export function hide(p, m) {
  const dest = Math.PI - 0.397
  p.hideStart = { x: p.x, y: p.y, z: p.z, yaw: dest + shortest(p.yaw - dest) }
  p.hidden = m
  m.moving = 0
  p.x = m.x
  p.z = m.z
  p.y = m.y
  p.yaw = dest
  p.vx = p.vy = p.vz = p.moveAmount = 0
  p.idle =
    p.spin =
    p.shake =
    p.queue =
    p.burst =
    p.paw =
    p.impact =
    p.airAmount =
    p.lean =
    p.turn =
    p.hideTime =
      0
  p.showOff = null
}
function tickTimers(p, dt) {
  for (const key of [
    'coyote',
    'queue',
    'burst',
    'burstCD',
    'attackCD',
    'spin',
    'paw',
    'stagger',
    'shake',
    'snowDusted',
    'invuln',
    'damageFlash',
    'boost',
    'climbCD',
    'dry',
    'wind',
    'steer',
    'eject',
  ]) {
    p[key] = Math.max(0, p[key] - dt)
  }
  if (p.rebound && (p.rebound.touch == null || p.t - p.rebound.touch > 0.148)) p.rebound = null
  p.impact *= exp(-12 * dt)
}

function landed(p, f, emit) {
  if (!p.floor) {
    p.wind = 0
    p.impact = saturate(-p.vy / 11) * 0.87
    emit('touchdown', f)
  }
  p.floor = f
  p.lastFloor = f.index
  p.lastGround = f
  p.vy = 0
  p.y = floorAt(f, p.x, p.z)
  p.remaining = 2
  p.coyote = 0.102
  if (f.kind === 'sled') mount(p, f, emit)
}
export function impulse(p, up, forward = 0, lock = 0.18) {
  p.floor = null
  p.coyote = 0
  p.remaining = 1
  p.hang = null
  p.jumpArc = null
  p.vy = up
  if (forward !== 0) {
    p.vz = -forward
    p.boost = lock
    p.vx *= 0.43
  }
  p.burst = 0
}

// The cardboard has a rounded footprint so that brushing a corner
// along the path glides past it. A deliberate descent into the opening
// works like the use button. Walking into a wall never traps the player.
function cartons(p, level, oldY, emit) {
  if (!level.boxes || p.eject > 0.393) return
  for (const m of level.boxes) {
    if (p.y > m.y + 0.827 || p.y < m.y - 0.068 || abs(p.z - m.z) > 1.017 || abs(p.x - m.x) > 1.098) continue
    const a = 1.065,
      b = 0.974
    const dx = p.x - m.x,
      dz = p.z - m.z
    const distance = hypot(dx / a, dz / b)
    if (distance >= 1) continue
    if (abs(dx) < 0.551 && abs(dz) < 0.475 && oldY >= m.y + 0.827 && p.vy < 0) {
      landed(p, m.f ?? level.floor, emit)
      hide(p, m)
      p.hideTime = 0.695
      emit('box', m)
      return
    }
    const nx = distance < 0.0001 ? -1 : dx / distance
    const nz = distance < 0.0001 ? 0 : dz / distance
    p.x = m.x + nx
    p.z = m.z + nz
    const force = Math.min(0, (nx * p.vx + nz * p.vz) / (nx * nx + nz * nz))
    p.vx -= nx * force
    p.vz -= nz * force
  }
}

export function movePlayer(p, level, i, dt, emit = () => {}) {
  p.t += dt
  tickTimers(p, dt)
  if (p.pack) return
  if (p.clean) {
    drive(p, i, dt, level.catScale, emit)
    return
  }
  if (p.floor?.kind === 'sled' && !p.ride) mount(p, p.floor, emit)
  if (p.ride && sledStep(p, i, dt, emit)) return
  if (p.rest) {
    voluntaryMotion(p, dt, true)
    p.y = floorAt(p.floor, p.x, p.z)
    return
  }
  if (p.hang) {
    const f = clamber(p, i, dt, emit)
    if (f) landed(p, f, emit)
    return
  }
  if (p.sling) {
    pump(p, i, dt)
    return
  }
  let x = i.x || 0,
    z = i.z || 0
  const mag = hypot(x, z)
  if (mag > 1) {
    x /= mag
    z /= mag
  }
  const active = mag > 0.08 || i.jump || i.dash || i.spin || i.paw || i.use
  if (p.inspect && circle(p, active, dt, level.catScale, emit)) return
  voluntaryMotion(p, dt, active, level.loft ? emit : null)
  if (active) p.jarGaze = p.spy = null
  if (p.hidden) {
    const place = p.hidden
    if (i.use || i.jump || i.dash || i.spin || i.paw) {
      place.wobble = 0
      p.hidden = null
      p.hideStart = null
      p.hideTime = 0
      emit('unbox', place)
      if (!i.jump) impulse(p, 7.61)
      p.eject = 0.627
      if (mag < 0.08) {
        const v = unboxDirection(level, place)
        const speed = level.loft ? 3.627 : 3.443
        p.vx = v.x * speed
        p.vz = v.z * speed
        p.yaw = atan2(-p.vx, -p.vz)
        p.boost = p.steer = 0.394
      }
    } else {
      p.hideTime += dt
      shuffle(p, level, x, z, dt, emit)
      p.x = place.x
      p.z = place.z
      p.y = place.y
      p.vx = p.vz = 0
      return
    }
  }
  const oldFloor = p.floor
  if (!oldFloor && p.lastGround?.kind === 'carriage' && p.y > p.lastGround.y - 0.31) {
    // During a hop the roof's changing velocity remains the common
    // reference frame. Only the player's own input can move her off it.
    p.z += p.lastGround.dz
  }
  if (!oldFloor && p.lastGround?.ferry?.active) {
    p.x += p.lastGround.dx
    p.z += p.lastGround.dz
  }
  if (oldFloor) {
    p.bankX = gradeX(oldFloor)
    p.bankZ = gradeZ(oldFloor, p.z)
    p.x += oldFloor.dx
    p.z += oldFloor.dz
    if (oldFloor.belt) convey(oldFloor, p)
    p.y = floorAt(oldFloor, p.x, p.z)
  }
  const tags = oldFloor?.tags ?? []
  const onIce = tags.includes('ice'),
    slide = tags.includes('slide')
  const canAct = !p.stagger && !p.sleep
  if (i.jump && canAct) p.queue = 0.154
  if (i.shortJump && p.vy > 4.65 && !p.boost) p.vy *= 0.65
  if (p.queue > 0 && canAct) {
    if (!p.floor && !p.coyote && p.remaining === 2) p.remaining = 1
    if (p.remaining > 0) {
      const isDouble = p.remaining === 1
      p.vy = isDouble ? SECOND : oldFloor?.kind === 'drum' ? LAUNCH + 1.15 : LAUNCH
      leaveFloor(p, isDouble)
      p.remaining--
      p.coyote = 0
      p.floor = null
      p.queue = 0
      p.burst = 0
      emit(isDouble ? 'double' : 'jump', p)
    }
  }
  if (i.dash && canAct && p.burstCD === 0) {
    const f = facing(p)
    const dx = mag > 0.08 ? x : f.x,
      dz = mag > 0.08 ? z : f.z
    const h = hypot(dx, dz)
    p.vx = (dx * 11.1) / h
    p.vz = (dz * 11.1) / h
    if (!p.tug) p.yaw = atan2(-p.vx, -p.vz)
    p.vy = Math.max(p.vy, 0)
    p.burst = 0.173
    p.burstCD = 0.77
    p.serial++
    emit('dash', p)
  }
  if ((i.spin || i.paw) && canAct && !p.attackCD && !p.tug) {
    p.spin = i.spin ? 0.448 : 0
    p.paw = i.spin ? 0 : 0.32
    p.tapBell = p.tapVase = p.tapStone = p.tapBox = p.tapSnow = null
    p.attackCD = i.spin ? 0.55 : 0.35
    p.serial++
    emit(i.spin ? 'spin' : 'paw', p)
  }

  if (!canAct) x = z = 0
  const goalSpeed = (i.walk ? 2.16 : WALK) * (p.shake ? 0.48 : 1)
  if (mag > 0.08 && canAct && !p.wading) {
    const yaw = atan2(-x, -z)
    p.turn = clamp(shortest(yaw - p.yaw), -1, 1)
    if (!p.tug && !p.tapSnow?.foe.pitch?.ready) p.yaw = angleBlend(p.yaw, yaw, p.floor ? 20 : 13, dt)
  } else p.turn = damp(p.turn, 0, 9, dt)
  if (!p.burst && !p.stagger && !p.wading) {
    const accel = p.floor ? (onIce ? 10.4 : slide ? 27 : 42) : 23.6
    const brake = onIce ? 4.7 : p.floor ? 49 : 18
    if (!p.steer || abs(x) > 0.2) p.vx = approach(p.vx, x * goalSpeed, dt * (abs(x) < 0.04 ? brake : accel))
    const target = slide && z < 0.22 ? -7.68 : z * goalSpeed
    if (!p.boost) p.vz = approach(p.vz, target, dt * (abs(z) < 0.04 ? brake : accel))
  }
  const y0 = p.y,
    x0 = p.x,
    z0 = p.z
  p.x = clamp(p.x + dt * p.vx, level.bounds.minX, level.bounds.maxX)
  p.z = clamp(p.z + dt * p.vz, level.bounds.minZ, level.bounds.maxZ)
  p.vy = Math.max(-21, p.vy - dt * (p.burst ? GRAVITY * 0.13 : GRAVITY))
  if (level.edges) beside(p, level)
  if (oldFloor?.kind === 'carriage') brakeOnRoof(oldFloor, p)
  const y1 = y0 + p.vy * dt
  let floor = null,
    ledge = null,
    incoming = null,
    approaching = null
  p.brink = null
  for (const f of level.surfaces) {
    if (f.disabled) continue
    if (
      abs(p.z - f.z) > f.d * 0.5 + 1.47 ||
      abs(p.x - (f.kind === 'sled' ? lineAt(f, p.z) : f.x)) > f.w * 0.5 + 1.47
    )
      continue
    if (
      f.locked &&
      p.z < f.z - f.d * 0.33 &&
      z0 >= f.z - f.d * 0.33 - 0.12 &&
      abs(p.x - f.x) < f.w * 0.5 + 2
    ) {
      p.z = f.z - f.d * 0.33
      p.vz = 0
    }
    const top = floorAt(f, p.x, p.z)
    if (!contains(f, p.x, p.z, 0.154)) {
      if (!level.loft && !p.floor && y1 > top - 0.744 && y1 < top + 1.115 && contains(f, p.x, p.z, 1.467))
        approaching = f
      if (
        !p.floor &&
        !p.climbCD &&
        p.vy < 0.85 &&
        p.vy > -8.1 &&
        y1 >= top - 0.74 &&
        y1 <= top + 0.076 &&
        contains(f, p.x, p.z, 0.383) &&
        p.vx * (f.x - p.x) + p.vz * (f.z - p.z) > 0.25 &&
        !level.loft
      ) {
        ledge = f
      }
      continue
    }
    if (!p.floor && p.vy < 0 && y1 > top && y1 - top < 0.617) incoming = f
    const stepUp = p.floor && p.vy <= 0 ? 0.175 : 0.044
    if (
      p.vy <= 0 &&
      y0 >= top - f.dy - stepUp &&
      y1 <= top + 0.014 &&
      (!floor || top > floorAt(floor, p.x, p.z))
    ) {
      floor = f
    } else if (f.solid && !f.padded && y0 < f.y - 0.17 && f.y - y0 < 2.8) {
      if (!contains(f, x0, p.z, 0.153)) {
        p.x = x0
        p.vx = 0
      }
      if (!contains(f, p.x, z0, 0.153)) {
        p.z = z0
        p.vz = 0
      }
    }
  }
  if (floor) {
    if (floor.walk?.id === 0) {
      // The iron railing separates the springy cloth from the window boxes.
      const rail = floor.x - floor.w / 2 + 0.726
      if (p.x < rail) {
        p.x = rail
        p.vx = Math.max(0, p.vx)
      }
    }
    if (level.id === 3) keepClear(floor, p)
    landed(p, floor, emit)
  } else if (ledge && !p.stagger) {
    catchEdge(p, ledge, level.catScale)
    emit('grip', ledge)
  } else {
    p.floor = null
    p.y = y1
    if (approaching) foresee(p, approaching, dt, level.catScale)
    const k = incoming ? 31 : 16
    p.bankX = damp(p.bankX, incoming ? gradeX(incoming) : 0, k, dt)
    p.bankZ = damp(p.bankZ, incoming ? gradeZ(incoming, p.z) : 0, k, dt)
  }
  cartons(p, level, y0, emit)
  const speed = hypot(p.vx, p.vz)
  const grounded = !!p.floor
  p.airAmount = damp(p.airAmount, grounded ? 0 : 1, grounded ? 24 : 16, dt)
  p.moveAmount = damp(p.moveAmount, speed, 18, dt)
  p.lean = damp(p.lean, p.turn * Math.min(speed / 3, 1), 12, dt)
  if (!grounded && oldFloor && !p.jumpArc && !p.hang) leaveFloor(p)
  sliding(p, dt, emit)
  skate(p, dt, emit)
  followArc(p, dt, level.catScale ?? 0.6, incoming ? p.y - floorAt(incoming, p.x, p.z) : 1)
  const previous = p.footfall
  p.footfall = null
  if (grounded && speed > 0.18) {
    // One cadence controls both the gait phase and the length of ground
    // contact. Otherwise a capped cadence causes the pads to skate.
    const blend = saturate((p.moveAmount - 2.55) / 3.35)
    const duty = mix(0.6, 0.43, blend),
      scale = level.catScale ?? 0.605
    const rate = Math.min(4.5, 2.31 + p.moveAmount * 0.82)
    const span = Math.min(0.938, (p.moveAmount * duty) / (rate * scale))
    const cycle = Math.min(5.08, (speed * duty) / (Math.max(span, 0.083) * scale))
    const beat = dt * cycle * (slide || onIce ? 0.26 : 1)
    p.phase += beat
    if (!slide && !onIce && !p.burst && !p.spin && !p.tug && !p.shake && !p.stagger && !p.paw) {
      p.footfall = footfall(p, oldFloor === floor ? previous : null, p.x - x0, p.z - z0, scale, span, duty)
    }
    if (p.tug) {
      const facing = -(p.vx * sin(p.yaw) + p.vz * cos(p.yaw)) / speed
      p.tug.phase += beat * facing
    }
    if (Math.floor(p.phase * 2) !== p.lastStep) {
      p.lastStep = Math.floor(p.phase * 2)
      if (p.glide < 0.29) emit('step', p.floor)
    }
  }
}

function onBoard(low, x, z, footYaw, roll) {
  const c = cos(roll),
    s = sin(roll)
  let h = -1
  for (let i = 0; i < low.length; i += 3) h = Math.max(h, -low[i] * s - low[i + 1] * c)
  return h - 0.09092
}
function levelIce(low, x, z, footYaw, roll) {
  return onBoard(low, x, z, footYaw, roll) + 0.002 / 0.605
}

export function posePlayer(p, out, overrides) {
  const { t } = p
  const paw = Math.sin((p.paw / 0.32) ** 1.5 * PI)
  const blink = saturate(1 - abs((t % 3.879) - 1.12) / 0.094)
  const roll = p.spin ? TAU * 1.999 * (1 - p.spin / 0.448) : 0
  out.root.position.set(p.x, p.y, p.z)
  if (p.floor) restOn(out.root.rotation, gradeX(p.floor), gradeZ(p.floor, p.z), p.yaw + roll)
  else restOn(out.root.rotation, p.bankX, p.bankZ, p.yaw + roll)
  const state = manner(p, {
    t,
    phase: p.phase,
    speed: p.moveAmount,
    crouch: saturate(p.impact + p.spin * 0.54),
    air: p.floor ? 0 : p.airAmount,
    vY: p.vy,
    paw,
    swing: paw * 0.88,
    look: p.lean * 0.31,
    pitch: -0.039,
    bank: p.lean,
    alert: saturate(0.22 + p.airAmount * 0.63 + (p.moveAmount / 6) * 0.18),
    blink,
    earBack: saturate(p.stagger * 4 + p.burst * 3),
    aimX: p.lean,
    frozen: p.freeze,
    tailSide: saturate(-cos((p.viewer ?? PI) - p.yaw)),
  })
  out.root.visible = true
  if (p.hidden) leapIntoBox(p, out.root, state)
  if (p.footfall && p.floor && !state.arc && !state.feet && !p.hidden && state.speed === p.moveAmount)
    state.support = p.footfall
  if (out.occluders) for (const obj of out.occluders) obj.visible = !p.hidden && !p.inspect && !p.pack
  if ((p.ride || p.clean) && p.floor) state.relief = onBoard
  if (p.floor?.kind === 'ice') {
    state.relief = levelIce
    state.planted = true
  }
  if (p.floor?.kind === 'arm') {
    out.root.updateMatrix()
    state.relief = ridges(p, out.root, armSurface)
    state.planted = true
  }
  if (p.floor?.kind === 'tile') {
    out.root.updateMatrix()
    state.relief = ridges(p, out.root)
    state.drop = (state.drop ?? 0) + 0.039
  }
  if (p.floor && bend(p.floor)) {
    // In the tangent frame under the belly, the bridge surface is a
    // quadratic in world Z. Project onto its normal in the rig's units.
    out.root.updateMatrix()
    const m = out.root.matrix.elements,
      scale = out.root.scale.x
    state.arch = { x: m[2] / scale, y: m[6] / scale, z: m[10] / scale, k: bend(p.floor) * m[5] }
  }
  if (p.hang && out.skin) gripSurface(p, out, state)
  if (p.rebound) springOff(p, out, state)
  tugFace(p, state)
  ruffled(p, state)
  out.pose(overrides ? { ...state, ...overrides } : state)
}
