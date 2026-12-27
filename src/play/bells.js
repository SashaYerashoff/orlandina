import { angleBlend } from './avatar.js'
// The side walks are independent of the order of the numbered brick pickups.
// Each rejoins a route, or a balcony with a chair, before the next checkpoint.
const walks = [
  {
    name: 'Рижский колокол',
    entry: 0,
    exit: 103,
    hint: 'Слева за крышей есть полосатые навесы.',
    line: 'Нашла колокол? Значит, про тихий час можно забыть.',
    pads: [
      [-5.62, 0.63, -3.08, 3.09, 3.51],
      [-6.87, 1.36, -7.91, 3.24, 3.56],
      [-6.36, 2.09, -12.68, 3.87, 3.97],
      [-7.09, 2.26, -17.51, 2.96, 3.18],
    ],
  },
  {
    name: 'Солнечный колокол',
    entry: 14,
    exit: 17,
    hint: 'Слева от статуи поднимаются золотые колонны.',
    line: 'Четыре тысячи лет тишины. Пришла кошка.',
    pads: [
      [-6.19, 1.88, -106.26, 3.43, 3.51],
      [-7.54, 2.42, -111.08, 3.16, 3.17],
      [-7.37, 3.22, -116.04, 3.84, 3.97],
      [-5.16, 2.71, -120.55, 3.08, 3.46],
      [-3.02, 1.91, -125.44, 3.24, 3.51],
    ],
  },
  {
    name: 'Фурин',
    entry: 14,
    exit: 18,
    hint: 'У второго пруда сверни вправо, на мостки с фонариками.',
    line: 'Вообще-то в него должен дуть ветер. Ладно. Ты тоже стихия.',
    pads: [
      [6.43, 1.2, -111.49, 3.46, 3.39],
      [6.25, 1.71, -116.33, 3.13, 3.23],
      [5.51, 2.37, -121.4, 4.12, 4.29],
      [3.65, 1.91, -126.62, 3.29, 3.31],
      [4.67, 1.47, -131.72, 3.13, 3.76],
    ],
  },
  {
    name: 'Бубенец оленя',
    entry: 1,
    exit: 103,
    hint: 'Справа за снеговиком видишь подарки на подъёмниках?',
    line: 'Сани без одного бубенца всё равно летают. Наверное.',
    pads: [
      [6.21, 0.87, -9.48, 3.35, 3.52],
      [5.19, 1.37, -14.33, 3.38, 3.24],
      [6.63, 2.16, -19.01, 4.04, 4.08],
    ],
  },
]
export const striker = { height: 0.405, radius: 0.086, pivot: 1.926, hinge: 0.314 }
const token = 'bell'
export const bellFound = (w) => w.opened.includes(token)
export const bellCount = (profile) => profile.data.worlds.filter(bellFound).length
export function bellWalk(id, route, surfaces, platform, mark) {
  const walk = walks[id]
  const pads = walk.pads.map(([x, y, z, w, d], n) => {
    const f = platform(200 + n, 'walkway', x, y, z, w, d, 'bell')
    f.branchOf = walk.entry
    f.walk = { id, n }
    if (id === 1) f.tags.push('shade')
    surfaces.push(f)
    return f
  })
  const dir = Math.sign(pads[0].x - route[walk.entry].x)
  const bell = mark(pads[2], 'bell', 0, -0.87, { id, at: -10, dir, name: walk.name })
  return {
    ...walk,
    pads,
    dir,
    bell,
    from: route[walk.entry],
    to: surfaces.find((f) => f.index === walk.exit),
  }
}

// Each support carries the feet in the same fixed step as the mesh.
export function moveWalk(f, p, time, dt) {
  const { id, n } = f.walk
  if (n === 2) return
  const on = p.floor === f
  const phase = time * 1.67 + n * 2.7
  if (id === 0 || id === 2) {
    if (on && !f.loaded) f.pressure = id === 0 ? 1.38 : 0.76
    f.loaded = on
    const load = on ? (id === 0 ? 0.12 : 0.066) : 0
    f.pressure = (f.pressure || 0) + dt * ((load - f.sink) * 122 - 8.3 * (f.pressure || 0))
    f.sink += dt * f.pressure
    f.y = f.origin.y - f.sink
    if (id === 2) f.x = f.origin.x + Math.sin(phase) * 0.58
  } else if (id === 1) {
    f.y = f.origin.y + (n % 2 ? 0.484 : 0.23) * Math.sin(phase)
  } else {
    f.x = f.origin.x + 0.634 * Math.sin(phase)
    f.y = f.origin.y + 0.191 * Math.cos(phase)
  }
}

export function approachBell(stage, m, d, dt) {
  const { p, profile, time, level, w } = stage
  if (p.floor !== m.f || p.hidden || p.stagger || p.hang) return
  if (d > 1.82 || time - m.at < 0.64) return
  const previous = bellFound(w)
  if (!p.spin && !p.burst && p.z >= m.z && d < 1.014 && (p.paw || (!previous && p.moveAmount < 2.6))) {
    p.z = m.z + Math.sqrt(1.014 ** 2 - (m.x - p.x) ** 2)
    p.vz = Math.max(0, p.vz)
    d = 1.014
  }
  if (!p.spin && d > 1.448) return
  if (!stage.promptFor(m, previous ? 'Позвонить ещё раз' : 'Ударить в колокольчик', 'attack')) return
  if (p.paw > 0.182 && d > 0.78) {
    // Close the distance with a short step before extending the foreleg.
    const delta = Math.min(Math.max(0, d - 1.039), 3.94 * dt)
    p.yaw = angleBlend(p.yaw, Math.atan2(p.x - m.x, p.z - m.z) + 0.136, 43, dt)
    p.x += ((m.x - p.x) * delta) / d
    p.z += ((m.z - p.z) * delta) / d
    p.tapBell = { d: d - delta }
  }
  if (!((p.paw > 0.089 && p.paw <= 0.204) || p.spin > 0.06)) return
  m.at = time
  m.sign = p.x < m.x ? 1 : -1
  if (!previous) {
    m.found = true
    w.opened.push(token)
    const total = bellCount(profile)
    if (total === 4) profile.award('bells')
    profile.touch(true)
    stage.emit('keepsake', { name: m.name, total })
    stage.emit('aside', level.walk.line)
  }
  stage.emit('bell', m)
  stage.prompt = null
}
