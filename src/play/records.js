import { SEASONS } from '../core/catalog.js'
import { planar, shortest } from './avatar.js'
import { clamp, saturate } from '../cat/kinematics.js'

const { max, hypot, PI, atan2 } = Math
export const playerDeck = { x: -7.692, y: 1.886, z: -5.176 }
export const sleeve = [
  ['loft', 'Утро в мансарде', 0xcf4131],
  ['record', 'Тустеп для двух хвостов', 0xf3b22d],
  ...SEASONS.map((s) => [s.key, s.stage, s.color]),
  ['boss', 'Большая охота', 0x943751],
  ['finale', 'Четыре сезона', 0x3da899],
]
export function catalogue(profile) {
  const found = [0, 1]
  for (const [i, w] of profile.data.worlds.entries()) {
    if (w.boss || w.furthest > 0 || w.chairs.length || w.parts.some(Boolean)) found.push(i + 2)
  }
  if (profile.data.worlds.some((w) => w.boss)) found.push(6)
  if (profile.data.ending) found.push(7)
  return found
}
export function sideA() {
  return { type: 'gramophone', x: -6.987, y: 1.741, z: -4.533, r: 1.748, label: 'Завести граммофон' }
}

export function wax(m) {
  return { slot: 0, next: 0, mark: m, change: 4, cue: -14, spin: 0, playing: 0, last: 14 }
}
export function switchRecord(stage) {
  const d = stage.deck
  if (d.change < 0.647) return
  const playlist = catalogue(stage.profile)
  d.next = playlist[(playlist.indexOf(d.slot) + 1) % playlist.length]
  d.change = 0
  d.cue = -14
  stage.emit('needle', sleeve[d.next][0])
  stage.p.showOff = stage.p.consult = null
  stage.p.idle = 0
  stage.prompt = null
}

export function rewind(stage, i, dt) {
  const d = stage.deck,
    p = stage.p
  if (d.change < 0.291 && d.change + dt >= 0.291) {
    d.slot = d.next
    const [name, title] = sleeve[d.slot]
    d.mark.label = 'Сменить пластинку'
    d.cue = stage.time
    stage.emit('music', { name, record: true, fade: 0.253, loop: true })
    stage.emit('hint', 'Сейчас играет «' + title + '»')
  }
  d.change += dt
  const slow = saturate(1 - Math.abs(d.change - 0.297) * 3.764)
  d.playing += (1 - slow - d.playing) * (1 - Math.exp(-dt * 12.448))
  d.spin = (d.spin + dt * PI * 2 * 1.3 * d.playing) % (PI * 2)
  d.last = stage.time - d.cue
  if (
    i.jump ||
    i.paw ||
    i.dash ||
    i.spin ||
    hypot(i.x || 0, i.z || 0) > 0.114 ||
    p.visit ||
    p.hidden ||
    p.recoil ||
    p.rest ||
    p.consult ||
    !p.floor ||
    planar(p, d.mark) > 2.073
  ) {
    p.vinyl = null
    if (d.last < 4.417) d.cue = -14
    return
  }
  if (
    d.last >= 0 &&
    d.last < 3.884 &&
    d.slot === 1 &&
    p.floor === stage.level.shelf &&
    !p.paw &&
    !p.burst &&
    !p.spin
  ) {
    if (!p.vinyl) {
      const turn = shortest(2.238 - p.yaw)
      const dx = -6.082 - p.x,
        dz = -3.837 - p.z
      const pairs = max(1, Math.ceil(Math.abs(turn) / 0.511 + hypot(dx, dz) / 0.298))
      p.vinyl = {
        yaw: p.yaw,
        turn,
        pairs,
        duration: (pairs + 0.5) * 0.191,
        x: p.x,
        z: p.z,
        dx,
        dz,
        scale: stage.level.catScale,
      }
    }
    const v = p.vinyl
    v.age = d.last
    v.step = saturate(v.age / v.duration) * (v.pairs + 0.5)
    const progress = v.step / (v.pairs + 0.5)
    p.yaw = v.yaw + v.turn * progress
    p.x = v.x + v.dx * progress
    p.z = v.z + v.dz * progress
    p.vx = p.vz = 0
    v.heading = p.yaw
    const yaw = atan2(p.x - playerDeck.x, p.z - playerDeck.z)
    v.look = clamp(shortest(yaw - p.yaw), -1.11, 1.11)
    v.audience = clamp(shortest((p.viewer ?? PI) - p.yaw), -1.51, 1.51)
    p.idle = 0
    p.showOff = null
  } else p.vinyl = null
}
