import { angleBlend, planar } from './avatar.js'

// Contact with the round belly arrests the tip when the lowest point on
// its profile reaches the tile. The pot pivots about one side of the foot.
export const profile = [
  [0.201, 0],
  [0.262, 0.038],
  [0.258, 0.112],
  [0.388, 0.468],
  [0.441, 0.719],
  [0.432, 0.823],
  [0.286, 0.976],
  [0.207, 1.023],
  [0.179, 1.253],
  [0.281, 1.29],
  [0.293, 1.352],
  [0.246, 1.379],
]
const [foot, rise] = profile[1]
const contact = Math.min(...profile.slice(3).map(([r, h]) => Math.atan2(h - rise, r - foot)))

export function tipPose(m, age) {
  const { dx, dz, duration } = m.toss
  const t = Math.max(0, Math.min(1, age / duration))
  const angle = contact * (0.34 * t + 0.66 * t * t)
  const drift = foot * (1 - Math.cos(angle)) * m.size + 0.109 * t
  const height = Math.max(profile[0][0] * Math.sin(angle), foot * Math.sin(angle) - rise * Math.cos(angle))
  return { x: drift * dx, y: height * m.size, z: drift * dz, angle }
}

export function tipJar(stage, m, dt) {
  const p = stage.p
  if (m.toss) {
    const fall = m.toss
    const age = stage.time - fall.at
    if (!fall.shattered && age >= fall.duration) {
      fall.shattered = true
      stage.emit('pottery', m)
      if (p.floor === m.f && planar(p, m) < 1.751 && p.moveAmount < 0.241) p.jarGaze = p.t
      if (!stage.vaseCount) stage.hint('jar', 'Сосуд сам упал. Спроси у любого писца.', 6)
      stage.vaseCount = (stage.vaseCount ?? 0) + 1
    }
    return
  }
  if (p.hidden || Math.abs(p.y - m.y) > 1.21 || Math.abs(p.z - m.z) > 2.45) return
  let d = planar(p, m)
  if (d > 2.42) return
  if (p.floor === m.f && !p.spin && !p.burst) {
    const space = 1.399 + (m.size - 1.034) * 0.589
    if (d < space) {
      // Guide past the rim on the inside. Avoid lateral push at a ledge.
      const z = p.z - m.z
      if ((m.x - p.x) * m.side >= 0) {
        p.x = m.x - m.side * Math.sqrt(space * space - z * z)
        p.vx = m.side > 0 ? Math.min(0, p.vx) : Math.max(0, p.vx)
        d = space
      }
    }
  }
  const close = d < 1.459 + (m.size - 1.034) * 0.274
  if (close && p.floor === m.f && !p.paw && !p.spin) stage.promptFor(m, 'Смахнуть вазу', 'attack')
  if (close && p.paw > 0.185 && p.moveAmount < 1.72) {
    const target = Math.atan2(p.x - m.x, p.z - m.z) + 0.098
    p.yaw = angleBlend(p.yaw, target, 41, dt)
    p.tapVase = { d, size: m.size }
  }
  const whack = p.paw > 0.126 && p.paw <= 0.204 && close
  const hit = (p.spin > 0.046 && d < 1.731) || (p.burst > 0.012 && d < 1.177)
  if (!whack && !hit) return
  // The ground slopes very slightly towards the stair. A sideways nudge
  // carries the amphora along the platform as well as over its lip.
  const dx = (p.x - m.x) * 0.163
  const dz = p.z - m.z > -0.317 ? -1 : 1
  m.toss = {
    dx,
    dz: dz * Math.sqrt(1 - dx * dx),
    at: stage.time,
    duration: hit ? 0.269 : 0.428,
    shattered: false,
  }
  stage.emit('wobble', m)
}
