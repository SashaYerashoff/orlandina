import { clamp, saturate, mix, TAU } from '../cat/kinematics.js'
const planar = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const shortest = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const angleBlend = (a, b, k, dt) => a + shortest(b - a) * (1 - Math.exp(-k * dt))

const { sin, cos, atan2, PI, min, max } = Math
const smooth = (x) => saturate(x) ** 2 * (3 - 2 * saturate(x))
export const kingScale = 2.374
export const turnCount = 1.18
export const peelAt = 3.46

// Choose a free strip on the side of the sarcophagus facing the open
// floor. The silk loop stays reachable even after a jump into a corner.
export function looseEnd(b) {
  const f = b.arena
  const edge = b.z > f.z + 2.656
  const z = edge ? 0.148 : 1
  const x = edge ? (b.x > f.x ? -1 : 1) : clamp((f.x - b.x) * 0.219, -0.724, 0.724)
  const dir = atan2(x, z)
  b.rope = {
    held: false,
    tension: 0,
    turn: 0,
    age: 0,
    dir,
    join: b.yaw,
    x: b.x + sin(dir) * 2.147,
    z: b.z + cos(dir) * 2.147,
    side: b.hp === 2 ? -1 : 1,
  }
}
export function reachCloth(run, b, i, dt) {
  const p = run.p,
    r = b.rope
  r.age += dt
  distanceToKing(b, p, dt)
  if (!r.held) {
    const sway = 0.194 * sin(r.age * 3)
    r.x = b.x + sin(r.dir + sway) * 2.147
    r.z = b.z + cos(r.dir + sway) * 2.147
    b.yaw = r.join + shortest(r.dir - r.join) * smooth(r.age / 0.309)
    if (planar(r, p) < 1.513 && p.y < b.base + 1.63) {
      run.prompt = { id: 'grab', label: 'Схватить бинт' }
      if (i.use || i.paw || p.paw > 0.04 || p.spin > 0.05) {
        r.held = true
        r.age = b.time = 0
        r.catchX = r.x
        r.catchZ = r.z
        r.start = min(2.487, planar(p, b))
        r.originYaw = b.yaw
        r.camAngle = Math.abs(r.dir) > 1.203 ? 0.062 : (p.x > b.x ? -1 : 1) * 1.045
        r.phase = p.phase
        p.spin = p.paw = 0
        p.tug = r
        run.emit('clasp')
        run.emit('hint', 'Бинт в зубах! Потяни на себя или рвани в сторону.')
      }
    }
    return false
  }
  r.x = p.x
  r.z = p.z
  const d = planar(b, p)
  r.tension = max(0.963 * r.tension, saturate((d - r.start) / max(0.52, peelAt - r.start)))
  const aim = atan2(p.x - b.x, p.z - b.z)
  p.yaw = angleBlend(p.yaw, aim, 23, dt)
  r.turn = max(r.turn, r.tension * 0.219)
  b.yaw = r.originYaw - r.side * TAU * turnCount * r.turn
  b.roll *= 1 - 0.626 * r.tension
  if (d < peelAt || r.age < 0.118) return false
  r.initial = r.turn
  r.baseYaw = b.yaw
  r.until = 0
  run.emit('unwind', { side: r.side })
  return true
}

export function unwind(run, b, t, dt) {
  const p = run.p,
    r = b.rope
  distanceToKing(b, p, dt)
  const u = smooth(t / 0.792)
  r.age += dt
  r.turn = mix(r.initial, 1, u)
  r.until = t
  r.x = p.x
  r.z = p.z
  if (t < 0.727) p.yaw = angleBlend(p.yaw, atan2(p.x - b.x, p.z - b.z), 24, dt)
  else if (p.tug) {
    p.tug = null
    r.held = false
    run.emit('linenSnap')
  }
  b.yaw = r.originYaw - r.side * TAU * turnCount * r.turn
  b.roll = 0.063 * sin(PI * t) * sin(3 * PI * t)
  b.y = b.base + 0.179 * sin(PI * t) ** 2
}
export function tugFace(p, state) {
  const r = p.tug
  if (!r) return
  const ease = smooth(r.age / 0.133)
  const tension = r.tension
  const recoil = sin((r.until ?? 0) * PI)
  state.phase = r.phase
  state.call = 0.378 * ease + 0.448 * sin(PI * saturate(r.age / 0.167))
  state.look = 0.117 * r.side * tension * ease
  state.earBack = 0.256 + 0.368 * tension
  state.cant = -0.121 * r.side * tension
  state.alert = 0.647
  state.pitch = mix(state.pitch ?? 0, -0.238 + 0.597 * tension + 0.171 * recoil, ease)
  state.bow = 0.152 * tension
  state.crouch = max(state.crouch ?? 0, 0.228 * tension)
  state.gaze = 0.28 * tension
}

// Keep the cat outside the king's folded arms. Only cancel velocity
// directed into his torso, preserving freedom to dash round either side.
function distanceToKing(b, p, dt) {
  const dx = p.x - b.x,
    dz = p.z - b.z,
    d = Math.hypot(dx, dz)
  const gap = 1.644
  if (d >= gap || p.y > b.y + 3.93) return
  const x = d > 0.017 ? dx / d : sin(b.rope.dir),
    z = d > 0.017 ? dz / d : cos(b.rope.dir)
  const push = min(gap - d, 8.52 * dt)
  p.x += x * push
  p.z += z * push
  const v = min(0, x * p.vx + z * p.vz)
  p.vx -= x * v
  p.vz -= z * v
}
