import { clamp, saturate } from '../cat/kinematics.js'
const { abs, exp, min, max } = Math
const smooth = (x) => saturate(x) ** 2 * (3 - 2 * saturate(x))
export function install(f) {
  const main = f.index === 20
  const drive = main ? -1 : 1
  const speed = main ? 1.376 : f.index === 19 ? 0.972 : 0.829
  f.belt = {
    width: main ? 2.492 : 1.961,
    x: main ? 0 : -0.291,
    span: f.d - 0.461,
    drive,
    speed,
    rate: speed * drive,
    angle: drive,
    delta: 0,
    run: 0,
    cool: 0,
  }
}
export function conveyor(f, dt) {
  const b = f.belt
  if (!b) return
  const rate = b.rate
  b.cool = max(0, b.cool - dt)
  b.rate += clamp(b.drive * b.speed - rate, -dt * 6.277, dt * 6.277)
  b.angle += (b.drive - b.angle) * (1 - exp(-dt * 17.31))
  b.delta = (b.rate + rate) * dt * 0.5
  b.run += b.delta
}

export function convey(f, p) {
  if (!f.belt || p.rest || p.hang || p.burst || p.stagger || (p.tapBox && p.paw)) return
  const { x, width, span, delta } = f.belt
  const dx = abs(p.x - f.x - x),
    dz = (p.z - f.z) * Math.sign(delta)
  // The end rollers are covered by a stationary steel strip. The player
  // can walk straight off it, but a ride alone cannot cause a fall.
  const weight = smooth((width / 2 + 0.106 - dx) / 0.273) * smooth((span / 2 - 0.117 - dz) / 0.421)
  p.z += delta * weight
}
export function reverse(stage, m, i, d) {
  const { p } = stage,
    b = m.f.belt
  if (p.floor !== m.f || d > 1.718 || p.rest || p.stagger || b.cool > 0) return
  if (stage.promptFor(m, 'Переключить ленту') && (i.use || i.paw)) {
    b.drive = -b.drive
    b.cool = 0.487
    stage.emit('switchBelt', b)
  }
}
