import { toys, march } from './flotilla.js'
import { hidingPrompt } from './cardboard.js'
import { bellFound } from './bells.js'
import { sideA, wax, switchRecord, rewind } from './records.js'
import { hinges, ready, study, chairMark, displayMotion } from './cabinet.js'
import { china, beginReach, drop, lineUp, right, rolling, swipe, nearTable } from './china.js'
import { invite, approach } from './lounge.js'
import { edges } from './upholstery.js'
import { consult, confer } from './mentor.js'
import { CHAIR_COUNT, SEASONS } from '../core/catalog.js'
import { IN_LOFT } from '../core/collection.js'
import { createPlayer, hide, movePlayer, planar, spawn } from './avatar.js'

export const PORTALS = [-4.92, -1.64, 1.64, 4.92]
export { ADVICE } from './mentor.js'
function surface(kind, index, x, y, z, w, d, solid = true) {
  return { kind, index, x, y, z, w, d, solid, tags: [], dx: 0, dy: 0, dz: 0 }
}
export function apartment() {
  const floor = surface('floor', 0, 0, 0, 1.2, 22, 17, false)
  const shelf = surface('shelf', 1, 0, 1.44, -4.909, 13.8, 3.354)
  const books = surface('books', 2, -0.12, 0.832, -2.841, 2.67, 1.11)
  const chair = surface('chair', 3, -7.77, 1.13, -1.48, 3.2, 2.59)
  const table = surface('table', 4, -5.89, 0.792, 2.31, 3.25, 1.86)
  const footstool = surface('seat', 5, 7.58, 0.885, 0.69, 2.31, 1.88)
  const stool = surface('paint', 6, 7.916, 1.12, -2.974, 1.783, 2.088)
  const padding = edges(chair)
  const surfaces = [floor, shelf, books, chair, table, footstool, stool, ...padding]
  const bounds = { minX: -9.24, maxX: 9.19, minZ: -4.09, maxZ: 6.25 }
  const portals = PORTALS.map((x, id) => ({ x, id, z: -3.799, y: shelf.y, type: 'portal' }))
  const marks = [
    { type: 'maz', x: chair.x + 0.57, y: chair.y, z: chair.z + 0.38, r: 2.79, label: 'Послушать Маз' },
    { type: 'box', x: 4.83, y: 0, z: 2.98, r: 1.55, label: 'Спрятаться в коробке' },
    {
      type: 'nap',
      f: footstool,
      x: footstool.x,
      y: footstool.y,
      z: footstool.z,
      r: 2.114,
      label: 'Поспать у батареи',
    },
    chairMark(floor),
    sideA(),
    { type: 'easel', x: 7.89, y: 0, z: -3.86, r: 1.84, label: 'Рассмотреть альбом' },
    { type: 'nightBook', x: -2.939, y: 0, z: 0.72, r: 1.442, label: 'Открыть Книгу снов' },
    { type: 'album', x: 0, y: 0, z: 5.86, r: 1.1, label: 'Книга путешествий' },
  ]
  const trinkets = china(table, stool)
  return {
    id: -1,
    bounds,
    edges: padding,
    catScale: 0.654,
    loft: true,
    floor,
    shelf,
    books,
    chair,
    table,
    footstool,
    stool,
    surfaces,
    portals,
    marks,
    trinkets,
    boxes: marks.filter((m) => m.type === 'box'),
  }
}
// Each scattering area has a stable address. Picking up a group or reloading
// the game cannot move a remaining part underneath a different piece of furniture.
export const recovery = [
  [
    [-4.726, -1.827],
    [-3.109, -0.297],
    [-5.978, 0.372],
    [-3.273, 2.733],
    [-6.484, 4.817],
    [-1.385, 4.368],
  ],
  [
    [-2.534, -1.819],
    [-4.718, -0.121],
    [-1.162, 0.287],
    [-2.533, 1.377],
    [-4.248, 4.079],
    [-2.881, 5.787],
  ],
  [
    [2.213, -1.684],
    [0.667, -0.634],
    [2.385, 0.612],
    [1.369, 2.211],
    [0.369, 4.478],
    [3.784, 4.836],
  ],
  [
    [4.919, -1.762],
    [5.488, 0.32],
    [3.889, -0.321],
    [3.116, 2.423],
    [2.066, 5.576],
    [6.212, 4.614],
  ],
]
export function roomPickups(profile) {
  const result = []
  for (const [id, world] of profile.data.worlds.entries()) {
    const bins = recovery[id].map(() => [])
    for (const [k, status] of world.parts.entries()) {
      if (status === IN_LOFT) bins[k % bins.length].push(k)
    }
    for (const [index, ids] of bins.entries()) {
      if (!ids.length) continue
      const [x, z] = recovery[id][index]
      result.push({
        x,
        y: 0.24,
        z,
        id,
        ids,
        index,
        seed: 2371 * (1 + id) + index * 79,
        collected: false,
        anim: 0,
        kind: 'pile',
      })
    }
  }
  return result
}
export class Loft {
  constructor(profile, emit = () => {}, returnId = -1) {
    const a = (this.level = apartment())
    this.profile = profile
    this.id = -1
    this.p = createPlayer(a.floor)
    this.time = 0
    this.emit = emit
    this.prompt = null
    this.focusId = returnId
    this.remarked = new Set()
    this.mazLine = 0
    this.talking = 0
    this.chairsDown = -1
    this.deck = wax(a.marks.find((m) => m.type === 'gramophone'))
    this.cabinet = hinges(this)
    this.toys = toys(profile)
    this.items = roomPickups(profile)
    const p = this.p
    p.x = returnId >= 0 ? PORTALS[returnId] : -0.18
    p.z = returnId >= 0 ? -1.57 : 2.51
    p.yaw = returnId >= 0 ? Math.PI - 0.33 : 0
  }
  get completeChairs() {
    return this.profile.chairs === 4 * CHAIR_COUNT
  }
  promptAt(m) {
    if (
      m.type === 'gramophone' &&
      (this.deck.change < 0.647 || !['shelf', 'tuft'].includes(this.p.floor?.kind))
    )
      return
    if (m.type === 'chairs' && !ready(this)) return
    if (m.type === 'easel' && this.profile.data.awards.includes('signature'))
      m.label = 'Рассмотреть «Сообщниц»'
    if (m.type === 'nap' && (!this.p.floor || (this.p.floor !== this.level.floor && this.p.floor !== m.f)))
      return
    if (m.dropped || (m.type === 'box' && this.p.floor !== this.level.floor)) return
    const d = planar(m, this.p)
    if (d > (m.r ?? 2.38)) return
    if (m.type === 'portal' && Math.abs(m.x - this.p.x) > 1.65) return
    if (this.prompt && d > this.prompt.distance) return
    if (m.kind === 'pot' && this.prompt?.m.type === 'nap' && this.p.floor === this.level.floor) {
      // This narrow aisle serves two opposite destinations. Prefer the
      // one the cat is looking at when both are within a short leap.
      const facing = (q) =>
        ((this.p.x - q.x) * Math.sin(this.p.yaw) + (this.p.z - q.z) * Math.cos(this.p.yaw)) /
        Math.max(0.001, planar(this.p, q))
      if (facing(this.prompt.m) > 0.6 && facing(m) < 0.6) return
    }
    const label = m.type === 'portal' ? SEASONS[m.id].stage : m.label
    this.prompt = { m, distance: d, label, id: m.type === 'breakable' ? 'attack' : 'use' }
  }
  break(m) {
    drop(this, m)
  }
  doAction(m) {
    const { p, profile } = this
    switch (m.type) {
      case 'portal':
        this.emit('portal', m.id)
        break
      case 'maz':
        consult(this)
        break
      case 'gramophone':
        switchRecord(this)
        break
      case 'nightBook':
        this.emit('nightBook')
        break
      case 'album':
        this.emit('journal')
        break
      case 'easel':
        this.emit(profile.data.awards.includes('signature') ? 'picture' : 'journal')
        break
      case 'nap':
        invite(this, m, m.f, m.x + 0.142, m.z - 0.074, 2.067)
        break
      case 'chairs':
        study(this, m)
        break
      case 'box':
        hide(p, m)
        this.emit('box', m)
        break
      case 'breakable':
        m.dropped ? right(this, m) : lineUp(this, m)
        break
    }
  }
  step(dt, i = {}) {
    const { p, level } = this
    this.time += dt
    this.prompt = null
    this.talking = Math.max(0, this.talking - dt)
    rolling(this, dt)
    rewind(this, i, dt)
    if (displayMotion(this, dt, i)) return
    const hidden = p.hidden,
      oldFloor = p.floor
    if (approach(this, i, dt, (v) => beginReach(this, v))) return
    swipe(this, i, dt)
    const keys = p.caper ? {} : i
    movePlayer(p, level, keys, dt, this.emit)
    march(this, i, dt)
    if (p.caper) return
    confer(this, i, dt)
    if (p.y < -0.53) spawn(p, level.floor)
    if (p.sleep) return
    for (const it of this.items) {
      if (it.anim > 0) it.anim = Math.max(0, it.anim - dt * 1.168)
      if (it.collected || planar(it, p) > 1.13 || p.y > 1.5) continue
      const count = this.profile.collect(it.id, it.ids, IN_LOFT)
      it.collected = true
      it.anim = 1
      if (count) {
        this.emit('piece', { it, count, combo: 0 })
        this.emit('recover', { id: it.id, count })
      }
    }
    if (p.hidden) {
      this.prompt = hidingPrompt(p)
      p.hidden.besideMaz = planar(p, level.chair) < 3.31
      if (!p.hidden.delivered && p.hidden.besideMaz) {
        p.hidden.delivered = true
        this.profile.award('delivery')
        this.profile.touch(true)
        this.emit('aside', 'Я заказывала тунца. Ты хоть чек сохранила?')
      }
      return
    }
    for (const m of level.portals) {
      this.promptAt(m)
      if (
        p.floor === level.shelf &&
        Math.abs(p.x - m.x) < 1.49 &&
        bellFound(this.profile.data.worlds[m.id]) &&
        (i.paw || i.spin) &&
        this.time - (m.bellAt ?? -10) > 0.64
      ) {
        m.bellAt = this.time
        this.emit('bell', m)
      }
    }
    for (const m of level.marks) this.promptAt(m)
    nearTable(this, i, oldFloor)
    if (i.use && !hidden && this.restEnd !== p.t && this.prompt) this.doAction(this.prompt.m)
  }
}
