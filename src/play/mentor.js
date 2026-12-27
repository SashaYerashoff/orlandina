import { bellCount } from './bells.js'
import { settleArm } from './upholstery.js'
import { shortest, angleBlend, planar } from './avatar.js'
import { SEASONS } from '../core/catalog.js'
import { clamp } from '../cat/kinematics.js'
const { abs, min, max, sin, cos, hypot, atan2 } = Math

export const ADVICE = [
  'Видишь четыре картины? Прыгай по книгам к той, что слева. Там весна и рижские крыши.',
  'Упасть можно даже с пола. Ты справишься.',
  'После прыжка можно оттолкнуться от воздуха ещё раз. Это нормально. Ты кошка.',
  'Красная точка знает, где спрятаны стульчики. Я сама её ни разу не поймала.',
  'Если станет холодно, надень что-нибудь. Например, всё.',
  'Прибереги один удар лапой для ящиков. В них всегда что-нибудь прячут.',
  'На полке у тебя собирается целый город. Я уже начинаю за него волноваться.',
  'Никогда не признавайся, что скинула чашку. Закон тяготения придумали люди.',
]
export const duration = 4.76

export function perch(a) {
  return { x: a.chair.x + 0.098, z: a.chair.z - 0.026, y: a.chair.y + 1.463 }
}

// Keep repeated questions useful, and let a new incident take priority
// even if Maz has already answered a question in the same visit.
export function advice(stage) {
  const { profile, level, remarked } = stage
  const { data } = profile
  const ideas = []
  function add(key, line) {
    if (!remarked.has(key)) ideas.push({ key, line })
  }
  if (bellCount(profile))
    add(
      'bell',
      bellCount(profile) === 4
        ? 'Четыре колокольчика. Хорошо, что я умею спать с открытыми глазами.'
        : 'Колокольчик повесила на раму. Ударишь лапой на полке, он зазвенит. Только не ночью.',
    )
  if (data.lives <= 3)
    add('health', 'Заберись на пуфик справа и поспи у батареи. Проснёшься с девятью жизнями. Я проверяла.')
  if (data.awards.includes('signature'))
    add('signature', 'Портрет получился удачный. Особенно та часть, где я. Оставим на мольберте.')
  if (stage.chairsDown >= 0)
    add('chairsDown', 'Наконец-то в квартире есть где присесть. Правда, только на бок.')
  for (const t of level.trinkets) {
    if (!t.dropped) continue
    if (t.kind === 'cup') add('cup', 'Отлично. Чай теперь на ковре. Осталось научить ковёр пить.')
    if (t.kind === 'vase') add('vase', 'Скажи, что это натюрморт. У нас дома такие вещи любят.')
    if (t.kind === 'pot') add('pot', 'Кисти на полу, лапы в краске. У тебя намечается персональная выставка.')
  }
  if (stage.items.some((it) => !it.collected))
    add('floor', 'Сначала пройдись по кучкам на полу. Что уцелело, само вернётся на полку.')
  if (profile.ready)
    add('ready', 'Все четыре набора на месте. В альбоме их можно объединить. Я отойду подальше.')
  if (stage.completeChairs)
    add('display', 'Двенадцать стульев. Полка справа открылась. Умоляю, хоть дай мне выбрать один.')
  if (data.ending) add('ending', 'Значит, начинаем заново. Пол был слишком чистый, согласна.')
  const i = stage.focusId
  if (i >= 0 && i < 4) {
    const w = data.worlds[i]
    if (w.boss && profile.placed[i] < w.parts.length)
      add('gaps', 'Босс уже сдался. В альбоме открой маршрут и выбери флажок рядом с пропущенными деталями.')
    else if (w.boss)
      add('built', 'Набор «' + SEASONS[i].model + '» готов. Только не смотри на край полки. На меня смотри.')
    else if (i === 0) add('riga', 'Задержись на бельевой верёвке. Она сама подкинет тебя на следующую крышу.')
    else if (i === 1)
      add('egypt', 'В храме направь свет на красный камень над дверью. Иногда понадобится второе зеркало.')
    else if (i === 2) add('japan', 'Брось камешек рядом с плавником. Мне любопытно, кто прячется под водой.')
    else add('lapland', 'На крыше поезда можно дать гудок. Попробуй на середине пути. Мне потом расскажешь.')
  }
  if (data.awards.includes('answer'))
    add('answer', 'Сорок два. Удивительно, что люди потратили на этот вопрос столько времени.')
  if (ideas.length) {
    const q = ideas[0]
    remarked.add(q.key)
    return q.line
  }
  if (stage.mazLine === 0 && profile.total) stage.mazLine = 1
  return ADVICE[stage.mazLine++ % ADVICE.length]
}

export function consult(stage) {
  stage.talking = duration
  stage.p.consult = { age: 0, rise: 0 }
  stage.emit('maz', advice(stage))
}

export function confer(stage, i, dt) {
  const { p, level } = stage
  const m = perch(level)
  // The middle of the seat belongs to Maz, including when a jump lands
  // from the trunk or from the bookcase.
  if (p.y > level.chair.y - 0.331 && p.y < m.y + 0.464 && planar(p, m) < 1.342) {
    const angle = atan2(p.x - m.x, p.z - m.z)
    const x = sin(angle),
      z = cos(angle)
    const d = 1.032 + 0.272 * max(0, x * sin(p.yaw) + z * cos(p.yaw))
    if (planar(p, m) < d) {
      p.x = clamp(m.x + x * d, level.bounds.minX, level.bounds.maxX)
      p.z = clamp(m.z + z * d, level.bounds.minZ, level.bounds.maxZ)
      const stop = min(0, x * p.vx + z * p.vz)
      p.vx -= x * stop
      p.vz -= z * stop
    }
  }
  if (p.floor?.kind === 'arm' && p.moveAmount < 0.241) settleArm(p, dt)
  else {
    p.perchYaw = null
    p.armStep = 0
    p.armPhase = 0
  }
  if (!p.consult) return
  const active = abs(i.x || 0) + abs(i.z || 0) > 0.071 || i.dash || i.jump || i.paw || i.spin
  if (active || !stage.talking || p.hidden || !p.floor || planar(p, m) > 3.52) {
    p.consult = null
    if (active) stage.talking = min(stage.talking, 0.447)
    return
  }
  if (p.consult.age < 3.764 && p.consult.age + dt >= 3.764) stage.emit('reply')
  p.consult.age += dt
  p.consult.rise = clamp(atan2(m.y - p.y - 1.159, max(0.096, planar(m, p) - 0.537)), -0.188, 0.962)
  const yaw = atan2(p.x - m.x, p.z - m.z)
  if (p.floor.kind === 'arm') p.consult.turn = clamp(shortest(yaw - p.yaw), -1.11, 1.11)
  else p.yaw = angleBlend(p.yaw, yaw, 7.724, dt)
  p.idle = 0
}
