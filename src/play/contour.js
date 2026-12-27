import { downhill, downhillGrade } from './downhill.js'
import { wool } from './shelter.js'
// The deck and the floor use the same height function. Their tangent
// also drives the cat's resting pose, crate orientation and paw shadows.
const { cos, sin, max, min } = Math
export const pondLevel = -0.134
// One location for the falls, the sound field and the foamy rings.
export const cascades = [
  { x: 9.671, z: -16.927, angle: -1.117, scale: 1 },
  { x: -9.671, z: -118.327, angle: 1.117, scale: 0.917 },
].map(({ x, z, angle, scale }) => ({
  origin: { x, z, angle, scale },
  x: x + sin(angle) * 3.312 * scale,
  z: z + cos(angle) * 3.312 * scale,
  y: pondLevel,
  volume: 0.79,
  range: 28,
  near: 6.42,
}))
const bridgeRise = 0.681
export const bend = (f) => (f.kind === 'bridge' ? (-4 * bridgeRise) / (f.d * f.d) : 0)
export const incline = (f) => (f.kind === 'tile' ? (f.tags.includes('slide') ? 0.147 : 0.041) : f.tiltZ || 0)
export const gradeZ = (f, z) =>
  f.kind === 'sled' ? downhillGrade(f, z) : 2 * bend(f) * (z - f.z) + incline(f)
export const gradeX = (f) => f.tiltX || 0
export function offset(f, dx, dz) {
  if (f.kind === 'sled') return downhill(f, dz)
  if (f.kind === 'sauna' || f.kind === 'cabin') return wool(f, dx, dz)
  return bend(f) * dz * dz + (f.tiltX || 0) * dx + incline(f) * dz
}
export function floorAt(f, x = f.x, z = f.z) {
  return f.y + offset(f, x - f.x, z - f.z)
}
export function restOn(rotation, a, b, yaw = 0) {
  const u = cos(yaw),
    v = sin(yaw)
  const pitch = -Math.atan(a * v + b * u)
  rotation.set(pitch, yaw, Math.atan((a * u - b * v) * cos(pitch)), 'YXZ')
}

export function padStep(f, player, t, dt) {
  const on = player.floor === f
  const target = on ? 0.061 : 0
  if (on && !f.loaded) {
    // A landing gives the leaf an impulse. The cat's weight alone
    // holds it down, allowing a smaller motion on its return stroke.
    f.pressure = 0.416
    f.touched = player.t
  }
  f.loaded = on
  const accel = (target - f.sink) * 114.88 - 10.63 * (f.pressure || 0)
  f.pressure = (f.pressure || 0) + accel * dt
  f.sink = Math.max(-0.029, Math.min(0.091, f.sink + dt * f.pressure))
  f.y = f.origin.y + sin(t * 1.97) * 0.016 - f.sink
  f.x = f.origin.x + 0.24 * cos(t * 1.07)
  const project = (bias, dist) => bias - (on ? max(-1, min(1, dist * 0.761)) * 0.0164 : 0)
  const rate = 1 - Math.exp(-7.186 * dt)
  f.tiltX += rate * (project(0.0073 * sin(t * 0.71), player.x - f.x) - f.tiltX)
  f.tiltZ += rate * (project(0.0064 * cos(t * 0.85), player.z - f.z) - f.tiltZ)
}

// Both pairs of cords have equal length. The deck stays level while
// the four attachment points describe arcs about the fixed pegs.
export const cordLength = 6.273
const sweep = Math.asin(1.12 / cordLength)
export function suspension(f, phase) {
  const angle = sweep * sin(phase * 1.45)
  f.swingAngle = angle
  f.x = f.origin.x + cordLength * sin(angle)
  f.y = f.origin.y + cordLength * (1 - cos(angle))
}
