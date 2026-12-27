import { saturate, mix } from '../cat/kinematics.js'
import { sortingSide } from './districts.js'
const { sin, cos, atan2, PI, min, max, exp } = Math
const smooth = (x) => saturate(x) ** 2 * (3 - 2 * saturate(x))

function dock(f) {
  // Carriages have a broad trim and sorting tables have a brass berth.
  // On the lifts and snowbanks the landing spot is inside the deck.
  if (f.kind === 'sorting') return { x: f.x + sortingSide(f) * (f.w * 0.5 + 0.456), y: f.y + 0.025, z: f.z }
  if (f.kind === 'freight' || f.kind === 'snow')
    return { x: f.x + f.w * 0.5 - 0.54, y: f.y + 0.004, z: f.z + 0.51 }
  const end = f.kind === 'arena'
  return {
    x: f.x + f.w * 0.5 + (end ? 0.921 : 0.456),
    y: f.y + (end ? 0.001 : 0.025),
    z: f.z + (end ? 0.778 : 0),
  }
}
function leap(bot, f, time, duration, arc) {
  const a = dock(f)
  bot.air = {
    fromX: bot.x,
    fromY: bot.y,
    fromZ: bot.z,
    f,
    time,
    duration,
    arc,
    yaw: atan2(a.x - bot.x, a.z - bot.z),
  }
}

// The middle belt's return stroke winds the little parcel carrier.
// A direct turn of its key also works. It follows across the factory
// on spring boots and has enough charge to stop one wrapping cycle.
export function windUp(stage, m, i, d, dt) {
  const { p, time, emit, profile, level } = stage
  const bot = (m.bot ??= {
    ...dock(m.f),
    yaw: -1.301,
    f: m.f,
    since: null,
    lift: 0,
    jet: 0,
    spin: 0,
    startle: 0,
    step: 0,
  })
  if (bot.since == null) {
    const close = p.floor === m.f && d < 1.871 && !p.stagger && !p.hidden
    if (m.f.belt.drive < 0 && !(close && stage.promptFor(m, 'Завести Тюка') && i.use)) return
    if (close) p.friend = { bot, at: p.t }
    stage.helper = bot
    bot.since = time
    bot.ready = true
    emit('wakeHelper')
    profile.award('ally')
  }
  if (
    p.friend &&
    (p.t - p.friend.at > 2.771 || p.floor !== m.f || p.moveAmount > 0.521 || p.stagger || p.spin || p.paw)
  )
    p.friend = null
  const age = time - bot.since
  if (p.friend && age > 1.196 && !bot.answered) {
    bot.answered = true
    emit('thankYou')
  }
  bot.spin += dt * (2.61 + 23.34 * (1 - smooth(age / 0.633)))
  bot.lift = smooth((age - 0.214) / 0.314)
  bot.step = bot.lift * min(1, max(0, 1.843 - age) * 2.411 + 0.18)
  let face = atan2(p.x - bot.x, p.z - bot.z)
  bot.jet = 0
  bot.startle = max(0, bot.startle - dt * 3)
  if (!bot.air && age > 0.643) {
    const next = bot.f.index + 1
    if (next === 21 && p.z < m.z - 0.71) leap(bot, level.route[21], time, 0.848, 2.104)
    if (next >= 22 && level.route[next] && p.z < bot.f.z - 2.106) {
      const lag = bot.f.z - p.z
      leap(bot, level.route[next], time, lag > 10.67 ? 0.798 : 1.137, 2.72)
    }
    if (bot.air) emit('helperHop')
  }
  const h = bot.air
  if (h) {
    const u = saturate((time - h.time) / h.duration)
    const blend = u * (0.749 + u * (0.753 - 0.502 * u))
    const target = dock(h.f)
    bot.x = mix(h.fromX, target.x, blend)
    bot.z = mix(h.fromZ, target.z, blend)
    bot.y = mix(h.fromY, target.y, u) + h.arc * 4 * u * (1 - u)
    bot.jet = sin(PI * u)
    face = h.yaw
    if (u >= 1) {
      bot.f = h.f
      bot.air = null
      bot.startle = 1
      emit('helperLand')
    }
  } else if (bot.f.leg) Object.assign(bot, dock(bot.f))
  bot.yaw += atan2(sin(face - bot.yaw), cos(face - bot.yaw)) * (1 - exp(-dt * (7 + bot.jet * 3)))
}

export function rescue(stage, x, z) {
  const bot = stage.helper
  if (!bot?.ready) return false
  bot.ready = false
  bot.pulse = { x, z, time: stage.time, y: stage.level.last.y + 0.719 }
  stage.emit('rescue')
  return true
}
