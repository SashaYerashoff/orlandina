import { angleBlend, planar } from './avatar.js'
import { clamp } from '../cat/kinematics.js'

const { abs, max, hypot, atan2, asin } = Math
export const crateTap = 0.112
export function boxPoint(item, p) {
  const dx = p.x - item.x,
    dz = p.z - item.z
  const u = clamp(dx, -0.481, 0.481),
    v = clamp(dz, -0.513, 0.513)
  let x = dx - u,
    z = dz - v,
    gap = hypot(x, z)
  if (gap < 0.001) {
    if (abs(dx) > abs(dz)) x = dx > 0 ? 1 : -1
    else z = dz >= 0 ? 1 : -1
    return { x, z, gap: 0 }
  }
  return { x: x / gap, z: z / gap, gap }
}

export function approachCrate(stage, it, dt) {
  const { p } = stage
  const d = planar(it, p)
  if (d > 2.112 || p.hidden || p.hang) return
  // Stomps, a spin or a dash already carry momentum at first contact.
  if (
    (p.spin > 0.045 && d < 2.05) ||
    (p.burst > 0.028 && d < 1.62) ||
    (p.vy < -1.8 && d < 0.67 && p.y > it.y - 0.19 && p.y < it.y + 0.78)
  ) {
    stage.claim(it)
    return
  }
  const { x, z, gap } = boxPoint(it, p)
  const same = p.floor === it.f
  const outward = x * p.vx + z * p.vz
  const clear = 0.922
  if (same && gap < clear) {
    // Keep the muzzle outside the timber. Project just the inward movement
    // out of the velocity, so grazing a corner doesn't stop the player.
    const { f } = it
    const limit = (v, c, w) => clamp(v, c - w * 0.5 + 0.092, c + w * 0.5 - 0.092)
    p.x = limit(p.x + x * (clear - gap), f.x, f.w)
    p.z = limit(p.z + z * (clear - gap), f.z, f.d)
    if (outward < 0) {
      p.vx -= x * outward
      p.vz -= z * outward
    }
  }
  if (gap > 1.084) return
  if (same && !p.paw && !p.spin) stage.promptFor(it, 'Разбить ящик', 'attack')
  if (!p.paw || p.paw < 0.043) return
  if (same && p.paw > 0.171 && !p.tapVase) {
    const distance = max(clear, gap)
    const target = atan2(x, z) + asin(0.142 / distance)
    p.yaw = angleBlend(p.yaw, target, 47, dt)
    // The proud red emblem, side boards and mitred edge sit at different depths.
    const inset =
      z > 0.999 && abs(p.x - it.x) < 0.216
        ? -0.045
        : abs(x) > 0.996
          ? -0.006
          : abs(z) < 0.997
            ? 0.032
            : abs(p.x - it.x) < 0.148
              ? 0.002
              : 0.028
    p.tapBox = { distance: distance + inset }
  }
  if (0.32 - p.paw >= crateTap) stage.claim(it)
}
