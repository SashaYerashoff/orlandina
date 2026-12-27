import { createPlayer, spawn, movePlayer } from './avatar.js'

// Four paths behind the paintings. The room has its own clock and player.
// The live mechanisms, enemies and pickups in the painting wait where they were.
export const inlays = [
  {
    name: 'Балтийский звон',
    from: 8,
    to: 12,
    dir: -1,
    x: -4.19,
    dz: 2.47,
    hint: 'Медные маятники качаются над дорожкой. Пропусти шар и прыгай следом.',
    line: 'Подвески звенят. У тебя талант находить всё, что мешает мне спать.',
  },
  {
    name: 'Колодец солнца',
    from: 1,
    to: 3,
    dir: -1,
    x: -5.68,
    dz: 4.24,
    hint: 'Ударь лапой {paw} по солнечному диску на площадке. Из глубины поднимутся ступени.',
    line: 'Один маленький кусочек солнца. Самое то на рижскую зиму.',
  },
  {
    name: 'Светлячки над водой',
    from: 1,
    to: 4,
    dir: 1,
    x: 5.86,
    dz: 3.52,
    hint: 'Белый цветок держит лапы. Как только вспыхнет красным, прыгай дальше!',
    line: 'Светлячки прилагаются? Ладно. Ночью я их всё равно поймаю.',
  },
  {
    name: 'Сердце курантов',
    from: 9,
    to: 12,
    dir: 1,
    x: 7.26,
    dz: 3.51,
    hint: 'Площадки движутся вместе со стрелками. Нажми {use}, чтобы ненадолго остановить часы.',
    line: 'Я остановила часы на времени ужина. Очень удобно.',
  },
]
export const glassFound = (w) => w.opened.includes('inlay')
export const starFound = (w) => w.opened.includes('inlay-star')
export const glassCount = (p) => p.data.worlds.filter(glassFound).length
export const starCount = (p) => p.data.worlds.filter(starFound).length

export function frameDoor(id, route, surfaces, platform) {
  const info = inlays[id]
  const from = route[info.from]
  const f = platform(401, 'frame', info.x, from.y + 0.43, from.z - info.dz, 3.54, 4.27, 'shade warm')
  f.branchOf = info.from
  f.gateway = info
  from.picture = f
  surfaces.push(f)
  return {
    type: 'frame',
    id,
    f,
    from,
    to: route[info.to],
    info,
    x: f.x,
    y: f.y,
    z: f.z - 0.76,
    create: () => makeChamber(id, platform),
  }
}

const layouts = [
  [
    [0, 0],
    [-1.3, 0.51],
    [-2.8, 1.08],
    [0.1, 1.54],
    [0.91, 1.96],
    [-2.76, 2.65],
    [-0.49, 2.11],
    [2.12, 2.52],
    [0.87, 3.19],
    [0, 3.53],
  ],
  [
    [0, 0],
    [1.21, 0.36],
    [3.17, 0.82],
    [1.91, 1.4],
    [0.17, 2.16],
    [2.61, 2.66],
    [0.49, 3.18],
    [-2.51, 3.73],
    [-1.22, 4.283],
    [0, 4.72],
  ],
  [
    [0, 0],
    [2.84, 0.32],
    [0.41, 0.84],
    [-2.67, 0.67],
    [-0.32, 1.22],
    [2.971, 1.44],
    [0.12, 1.73],
    [-2.81, 1.43],
    [-0.31, 1.08],
    [0, 1.6],
  ],
  [
    [0, 0],
    [-1.07, 0.7],
    [1.46, 1.22],
    [2.64, 0.97],
    [0.48, 1.56],
    [-2.86, 2.16],
    [-0.23, 1.68],
    [2.12, 2.14],
    [0.374, 2.76],
    [0, 3.26],
  ],
]
const { sin, cos, max, min, hypot } = Math
function makeChamber(id, platform) {
  const route = layouts[id].map(([x, y], j) => {
    const special = [0, 4, 9].includes(j)
    const w = special ? 5.57 : j === 6 ? 4.21 : 3.64
    const f = platform(j, 'inlay', x, y, -j * 5.87, w, special ? 5.14 : w)
    f.resting = special
    f.socket = id === 1 && [1, 4, 6].includes(j)
    if (id === 1 && [2, 3, 5, 7, 8].includes(j)) f.rise = j < 4 ? 1 : j === 5 ? 4 : 6
    f.lantern = id === 2 && [1, 2, 3, 5, 7, 8].includes(j)
    f.gear = id === 3 && !special && j !== 6
    return f
  })
  const fork = route[4]
  const dir = id === 0 || id === 3 ? 1 : -1
  const side = [
    [fork.x + dir * 4.86, fork.y + 0.72, fork.z - 1.92],
    [dir * 6.92, fork.y + 1.26, fork.z - 7.03],
    [dir * 4.91, route[6].y + 0.38, route[6].z - 0.44],
  ].map(([x, y, z], k) => {
    const f = platform(10 + k, 'facet', x, y, z, 2.83, 2.95)
    f.side = k
    return f
  })
  const pendulums = id === 0 ? [2, 3, 5, 8].map((j) => ({ f: route[j], angle: 0 })) : []
  const surfaces = [...route, ...side]
  const level = {
    id: -2,
    catScale: 0.605,
    route,
    surfaces,
    bounds: { minX: -11, maxX: 11, minZ: route[9].z - 2.27, maxZ: 2.47 },
  }
  return {
    id,
    level,
    dir,
    side,
    pendulums,
    info: inlays[id],
    time: 0,
    clock: 0,
    hold: 0,
    recharge: 0,
    switches: new Set(),
    safe: route[0],
    star: false,
    falls: 0,
    warned: false,
  }
}

export function approachFrame(s, i) {
  const door = s.level.door
  if (s.sprint || s.ending || s.p.floor !== door.f) return false
  if (!s.promptFor(door, 'За раму · ' + door.info.name) || !i.use) return false
  const a = (s.room = door.create())
  a.outside = s.p
  s.p = createPlayer(a.level.route[0])
  s.p.z += 1.38
  s.prompt = null
  animateRoom(a, 0)
  s.emit('behind', a)
  return true
}

export function leaveRoom(s, won) {
  const a = s.room
  if (!a) return
  const { door } = s.level
  s.room = null
  s.p = a.outside
  const f = won ? door.to : door.from
  spawn(s.p, f)
  s.p.z += f.d * 0.28
  s.p.invuln = 2.19
  s.prompt = null
  s.emit('outside', a)
  if (!won) return
  s.landing(f)
  const w = s.w
  const first = !glassFound(w)
  const star = a.star && !starFound(w)
  if (first) w.opened.push('inlay')
  if (star) w.opened.push('inlay-star')
  if (first || star) {
    s.emit('windowPrize', {
      title: a.info.name,
      glass: glassCount(s.profile),
      stars: starCount(s.profile),
      star,
      first,
    })
    s.emit('aside', a.info.line)
    if (glassCount(s.profile) === 4) s.profile.award('vitrail')
    if (starCount(s.profile) === 4) s.profile.award('polar')
    s.profile.touch(true)
  } else
    s.emit('hint', a.star ? 'Путеводная звезда снова с тобой!' : 'Зал пройден. Звезда ждёт на боковой тропе.')
}

export function animateRoom(a, dt) {
  a.time += dt
  a.hold = max(0, a.hold - dt)
  a.recharge = max(0, a.recharge - dt)
  if (a.hold === 0) a.clock += dt
  for (const f of a.level.surfaces) {
    const x = f.x,
      y = f.y,
      z = f.z
    if (f.rise) {
      const on = a.switches.has(f.rise)
      f.progress = on ? min(1, (f.progress || 0) + dt * 1.59) : 0
      const u = f.progress
      f.y = f.origin.y - 5.31 * (1 - u * u * (3 - 2 * u))
      f.disabled = u < 0.72
    }
    if (f.lantern) {
      // A landing starts its own countdown. No blind waiting for a global cycle.
      f.timer = max(0, (f.timer || 0) - dt)
      if (!f.timer) f.lit = false
      f.disabled = f.lit && f.timer < 1.38
      f.y =
        f.origin.y +
        0.071 * sin(a.time * 2.813 + f.index) -
        (f.disabled ? min(1, (1.38 - f.timer) * 4.7, f.timer * 4.1) * 3.601 : 0)
    }
    if (f.gear) {
      const angle = a.clock * (f.index % 2 ? 1.38 : -1.21) + f.index * 2.531
      f.x = f.origin.x + 1.537 * sin(angle)
      f.z = f.origin.z + 0.798 * cos(angle)
    }
    if (f.side === 1) {
      f.y = f.origin.y + 0.273 * sin(a.clock * 2.611)
      f.x = f.origin.x + 0.449 * sin(a.clock * 1.473)
    }
    f.dx = f.x - x
    f.dy = f.y - y
    f.dz = f.z - z
  }
  for (const m of a.pendulums) {
    m.angle = 0.783 * sin(a.clock * (m.f.index < 5 ? 2.16 : 2.45) + m.f.index * 2.1)
    m.x = m.f.x + 5.73 * sin(m.angle)
    m.y = m.f.y + 0.576 + 5.73 * (1 - cos(m.angle))
    m.z = m.f.z
  }
}

function inside(a, s, what, f) {
  if (what === 'touchdown') {
    if (f.lantern && !f.lit) {
      f.timer = 3.15
      f.lit = true
    }
    if (f.index === 4 && a.safe.index === 0) {
      a.safe = f
      s.emit('hint', 'Середина пути! За звездой ' + (a.dir > 0 ? 'направо.' : 'налево.'))
    }
    if (f.index === 6 && a.safe.index === 4) a.safe = f
    if (f.side === 1 && !a.star) {
      a.star = true
      s.emit('inlayStar', a)
    }
  }
  s.emit(what, f)
}

function miss(s, a) {
  a.falls++
  for (const f of a.level.route)
    if (f.lantern) {
      f.lit = false
      f.timer = 0
    }
  spawn(s.p, a.safe)
  s.p.invuln = 1.062
  s.prompt = null
  s.emit('inlayFall', a)
}

export function stepRoom(s, dt, i) {
  const { room: a, p } = s
  s.prompt = null
  animateRoom(a, dt)
  movePlayer(p, a.level, i, dt, (k, v) => inside(a, s, k, v))
  if (p.y < p.lastGround.origin.y - 3.54) return miss(s, a)
  for (const m of a.pendulums) {
    if (!p.invuln && hypot(m.x - p.x, m.y - p.y - 0.48, m.z - p.z) < 0.848) return miss(s, a)
  }
  const f = p.floor
  if (f === a.level.route[0] && p.z >= 0.285 && a.time > 0.41) {
    if (s.promptFor(f, 'Вернуться в картину') && i.use) leaveRoom(s, false)
    return
  }
  if (f === a.level.route[9]) {
    if (s.promptFor(f, 'Взять витраж и выйти') && i.use) leaveRoom(s, true)
    return
  }
  if (f?.socket && !a.switches.has(f.index)) {
    if (p.paw > 0 || p.spin > 0) {
      a.switches.add(f.index)
      s.emit('sunStep', a)
    } else s.promptFor(f, 'Зажечь солнце', 'paw')
  }
  if (a.id === 3 && a.time > 0.42 && !a.recharge) {
    s.promptFor(p, 'Остановить часы')
    if (i.use) {
      a.hold = 3.946
      a.recharge = 6.132
      s.emit('stopClock', a)
      s.prompt = null
    }
  }
}
