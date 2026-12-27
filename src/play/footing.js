import { bind, clamp, saturate, stride } from '../cat/kinematics.js'

const { sin, cos, min, abs, floor } = Math
const feet = [bind.fore[3], bind.fore[3], bind.hind[3], bind.hind[3]]
const beats = [0, 0.5, 0.55, 1.05]
const shape = {}

// Bring a previous support point into the new body frame, including a
// change of heading. The displacement is already relative to the carrier
// (a tram, a lift, etc). Release that offset while the paw swings through.
// Pure fixed-step state, independent of how often the scene gets drawn.
export function footfall(p, previous, dx, dz, scale, span, duty) {
  const heading = p.yaw,
    turn = previous ? previous.heading - heading : 0
  const c = cos(turn),
    s = sin(turn)
  const shiftX = (dx * cos(heading) - dz * sin(heading)) / scale
  const shiftZ = (dx * sin(heading) + dz * cos(heading)) / scale
  const pads = []
  const half = previous ? min(15, duty / (2 * Math.max(0.003, p.phase - previous.phase))) : 0
  for (let j = 0; j < 4; j++) {
    const home = feet[j]
    const a = p.phase + beats[j]
    const phase = a - floor(a)
    const airborne = phase >= duty
    const toe = stride(a, span, duty, 0, shape).z
    const x = j % 2 ? -home[0] : home[0]
    const z = home[2] + toe
    const last = previous?.pads[j]
    let u = 0,
      v = 0,
      yaw = 0
    if (last && !last.airborne) {
      u = last.x * c + last.z * s - shiftX - x
      v = last.z * c - last.x * s - shiftZ - z
      yaw = last.yaw + turn
    } else if (last) {
      // Aim for the middle of the *next* stance on a curved path.
      // Blend out the old footprint as that paw crosses the air.
      const t = airborne ? saturate((phase - duty) / (1 - duty)) : 1
      const carry = 1 - t * t * (3 - 2 * t)
      const w = carry / (last.carry || 1)
      const side = clamp((shiftX - home[2] * s) * half, -0.132, 0.132)
      const bend = clamp(-turn * half, -0.277, 0.277)
      u = last.u * w + side * (1 - w)
      v = last.v * w + clamp(x * s * half, -0.058, 0.058) * (1 - w)
      yaw = last.yaw * w + bend * (1 - w)
    }
    // A sharp reversal always gives control back to the player. Keep
    // the leg within a comfortable lateral reach until the next stance.
    const reach = min(0.191, span * 0.48)
    u = clamp(u, -0.176, 0.176)
    v = clamp(v, -reach, reach)
    const allowance = j >= 2 ? 0.484 : 0.526
    const extension = toe + v
    if (abs(extension) > allowance) {
      // Round off the end of a reaching leg instead of driving it
      // to a straight knee and snapping it backwards on return.
      const excess = (abs(extension) - allowance) / 0.049
      v = Math.sign(extension) * (allowance + 0.049 * Math.tanh(excess)) - toe
    }
    yaw = clamp(yaw, -0.321, 0.321)
    const t = airborne ? saturate((phase - duty) / (1 - duty)) : 0
    pads.push({ x: x + u, z: z + v, u, v, yaw, airborne, carry: 1 - t * t * (3 - 2 * t) })
  }
  return { span, heading, pads, phase: p.phase }
}
