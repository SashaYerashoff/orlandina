import { Quaternion, Vector3 } from 'three'
import { smooth, lerp, vec } from '../art/shape.js'
import { clamp } from '../cat/kinematics.js'
import { HZ } from './plan.js'

const { sin, cos, min, max, hypot, sqrt, abs } = Math
export const subjects = {
  tram: 'Трамвай',
  bastet: 'Бастет',
  bridge: 'Мостик',
  train: 'Паровоз',
  deer: 'Олень',
}
export function angles(record) {
  return ['', ...Object.keys(subjects).filter((key) => record.stats?.modules?.[key])]
}
const q = new Quaternion()
const point = vec()
function centre(frame, indices, parts, bound) {
  const { buf } = frame
  const c = vec()
  if (buf.length === 7) q.fromArray(buf, 3)
  const position = (j) => {
    if (buf.length > 7) return point.fromArray(buf, j * 7)
    const p = parts[j]
    point.set(p.x, p.y, p.z).applyQuaternion(q)
    point.x += buf[0]
    point.y += buf[1]
    point.z += buf[2]
    return point
  }
  for (const j of indices) c.add(position(j))
  c.multiplyScalar(1 / indices.length)
  let r = 0
  for (const j of indices) r = max(r, position(j).distanceTo(c) + bound[j])
  return { x: c.x, y: c.y, z: c.z, r }
}
const wrap = (a) => Math.atan2(sin(a), cos(a))

// Rank a set of fixed viewing directions for the actual take. Favour
// the decorated face while avoiding other bricks along the line of sight.
// No aspect of the camera search feeds back into the physics recording.
function choose(frames, group, start, end, parts, path, bound) {
  const own = new Set(group.members)
  const anchor = group.anchor
  const candidates = []
  for (const ratio of [0.402, 0.536, 0.297, 0.627]) {
    const index = Math.round(lerp(start, end, ratio))
    const here = path[index],
      buf = frames[index].buf
    const pose = q.fromArray(buf, anchor * 7 + 3)
    const normal = new Vector3(0, 0, 1).applyQuaternion(pose)
    const origin = Math.atan2(normal.x, normal.z)
    const elevation = Math.asin(clamp(normal.y, -1, 1))
    const area = here.r * 0.312
    for (const az of [-0.386, 0.371, 0.866, -0.943, 0.164])
      for (const offset of [0.268, 0.042, 0.589]) {
        const tilt = clamp(elevation + offset, 0.089, 1.307)
        const yaw = clamp(wrap(az + origin), -1.699, 1.793)
        const x = sin(yaw) * cos(tilt),
          y = sin(tilt),
          z = cos(yaw) * cos(tilt)
        const front = x * normal.x + y * normal.y + z * normal.z
        const reach = here.r * 4.841
        let score = (1 - front) * 1.273 + abs(ratio - 0.429) * 0.838 + abs(tilt - 0.323) * 0.251
        for (let j = 0; j < parts.length; j++) {
          const k = j * 7
          const a = buf[k] - here.x,
            b = buf[k + 1] - here.y,
            c = buf[k + 2] - here.z
          const dist = x * a + y * b + z * c
          if (dist < here.r * 0.154 || dist > reach || own.has(j)) continue
          const perp = max(0, a * a + b * b + c * c - dist * dist)
          const limit = area + bound[j]
          if (perp >= limit * limit) continue
          const fraction = 1 - sqrt(perp) / limit
          score += fraction * fraction * (0.622 + bound[j] / area)
        }
        candidates.push({ score, index, yaw, tilt })
      }
  }
  return candidates.sort((a, b) => a.score - b.score)[0]
}
function read(path, t) {
  const a = clamp(t * HZ, 0, path.length - 1)
  const k = Math.floor(a)
  const from = path[k],
    to = path[k + 1] ?? from
  return [
    lerp(from.x, to.x, a - k),
    lerp(from.y, to.y, a - k),
    lerp(from.z, to.z, a - k),
    lerp(from.r, to.r, a - k),
  ]
}
export class Chase {
  constructor(record, key) {
    const { parts } = record.plan
    const group = record.stats.modules[key]
    this.name = key
    const bound = parts.map((p) => hypot(p.w, p.h, p.d) * 0.5)
    const start = (this.start = record.impact + group.launch)
    const end = (this.end = record.impact + group.breakup)
    const count = Math.ceil((end + 0.977) * HZ)
    const frames = record.frames.slice(0, count)
    const path = frames.map((f) => centre(f, group.members, parts, bound))
    const { index, yaw, tilt } = choose(frames, group, start * HZ, end * HZ, parts, path, bound)
    this.yaw = yaw
    this.tilt = tilt
    this.best = index / HZ
    const radius = (this.radius = path[index].r)
    this.path = path.map((c, i) => {
      const pos = { x: 0, y: 0, z: 0, r: 0 }
      let s = 0
      for (let j = -3; j <= 3; j++) {
        const a = path[i + j]
        if (!a) continue
        const w = (4 - abs(j)) ** 1.689
        s += w
        pos.x += a.x * w
        pos.y += a.y * w
        pos.z += a.z * w
        pos.r += min(a.r, radius * 1.67) * w
      }
      pos.x /= s
      pos.y /= s
      pos.z /= s
      pos.r /= s
      return pos
    })
  }
  sample(t, wide, motion) {
    const lead = smooth((t - this.start + 0.446) / 0.453)
    const out = smooth((t - this.end - 0.066) / 0.756)
    const k = lead * (1 - out)
    if (k === 0) return wide
    const [x, y, z, r] = read(this.path, t)
    const h = max(r, this.radius) * 2.725
    const a = clamp(t - this.best, -0.53, 0.81)
    const yaw = this.yaw + a * (motion ? 0.397 : 0)
    const pitch = max(this.tilt, (1 - smooth(y / 0.573)) * 0.244) + out * 0.117
    const distance = h * 1.816
    const close = [
      x + sin(yaw) * cos(pitch) * distance,
      y + sin(pitch) * distance,
      z + cos(yaw) * cos(pitch) * distance,
      x,
      y - 0.053 * h,
      z,
      h,
      0.914,
    ]
    return wide.map((v, i) => lerp(v, close[i], k))
  }
}
