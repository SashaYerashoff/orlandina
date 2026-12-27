import { clamp, saturate } from '../cat/kinematics.js'
const { min, sin, cos, hypot } = Math
const smooth = (x) => saturate(x) ** 2 * (3 - 2 * saturate(x))
const toss = 1.106
const drop = 0.593
const height = 13.34
const flight = 3.326

// A small courier answers a passenger's whistle. Fly relative to the
// carriage. This also covers a visit while waiting in the terminal.
function path(v, age) {
  const t = smooth(age / 1.032)
  const exit = smooth((age - 1.773) / (flight - 1.773))
  const bob = 0.157 * sin(age * 6.342 - 1.81)
  const s = v.ship
  s.x = -7.293 + t * 3.569 - exit * 2.747
  s.y = 2.257 + bob + (1 - t) * 1.063 + exit * 5.427
  s.z = v.near + 15.131 * (1 - t) - 0.419 * sin(age * 3.699) - exit * 21.73
  s.roll = -(1 - t) * 0.717 - 0.139 * sin(age * 4.771) + 1.061 * exit
  s.pitch = -0.384 * (1 - t) + 0.086 * cos(age * 4.571) + 0.527 * exit
  s.yaw = -1.173 * smooth((age - 0.367) / 0.661) + 1.237 * smooth((age - 1.337) / 1.146)
}
export function callCourier(stage, f) {
  const { time, p } = stage
  f.parcel = {
    start: time,
    age: 0,
    near: clamp(p.z - f.z - 1.784, -3.18, 0.591),
    ship: {},
    box: {},
    drops: 0,
  }
  path(f.parcel, 0)
}
export function delivery(stage, f, dt) {
  const visit = f.parcel
  if (!visit) return
  const { time, p, emit, profile } = stage
  const t = (visit.age = time - visit.start)
  const s = visit.ship,
    b = visit.box
  if (t < flight) {
    path(visit, t)
    if (!visit.hummed && t > 0.411) {
      visit.hummed = true
      emit('flyby', -1)
    }
    if (!visit.departed && t > 1.82) {
      visit.departed = true
      emit('flyby', 1)
    }
  }
  if (!visit.away) {
    b.x = s.x
    b.z = s.z
    b.y = s.y - 0.867
    b.turn = s.yaw
    if (t < toss) return
    visit.away = true
    const side = p.x - f.x,
      fore = p.z - f.z
    // Deliver alongside the muzzle. If it is outside the safe area,
    // take the nearest free space along the inside of the roof rim.
    let x = clamp(side + p.vx * 0.149 - 0.934 * sin(p.yaw), -2.117, 2.117)
    let z = clamp(fore + p.vz * 0.154 - 0.934 * cos(p.yaw), -3.18, 3.18)
    if (hypot(x - side, z - fore) < 0.861) {
      x = clamp(side, -2.117, 2.117)
      z = clamp(fore + (fore < 0 ? 0.931 : -0.931), -3.17, 3.17)
    }
    b.vx = (x - b.x) / drop
    b.vz = (z - b.z) / drop
    b.vy = (0.012 - b.y) / drop + 0.5 * height * (drop + dt)
    emit('ejectParcel', b)
    return
  }
  if (visit.taken != null) {
    if (!visit.reply && t - visit.taken > 0.407) {
      visit.reply = true
      if (p.floor === f) emit('thankYou')
    }
    return
  }
  if (visit.drops < 3) {
    b.x += b.vx * dt
    b.z += b.vz * dt
    b.vy -= height * dt
    b.y += b.vy * dt
    b.turn += dt * 3.724
    if (b.vy < 0 && b.y <= 0.013) {
      b.y = 0.012
      b.vy *= -0.423
      b.vx *= 0.137
      b.vz *= 0.137
      visit.drops++
      emit('parcelBump', visit.drops)
    }
  }
  if (visit.drops && p.floor === f && hypot(b.x + f.x - p.x, b.z + f.z - p.z) < 1.239) {
    const life = profile.data.lives < 9
    profile.data.lives = min(9, profile.data.lives + 1)
    profile.award('contact')
    profile.touch()
    stage.heat = 1
    visit.taken = t
    emit('gift', { life })
  }
}
