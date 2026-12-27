import bind from './bind.json' with { type: 'json' }

export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))
export const mix = (a, b, t) => a + (b - a) * t
export const saturate = (n) => clamp(n, 0, 1)
export const TAU = Math.PI * 2
const rad = Math.PI / 180
const { atan2, cos, sin, acos, hypot } = Math
const makeLeg = (front) => {
  const rest = front ? bind.fore : bind.hind
  const length = [],
    angle = []
  for (let i = 0; i < 3; i++) {
    const [x, y, z] = rest[i],
      next = rest[i + 1]
    length[i] = hypot(next[1] - y, next[2] - z)
    angle[i] = atan2(z - next[2], y - next[1])
  }
  return {
    front,
    rest,
    length,
    angle,
    bend: front ? [8 * rad, 137 * rad] : [-146 * rad, -16 * rad],
    wrist: front ? [-57 * rad, 10 * rad] : [27 * rad, 126 * rad],
    baseBend: angle[1] - angle[0],
    baseWrist: angle[2] - angle[1],
  }
}
export const limbs = [makeLeg(true), makeLeg(false)]
export { bind }

// Coordinate convention: forward = -Z, up = Y. All joints act in a sagittal
// plane. A small roll of this entire plane allows for side steps. The carpus
// (hock on hind limbs) is never treated as another elbow. Its specified flexion
// combines the last two rigid segments into the chord of a two-link IK problem.
// Targets outside the joint envelope are projected onto the nearest reachable arc.
export function solveLeg(limb, down, forward, sideways = 0, flex = 0, out = {}) {
  const [a, b, c] = limb.length
  const roll = clamp(atan2(sideways, Math.max(0.09, down)), -0.25, 0.25)
  down = down * cos(roll) + sideways * sin(roll)
  const wrist = clamp(limb.baseWrist + flex, ...limb.wrist)
  const u = b + c * cos(wrist),
    v = c * sin(wrist)
  const chord = hypot(u, v)
  const offset = atan2(v, u)
  const joint = (down * down + forward * forward - a * a - chord * chord) / (2 * a * chord)
  let elbow = clamp((limb.front ? 1 : -1) * acos(clamp(joint, -1, 1)) - offset, ...limb.bend)
  const dir = atan2(forward, down)
  const eff = elbow + offset
  const free = dir - atan2(chord * sin(eff), a + chord * cos(eff))
  const top = clamp(free, limb.front ? -1.77 : -0.71, limb.front ? 1.38 : 2.08)
  if (top !== free) {
    // Once the upper segment reaches its angular limit the target's
    // distance from the remaining hinge changes. Aim its fixed chord
    // again to avoid a snap when coming off a fully stretched leg.
    const aim = atan2(forward - a * sin(top), down - a * cos(top))
    const error = aim - top - eff
    elbow = clamp(elbow + atan2(sin(error), cos(error)), ...limb.bend)
  }
  out.top = top - limb.angle[0]
  out.mid = elbow - limb.baseBend
  out.end = wrist - limb.baseWrist
  out.tip = out.top + out.mid + out.end
  out.roll = roll
  out.flexion = wrist
  out.elbow = elbow
  return out
}

export function endpoint(limb, q) {
  const [a, b, c] = limb.angle
  const [x, y, z] = limb.length
  const upper = a + q.top,
    lower = b + q.top + q.mid,
    foot = c + q.tip
  const height = x * cos(upper) + y * cos(lower) + z * cos(foot)
  return [height * sin(q.roll), -height * cos(q.roll), -x * sin(upper) - y * sin(lower) - z * sin(foot)]
}

// The ground half of a stride travels linearly backwards in cat space.
// The forward return uses Hermite interpolation with matching end velocities.
export function stride(phase, travel, duty, lift, out = {}) {
  let t = phase - Math.floor(phase)
  if (t < duty) {
    out.z = (t / duty - 0.5) * travel
    out.h = out.swing = 0
  } else {
    t = (t - duty) / (1 - duty)
    out.z = travel * (0.5 - t * t * (3 - 2 * t) + (t * (1 - t) * (1 - 2 * t) * (1 - duty)) / duty)
    out.swing = Math.sin(t * Math.PI) ** 2
    out.h = lift * out.swing
  }
  return out
}
