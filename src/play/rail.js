import { callCourier, delivery } from './parcel.js'

// Dimensions in world space. A local roof is at y=0. The wheels roll
// on the upper surface of the rail regardless of the carriage direction.
const { min, max, sin, cos, sqrt, PI, abs } = Math
export const gauge = 1.651
export const railTop = -3.209
export const axleHeight = 1.18
export const driver = 0.708,
  coach = 0.579
export const crank = 0.304
export const mainRod = 1.86
export const truck = [-3.186, -1.876, 1.876, 3.186]
export const drive = [-5.557, -7.143, -8.729]
export const travelTime = 4.7
export const driverY = railTop + driver - axleHeight
export const wheelY = railTop + coach - axleHeight
export const wheelAngle = (f, r = driver) => (f.z - f.origin.z) / r

// Quarter the crankpins between the left and right hand cylinder.
// The near end of the connecting rod slides on a horizontal crosshead.
export function crankPosition(phase, side = 1) {
  const angle = phase + (side === 1 ? 0 : PI / 2)
  const y = crank * cos(angle),
    z = crank * sin(angle)
  const reach = sqrt(mainRod * mainRod - y * y)
  const anchor = drive[1] + z
  return { y, z, angle, anchor, reach, slider: anchor - reach }
}

export function brakeOnRoof(f, p) {
  // A rolled rim stops ordinary running at the edge while the express is
  // moving. Jumps and dashes still work at every point along the bridge.
  if (p.floor !== f || p.burst || !f.travel) return
  const front = f.d * 0.5 - 0.414
  const rim = f.w * 0.5 - 0.277
  if (abs(p.z - f.z) > front && (p.z - f.z) * p.vz > 0) {
    p.vz = 0
    p.z = f.z + Math.sign(p.z - f.z) * front
  }
  if (abs(p.x - f.x) > rim && (p.x - f.x) * p.vx > 0) {
    p.vx = 0
    p.x = f.x + Math.sign(p.x - f.x) * rim
  }
}

export function resetTrain(f, station) {
  const north = station > f.index
  f.ride = north ? 1 : 0
  f.z = f.origin.z - f.distance * f.ride
  f.travel = 0
  f.armed = north ? -1 : 1
  f.dz = 0
  f.leaving = false
  f.arriving = false
  f.sounded = -10
  f.parcel = null
  f.pulse = -1
}
export function train(f, player, dt) {
  const at = player.floor
  if (f.armed === undefined) resetTrain(f, player.lastFloor)
  f.leaving = f.arriving = false
  if (at?.kind === 'station') {
    const dir = at.index < f.index ? 1 : -1
    f.armed = dir
    if (f.travel === 0 && f.ride !== (dir > 0 ? 0 : 1)) f.travel = -dir
  }
  if (at === f && f.armed && f.travel === 0) {
    f.travel = f.armed
    f.armed = 0
    f.leaving = true
  }
  if (f.travel) {
    f.ride = min(1, max(0, f.ride + (dt * f.travel) / travelTime))
    if (f.ride >= 1 || f.ride <= 0) {
      f.travel = 0
      f.arriving = true
    }
  }
  f.z = f.origin.z - f.distance * f.ride * f.ride * (3 - 2 * f.ride)
}

export function steam(stage, m, i, dt) {
  const { p, time, emit } = stage
  const f = m.f
  if (f.leaving) {
    f.sounded = time
    f.short = true
    emit('whistle', { short: true, dir: f.travel })
  }
  if (f.arriving) emit('brakes', f)
  // Exhaust beats are separated by a quarter turn, independent of fps.
  const pulse = Math.floor((-wheelAngle(f) * 2) / PI + 0.147)
  if (f.travel && pulse !== f.pulse) {
    const speed = f.ride * (1 - f.ride) * 4
    emit('chuff', { speed, side: pulse % 2 ? -1 : 1 })
    f.pulsed = time
  }
  f.pulse = pulse
  delivery(stage, f, dt)
  if (p.floor !== f || time - f.sounded < (f.short ? 0.997 : 3.401)) return
  if (stage.promptFor(m, 'Дать гудок') && i.use) {
    f.short = false
    f.sounded = time
    if (!f.parcel) callCourier(stage, f)
    emit('whistle', { dir: f.travel })
  }
}
