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
export function leapTest(mode = 'run', report) {
  const f = { x: 0, y: 0, z: 0, w: 8, d: 64, dx: 0, dy: 0, dz: 0, tags: [], index: 0 }
  const p = createPlayer(f),
    level = { surfaces: [f], bounds: { minX: -64, maxX: 64, minZ: -64, maxZ: 64 }, catScale: 0.605 }
  const dt = 1 / 120
  const run = mode === 'up' ? 0 : -1
  cat.root.scale.setScalar(level.catScale)
  const history = [],
    previous = []
  for (let i = -54; i < 203; i++) {
    const jump = !i || (i === 43 && mode === 'double') || (i === 70 && mode === 'late')
    const z = mode === 'stop' && i > 54 ? 0 : run
    movePlayer(p, level, { jump, z, shortJump: mode === 'short' && i === 5 }, dt)
    if (i < -2) continue
    posePlayer(p, cat)
    cat.root.updateMatrixWorld(true)
    cat.skeleton.update()
    const foot = cat.legs.map(({ joints, limb, solution: q }, j) => {
      const end = joints.at(-1),
        v = end.center.clone()
      const speed = previous[j] ? previous[j].distanceTo(v) : 0
      previous[j] = v
      let min = Infinity
      for (const idx of paws[j]) {
        cat.skin.getVertexPosition(idx, pos)
        min = Math.min(min, pos.y)
      }
      return {
        gap: p.y + min * level.catScale,
        high: v.y,
        z: v.z,
        speed,
        carpus: (q.flexion * 180) / Math.PI,
        bend: (q.elbow * 180) / Math.PI,
      }
    })
    const frames = {
      i,
      vy: p.vy,
      y: p.y,
      hit: p.jumpArc?.touch != null,
      ground: !!p.floor,
      pitch: p.jumpArc?.tilt,
      lead: p.jumpArc?.lead ?? 1,
      foot,
    }
    history.push(frames)
    if (report) report(p, cat, frames)
    if (i > 22 && p.floor && !p.jumpArc) break
  }
  return history
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  for (const mode of process.argv.slice(2).length
    ? process.argv.slice(2)
    : ['run', 'up', 'double', 'stop', 'late', 'short']) {
    const list = leapTest(mode)
    const hit = list.find((f) => f.hit)
    const all = list.flatMap((f) => f.foot.map((data, j) => ({ ...data, j, i: f.i })))
    const max = (key) => all.reduce((a, b) => (a[key] > b[key] ? a : b))
    const min = (key) => all.reduce((a, b) => (a[key] < b[key] ? a : b))
    const peak = max('speed')
    const lowest = min('gap')
    const format = (p) => p.map((x) => +x.toFixed(3))
    console.log(
      mode,
      hit?.i,
      'gap',
      format(hit.foot.map((f) => f.gap)),
      'maxSpeed',
      ...format([peak.speed, peak.i, peak.j]),
      'minGap',
      ...format([lowest.gap, lowest.i, lowest.j]),
    )
    if (process.env.TRACE)
      for (const { i, vy, pitch, foot, lead } of list) {
        if (i < hit.i - 6 && i % 5) continue
        const a = foot[lead > 0 ? 0 : 1],
          b = foot[lead > 0 ? 3 : 2]
        console.log(
          format([i, vy, a.high, a.z, a.gap, a.carpus, a.speed, b.high, b.z, b.gap, b.carpus, b.speed]).join(
            '\t',
          ),
        )
      }
  }
}
