import { clamp, mix, saturate } from './kinematics.js'
import { soles } from '../play/slate.js'
import { cloth, limbs } from '../play/parasol.js'
const { cos, sin, max, min } = Math
const smooth = (x) => saturate(x) ** 2 * (3 - 2 * saturate(x))

// The support exists for a fraction of a stride. Blend in on approach,
// briefly load the highest pad, then release into the normal wind pose.
export function springOff(p, cat, state) {
  const q = p.rebound
  if (!q || !cat.skin || p.spin || p.paw || p.stagger || p.burst || p.hang || p.floor) return
  const elapsed = q.touch == null ? 0 : p.t - q.touch
  const load = elapsed === 0 ? q.load : 1 - smooth(elapsed / 0.143)
  if (load <= 0) return
  cat.pads ??= soles(cat.skin.geometry, cat.legs)
  const surface = cloth(q.e)
  const s = sin(p.yaw),
    c = cos(p.yaw)
  const scale = cat.root.scale.x
  state.crouch = mix(state.crouch, 0.384, load)
  state.air = mix(state.air, 0, load)
  state.speed = mix(state.speed, 0, load)
  state.vY = mix(state.vY, 0, load)
  state.drop = mix(state.drop ?? 0, -0.038, load)
  state.hips = mix(state.hips ?? 0, 0.036, load)
  state.spine = mix(state.spine ?? 0, -0.064, load)
  state.chest = mix(state.chest ?? 0, -0.061, load)
  state.bow = mix(state.bow ?? 0, 0.115, load)
  state.feet = cat.pads.map((low, j) => {
    const { x, z } = limbs(j)
    const wx = p.x + scale * (x * c + z * s)
    const wz = p.z + scale * (z * c - x * s)
    const yaw = p.yaw + 0.055 * (j % 2 ? -1 : 1)
    const u = scale * cos(yaw),
      v = scale * sin(yaw)
    let target = -Infinity
    for (let i = 0; i < low.length; i += 3) {
      const a = low[i],
        b = low[i + 1],
        d = low[i + 2]
      const h = surface(wx + a * u + d * v, wz - a * v + d * u)
      target = max(target, (h - q.top) / scale - b)
    }
    const a = state.feet?.[j]
    const y = clamp(target, -0.048, 0.376)
    return {
      x: mix(a?.x ?? x, x, load),
      y: mix(a?.y ?? 0.195, y, load),
      z: mix(a?.z ?? z, z, load),
      flex: mix(a?.flex ?? 0, j < 2 ? -0.091 : 0.229, load),
      toe: mix(a?.toe ?? 0, 0, load),
      tilt: 0,
      weight: mix(a?.weight ?? 0, 1, load),
    }
  })
}
