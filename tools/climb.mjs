import { cat } from './rest.mjs'
import { Vector3 } from 'three'
import { pathToFileURL } from 'node:url'
import { movePlayer, createPlayer, posePlayer } from '../src/play/avatar.js'
const g = cat.skin.geometry
const pos = new Vector3()
const paws = cat.legs.map((l) => {
  const out = []
  for (let j = 0; j < g.attributes.position.count; j++) {
    pos.fromBufferAttribute(g.attributes.position, j)
    if (pos.y < 0.164 && Math.sign(pos.x) === l.s && pos.z < 0 === l.limb.front) out.push(j)
  }
  return out
})

import { platform, contains, animatePlatforms } from '../src/play/routes.js'
import { floorAt } from '../src/play/contour.js'
import { courses } from '../src/play/slate.js'
import { climbing } from '../src/play/climb.js'
const { abs, sin, cos, min, max, hypot, PI } = Math
const round = (x) => +x.toFixed(5)

export function climbTest({
  z = 0.34,
  x = 0,
  depth = 0.535,
  side = 0,
  f = platform(0, 'deck', 0, 0, -3, 8, 6),
  trace = false,
  phase = 0.81,
} = {}) {
  const p = createPlayer(f),
    level = { surfaces: [f], bounds: { minX: -64, maxX: 64, minZ: -64, maxZ: 64 }, catScale: 0.605 }
  const dt = 1 / 120
  const run = side
  const px = f.x + x,
    pz = f.z + f.d / 2 + z
  Object.assign(p, {
    z: pz,
    x: px,
    y: floorAt(f, px, pz) - depth,
    vy: -3.67,
    vz: -4.41 * cos(run),
    vx: -4.41 * sin(run),
    airAmount: 1,
    moveAmount: 5.511,
    floor: null,
    yaw: run,
    phase,
  })
  cat.root.scale.setScalar(level.catScale)
  const history = [],
    previous = []
  let minBend = 180,
    maxBend = 0,
    wrist = 0,
    slide = 0,
    gap = 0,
    inside = 0,
    clips = 0,
    planted = 0,
    air = 0,
    minToe = 1,
    frames = 0,
    miss = 0
  const events = []
  for (let i = 0; i < 80; i++) {
    movePlayer(p, level, { x: -sin(run), z: -cos(run) }, dt, (n) => events.push(n))
    if (!p.hang) break
    const h = p.hang
    const { feet } = climbing(p)
    posePlayer(p, cat)
    cat.root.updateMatrixWorld(true)
    cat.skeleton.update()
    let support = 0
    const foot = cat.legs.map(({ joints, limb, solution: q }, j) => {
      const end = joints.at(-1),
        v = end.center.clone()
      const center = v.clone().applyMatrix4(cat.root.matrixWorld)
      const target = feet[j]
      const flex = (q.flexion * 180) / PI,
        bend = (q.elbow * 180) / PI
      const tx = center.x - f.x,
        tz = center.z - f.z
      let low = 10,
        insideGap = 1
      for (const idx of paws[j]) {
        cat.skin.getVertexPosition(idx, pos).applyMatrix4(cat.root.matrixWorld)
        const offset =
          pos.y -
          floorAt(f, pos.x, pos.z) -
          (f.kind === 'tile' ? courses(f).sample(pos.x - f.x, pos.z - f.z) : 0)
        low = min(low, offset)
        if (contains(f, pos.x, pos.z, -0.001)) insideGap = min(insideGap, offset)
      }
      if (j < 2) {
        wrist = max(wrist, abs(flex))
        minBend = min(minBend, bend)
        maxBend = max(maxBend, bend)
      }
      const first = h.lead === (j % 2 ? -1 : 1)
      const held = h.u >= 0.181 && h.u <= (first ? 0.422 : 0.541)
      const down = h.u >= (first ? 0.686 : 0.789)
      const contact = j < 2 && (held || down)
      const slip = previous[j] && contact ? hypot(tx - previous[j].x, tz - previous[j].z) : 0
      const err = hypot(
        tx - h.lipX - level.catScale * (h.c * target.x + (target.z - h.q) * h.s),
        tz - h.lipZ - level.catScale * ((target.z - h.q) * h.c - target.x * h.s),
      )
      if (contact) {
        planted++
        support++
        gap = max(gap, abs(low))
        slide = max(slide, slip)
        miss = max(miss, err)
        if (contains(f, center.x, center.z)) inside++
      }
      {
        minToe = min(minToe, insideGap)
        if (insideGap < -0.012) clips++
      }
      previous[j] = contact ? { x: tx, z: tz } : null
      return [low, err, slip, flex, bend, insideGap]
    })
    if (trace && i % 2 === 0)
      console.log(i, ...[h.q, p.y - f.y, ...foot[0], ...foot[1].slice(0, 3), foot[2].at(-1)].map(round))
    if (h.u > 0.145 && support === 0) air++
    frames++
    animatePlatforms(level, p.t, dt, p)
  }
  return {
    minBend,
    maxBend,
    wrist,
    slide,
    gap,
    inside,
    clips,
    planted,
    air,
    minToe,
    frames,
    miss,
    events,
    landed: p.floor === f,
  }
}
if (import.meta.main) console.log(climbTest({ trace: !!process.env.TRACE }))

export function launchStudy(z = -1.162, trace = false) {
  const deck = platform(0, 'roof', 0, 0, 0, 7, 8)
  const flue = platform(1, 'chimney', -0.63, 0.47, -6.92, 3.8, 3.3)
  const p = createPlayer(deck),
    level = { surfaces: [deck, flue], bounds: { minX: -64, maxX: 64, minZ: -64, maxZ: 64 }, catScale: 0.605 }
  Object.assign(p, { z, x: -0.49, vz: -5.55, moveAmount: 5.55, phase: 0.626, t: 7.6 })
  cat.root.scale.setScalar(level.catScale)
  const history = [],
    events = []
  let grip = false,
    held = false,
    miss = 0,
    slip = 0,
    low = 1,
    wrist = 0,
    jump = 0,
    turn = 0
  const prev = []
  let last,
    angle = null
  for (let i = 0; i < 165; i++) {
    movePlayer(p, level, { jump: !i, z: i < 118 ? -1 : 0 }, 1 / 120, (msg) => events.push(msg))
    if (i < 52) continue
    posePlayer(p, cat)
    cat.root.updateMatrixWorld(true)
    cat.skeleton.update()
    let h = cat.head.center.clone().applyMatrix4(cat.root.matrixWorld)
    let change = last ? h.distanceTo(last) : 0
    last = h
    jump = max(jump, change)
    grip ||= !!p.hang
    const j = cat.legs[0]
    const q = j.solution
    let minPaw = 10
    for (const indices of paws)
      for (const idx of indices) {
        cat.skin.getVertexPosition(idx, pos).applyMatrix4(cat.root.matrixWorld)
        if (contains(flue, pos.x, pos.z)) minPaw = min(minPaw, pos.y - flue.y)
      }
    const delta = angle == null ? 0 : abs(q.elbow - angle)
    turn = max(turn, delta)
    angle = q.elbow
    wrist = max(wrist, abs((q.flexion * 180) / PI))
    low = min(low, minPaw)
    if (trace && i >= 59 && i <= 103)
      console.log(
        ...[
          i,
          p.hang?.u ?? 0,
          p.brink?.effort ?? 0,
          p.y,
          change,
          (q.elbow * 180) / PI,
          (delta * 180) / PI,
          (q.flexion * 180) / PI,
          minPaw,
        ].map(round),
      )
    if (i > 82 && p.floor === flue) break
  }
  return { z, grip, wrist, jump, turn: (turn * 180) / PI, low, last: p.lastFloor, events }
}
