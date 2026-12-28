// Three airborne shortcuts per world. Platforms, the ring centres and the
// paper plane share one path in the fixed physics clock.
const { abs, sin, cos, PI, exp, max, min } = Math
export const steeringLimit = 2.179
export const ringTolerance = 1.064
const clip = (x, r = 1) => max(-r, min(r, x))
const mix = (a, b, t) => a + (b - a) * t
const ease = (t) => t * t * (3 - 2 * t)
const postalNames = [
  ['Яблочный рынок', 'Канальный трамвайчик', 'Портовый кран'],
  ['Финиковая роща', 'Солнечная ладья', 'Весы Анубиса'],
  ['Бумажный змей', 'Алый фонарь', 'Барабан тайко'],
  ['Срочная доставка', 'Северное сияние', 'Часы Санты'],
]
export const replies = [
  [
    'Заказала три яблока. Зачем ты прислала целый рынок?',
    'Сухие лапы, мокрая марка. Справедливо.',
    'У меня на подоконнике чайка. Больше не пиши.',
  ],
  ['В конверте песок. Точно от тебя.', 'Лодка на марке хороша. Рыба где?', 'Весы? Даже открывать не буду.'],
  [
    'Змей долетел. Нитку я оставила себе.',
    'Светильник поставлю у кресла. Не трогай.',
    'Барабан почтой? Придётся переезжать.',
  ],
  [
    'Упаковка хорошая. Коробка ещё лучше.',
    'Будешь дома, выключи небо. Мешает спать.',
    'И всё-таки ужин был два часа назад.',
  ],
]
export const stampName = (id, n) => postalNames[id][n]
export const stamped = (w, n) => w.opened.includes('mail-' + n)
export const stampCount = (w) => [0, 1, 2].filter((n) => stamped(w, n)).length
export const totalStamps = (p) => p.data.worlds.reduce((sum, w) => sum + stampCount(w), 0)

export function mailPoint(lane, t) {
  const u = ease(t),
    { origin: o } = lane.plane,
    d = lane.to
  // Leave the platform straight, turn away from the parapet then set
  // down just inside the leading edge of the next checkpoint.
  const cross = ease(max(0, min(1, (t - 0.18) / 0.77)))
  const height = sin(PI * t)
  return {
    x: mix(o.x, d.x, cross) - lane.dir * height * 1.17,
    y: mix(o.y, d.y + 0.57, u) + height * (lane.id === 3 ? 2.36 : 3.37),
    z: mix(o.z, d.z + 1.47, u),
  }
}

export function makeLanes(id, junction, route, surfaces, items, platform, mark) {
  return [1, 8, 15].map((leg, n) => {
    const from = route[junction + leg]
    const to = route[from.index + 6]
    const dir = (id % 2 ? -1 : 1) * (n === 1 ? -1 : 1)
    const lane = { id, dir, n, from, to, name: stampName(id, n), rings: [], duration: 4.27 + n * 0.37 }
    from.fork = lane
    const base = from.y
    const shape = [
      [5.47, 0.58, 3.57, 3.11, 3.35],
      [6.68, 1.11, 9.02 + n * 0.19, 3.14, 3.34],
      [6.31, 1.76, 14.81 + n * 0.33, 3.46, 3.96],
    ]
    lane.pads = shape.map(([x, h, z, w, d], k) => {
      const f = platform(
        300 + n * 10 + k,
        k === 2 ? 'plane' : 'airpost',
        dir * x,
        base + h,
        from.z - z,
        w,
        d,
        'airpost',
      )
      f.branchOf = from.index
      f.lane = { lane, k }
      surfaces.push(f)
      return f
    })
    lane.plane = lane.pads[2]
    lane.letter = mark(lane.plane, 'post', 0, 0, { lane })
    // A successful delivery collects the pieces on the route it replaces.
    // These are references, never a second set of collectible IDs.
    lane.fares = items.filter(
      (it) => it.f.index > from.index && (it.f.index < to.index || (it.f === to && it.prev)),
    )
    const sequence = [[0.49], [0.368, 0.682], [0.312, 0.529, 0.751]][n]
    lane.rings = sequence.map((t, i) => {
      const { x, y, z } = mailPoint(lane, t)
      const offset = dir * (i % 2 ? 1 : -1) * 1.69
      return { t, x: x + offset, offset, y: y + 0.68, z, i, state: 0 }
    })
    return lane
  })
}

export function resetMail(lane) {
  lane.u = lane.shift = lane.speed = lane.flying = lane.returnAt = 0
  for (const ring of lane.rings) ring.state = 0
  const f = lane.plane
  Object.assign(f, f.origin, { tiltX: 0, dx: 0, dy: 0, dz: 0, disabled: false })
}

export function flightMotion(f, time) {
  const { lane, k } = f.lane
  const n = lane.n
  const pulse = time * 1.94 + f.index * 2.83
  if (k === 2) {
    if (lane.returnAt) {
      if (time >= lane.returnAt) resetMail(lane)
    } else if (lane.flying) {
      const t = lane.u
      const pt = mailPoint(lane, t)
      const steer = 1 - ease(clip(max(0, t - 0.78) / 0.215))
      f.x = pt.x + lane.shift * steer
      f.y = pt.y
      f.z = pt.z
      f.tiltX = -lane.speed * 0.034 * steer
    } else {
      f.y = f.origin.y + 0.094 * sin(pulse * 0.829)
    }
  } else if (n === 0) {
    f.y = f.origin.y + 0.103 * sin(pulse)
  } else if (n === 1) {
    f.x = f.origin.x + 0.576 * cos(pulse * 0.91)
    f.y = f.origin.y + 0.177 * sin(pulse)
  } else {
    f.x = f.origin.x + (k ? 0.596 : 0.21) * sin(pulse * 0.757)
    f.y = f.origin.y + 0.392 * cos(pulse)
  }
}

export function recoverFare(stage, items) {
  const haul = []
  for (const it of items)
    if (!it.collected) {
      it.collected = true
      it.anim = 0
      haul.push(...it.ids)
    }
  const count = stage.profile.collect(stage.id, haul)
  if (count) stage.emit('recover', { count })
  return count
}

function deliver(stage, lane) {
  const { id, n } = lane
  const score = lane.rings.filter((r) => r.state > 0).length
  if (stage.sprint) {
    if (score === lane.rings.length) stage.sprint.reward(lane)
    return
  }
  if (score !== lane.rings.length) {
    stage.emit(
      'hint',
      'Печати · ' + score + ' из ' + lane.rings.length + '. Повторить рейс можно с прошлого флажка.',
    )
    return
  }
  const first = !stamped(stage.w, n)
  if (first) stage.w.opened.push('mail-' + n)
  const count = recoverFare(stage, lane.fares)
  if (first) {
    stage.emit('postage', { index: id * 3 + n, name: lane.name, total: totalStamps(stage.profile) })
    stage.emit('aside', replies[id][n])
    if (totalStamps(stage.profile) === 12) stage.profile.award('postmaster')
  } else stage.emit('hint', 'Доставка без промахов!')
  if (first || count) stage.profile.touch(true)
}

export function airInput(stage, dt, i) {
  const { p } = stage
  const lane = stage.flight
  if (!lane) return i
  const { plane: f } = lane
  if (p.floor !== f) {
    resetMail(lane)
    stage.flight = null
    return i
  }
  p.idle = 0
  lane.u = min(1, lane.u + dt / lane.duration)
  const aim = clip(i.x || 0)
  lane.speed += (aim * 6.92 - lane.speed) * (1 - exp(-dt * 12.7))
  const next = lane.shift + dt * lane.speed
  lane.shift = clip(next, steeringLimit)
  if (abs(next) > steeringLimit) lane.speed = 0
  for (const ring of lane.rings) {
    if (!ring.state && lane.u >= ring.t) {
      const d = abs(lane.shift - ring.offset)
      ring.state = d < ringTolerance ? 1 : -1
      stage.emit(ring.state === 1 ? 'frank' : 'missedPost', ring)
    }
  }
  if (lane.u >= 1) {
    lane.flying = false
    lane.returnAt = stage.time + 1.32
    f.disabled = true
    p.vx = p.vz = p.vy = p.queue = 0
    stage.flight = null
    deliver(stage, lane)
    return {}
  }
  // Ease the cat to the fold without snapping her paws to the centre.
  const x = clip((f.x - p.x) * 2.87 - p.vx * 0.12)
  const z = clip((f.z - p.z) * 2.99 - p.vz * 0.12)
  if (abs(x) + abs(z) < 0.104) {
    p.yaw += Math.atan2(-sin(p.yaw), cos(p.yaw)) * (1 - exp(-dt * 12))
    return {}
  }
  return { x, z }
}

export function postOffice(stage, m, i) {
  const { p } = stage
  const { lane } = m
  if (p.floor !== m.f || stage.flight || lane.returnAt || p.hang || p.stagger) return
  if (!stage.promptFor(m, 'Запустить самолётик') || !i.use) return
  stage.flight = lane
  lane.flying = true
  p.vx = p.vz = p.queue = p.burst = p.paw = p.spin = 0
  p.invuln = lane.duration + 0.56
  stage.emit('paperFlight', lane)
  stage.prompt = null
}
