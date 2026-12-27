import * as T from 'three'
import { sat, smooth, vec, lerp } from '../art/shape.js'
import { clamp } from '../cat/kinematics.js'
import { goodbye, STAND, LEAP, DOWN } from './departure.js'
import { seat } from './room.js'
const { cos, sin, PI } = Math
const offset = vec(),
  look = vec(),
  pos = vec()
const orbit = new T.Spherical()
const shot = (x, y, z, atX, atY, atZ, h, blur = 0.55) => [x, y, z, atX, atY, atZ, h, blur]
function dissolve(a, b, t) {
  return a.map((n, i) => lerp(n, b[i], smooth(t)))
}

// Shots carry a focal point and a desired frame height. In portrait a
// separate horizontal fit keeps both the paw and the far side in frame.
export class Shots {
  constructor(plan) {
    this.plan = plan
    this.camera = new T.PerspectiveCamera(29, 16 / 9, 0.036, 53)
    this.reset()
  }
  reset() {
    this.yaw = this.tilt = this.zoom = 0
    this.dYaw = this.dTilt = this.dZoom = 0
  }
  orbit(input, delta, dt, settings) {
    if (input.center) this.reset()
    const changed = Math.abs(delta.yaw) + Math.abs(delta.pitch) + Math.abs(delta.zoom)
    this.dYaw = clamp(this.dYaw - delta.yaw, -1.247, 1.247)
    this.dTilt = clamp(this.dTilt + delta.pitch * (settings.invert ? -1 : 1), -0.87, 0.91)
    this.dZoom = clamp(this.dZoom + delta.zoom, -0.43, 0.95)
    const f = 1 - Math.exp(-dt * 13)
    this.yaw = lerp(this.yaw, this.dYaw, f)
    this.tilt = lerp(this.tilt, this.dTilt, f)
    this.zoom = lerp(this.zoom, this.dZoom, f)
    return !!changed
  }
  set(geometry, adjust = 1, shake = 0) {
    const cam = this.camera
    const [x, y, z, a, b, c, height, blur] = geometry
    pos.set(x, y, z)
    look.set(a, b, c)
    offset.copy(pos).sub(look)
    const magnification = 1 + this.zoom * adjust
    if (adjust && (this.yaw || this.tilt)) {
      orbit.setFromVector3(offset)
      orbit.theta += this.yaw * adjust
      orbit.phi = clamp(orbit.phi + this.tilt * adjust, 0.23, PI * 0.499)
      offset.setFromSpherical(orbit)
      pos.copy(look).add(offset)
    }
    this.depth = offset.length()
    this.blur = blur
    const fit = Math.max(1, 1.591 / cam.aspect)
    cam.position.copy(pos)
    cam.position.y = Math.max(0.086, cam.position.y + shake)
    cam.lookAt(look)
    cam.fov = (2 * Math.atan2(height * 0.5 * fit * magnification, this.depth) * 180) / PI
    cam.updateProjectionMatrix()
  }
  wide(x, all = this.plan.all, slide = 0) {
    const size = all ? 1.177 : 1
    const center = x - (all ? 1.005 : 0.946)
    const height = this.plan.shelf + (all ? 1.061 : 1.021)
    return shot(
      center + 1.077 + slide * 0.53,
      height + 1.149 + slide * 0.18,
      5.538 * size + 0.371 * slide,
      center,
      height,
      0.277,
      3.349 * size,
      0.773,
    )
  }
  feature(p, expression = false) {
    const { x, y, z } = p
    const a = x + 0.691
    return expression
      ? shot(a + 0.903, y + 1.613, z + 1.814, a + 0.08, y + 1.604, z + 0.252, 0.654, 0.997)
      : shot(a + 1.294, y + 1.728, z + 2.964, a + 0.024, y + 1.497, z + 0.192, 1.873, 0.938)
  }
  closePaw(p) {
    const left = p.line - 0.5 * this.plan.side
    return shot(left - 0.58, p.y + 0.383, p.z + 1.739, left - 0.172, p.y + 0.281, p.z + 0.153, 0.891, 0.91)
  }
  alcove() {
    return shot(
      seat.x + 1.09,
      seat.y + 2.39,
      seat.z + 4.663,
      seat.x,
      seat.y + 1.495,
      seat.z + 0.363,
      2.218,
      0.836,
    )
  }
  reveal(t, p) {
    const { shelf: y, start: x } = this.plan
    const wide = this.wide(x)
    const start = shot(-4.769, y + 3.26, 4.522, x - 0.307, y + 0.53, 0, 3.976, 0.496)
    const end = shot(0.89, y + 2.708, 4.289, x - 0.083, y + 0.882, 0, 3.467, 0.735)
    if (t < 6.47) return this.set(dissolve(start, end, t / 7.421), 0)
    if (t < 10.64) {
      return this.set(
        dissolve(
          shot(-2.801, y + 0.641, 3.673, x - 0.362, y + 0.701, 0.537, 1.942, 0.799),
          shot(-0.358, y + 1.42, 3.111, x + 0.294, y + 0.997, 0.368, 2.063, 0.662),
          (t - 6.21) / 4.92,
        ),
        0,
      )
    }
    if (t < 15.032)
      return this.set(
        dissolve(
          shot(2.42, y + 3.27, 4.931, x + 0.196, y + 1.04, -0.124, 3.396, 0.498),
          wide,
          (t - 10.61) / 4.53,
        ),
        0,
      )
    if (t < 18.35)
      return this.set(
        dissolve(
          wide,
          shot(x - 0.4, y + 2.25, 5.87, x - 1.09, y + 1.268, 0.521, 3.665, 0.754),
          (t - 15) / 3.96,
        ),
        0,
      )
    if (t < 20.43) return this.set(this.alcove(), 0)
    if (t < 22.79)
      return this.set(
        dissolve(
          wide,
          shot(3.229, y + 0.49, 4.29, -0.623, y + 0.534, 0.411, 2.596, 0.663),
          (t - 20.34) / 2.642,
        ),
        0,
      )
    this.set(this.feature(p, true), 0)
  }
  table(t, p, idx, age, mode, watch) {
    const wide = this.wide(p.line, this.plan.all, 0.31 * cos(t * 0.341))
    if (mode === 'free') return this.set(wide, 1)
    if (watch && idx === 3) return this.set(this.feature(p), 0)
    if (idx === 0 && age >= 0 && age < 1.334) return this.set(this.closePaw(p), 0)
    if (mode === 'finale' && idx === 2 && age > 0.12 && age < 1.32) return this.set(this.closePaw(p), 0)
    this.set(wide, 0.411)
  }
  drop(t, impact, move, replay, chase) {
    const { plan } = this
    const age = t - impact
    const s = plan.all ? 1.24 : 1
    const start = this.wide(plan.release)
    const center = plan.all ? 2.358 : 1.858
    const ramp = smooth((age + 0.267) / 1.102)
    const f = 1.2 * sat(t / 0.741)
    const arc = shot(
      3.481,
      3.921 - 1.096 * f,
      6.097,
      0.261 + 1.08 * f,
      3.78 - 1.367 * f,
      0.141,
      4.017 * s,
      0.536,
    )
    const boom = shot(
      center + 0.935 - ramp * 2.822,
      0.587 + 0.537 * ramp,
      5.117 * s + 0.514 * ramp,
      center + 0.65 * ramp,
      1.607 - 0.746 * ramp,
      0,
      3.468 * s + 0.814 * ramp,
      0.608,
    )
    const high = shot(0.584, 4.039, 6.448, 2.875, 0.492, 0.264, 4.013 * s, 0.463)
    const finish = shot(-0.86, 3.922, 6.693, 2.996, 0.209, 0.257, 4.326 * s, 0.441)
    const lip = dissolve(
      shot(4.522, 0.633, 6.016, 1.566, 2.258, 0.213, 6.029, 0.459),
      shot(5.489, 0.751, 5.263, 1.754, 2.207, 0.101, 5.627, 0.511),
      (age - 0.16) / 1.146,
    )
    const delight = dissolve(
      shot(2.794, 2.571, 3.342, -0.167, 3.773, 0.968, 2.364, 0.741),
      shot(2.449, 3.879, 3.539, -0.264, 4.004, 0.864, 2.699, 0.802),
      (age - 1.28) / 1.411,
    )
    const pulse = age < 0 ? 0 : Math.exp(-age * 8.01) * sin(age * 94.71) * 0.066
    let out
    if (replay) {
      out = dissolve(
        shot(6.481, 5.884, 5.931, 0.077, 3.329, 0.511, 4.518 * s, 0.341),
        shot(0.441, 2.417, 6.575, 2.864, 0.486, 0.208, 3.671 * s, 0.543),
        sat((age + 0.534) / 0.944),
      )
    } else if (!move) {
      out = shot(3.518, 2.228, 7.208, 1.039, 2.367, 0, 6.146, 0.382)
    } else if (age < -0.179) {
      out = dissolve(start, arc, t / 0.427)
    } else if (age < 0.246) out = boom
    else if (age < 1.239) out = lip
    else if (age < 2.711) out = delight
    else out = dissolve(high, finish, (age - 2.711) / 1.893)
    if (replay && chase) out = chase.sample(t, out, move)
    this.set(out, 1, move ? pulse : 0)
  }
  walk(t) {
    if (t < STAND) {
      const face = shot(
        seat.x + 1.964,
        seat.y + 1.924,
        seat.z + 4.064,
        seat.x + 0.104,
        seat.y + 1.639,
        seat.z + 0.321,
        1.973,
        0.879,
      )
      return this.set(dissolve(this.alcove(), face, t / 2.213), 0)
    }
    const p = goodbye(seat, t)
    if (t < 2.786) {
      const pull = smooth((t - 1.583) / 0.924)
      const aim = shot(
        1.91 - 0.417 * pull,
        4.011,
        -0.814,
        p.x + 0.475,
        p.y * 0.738 + 1.732,
        p.z,
        3.015 + 1.017 * pull,
        0.687,
      )
      return this.set(aim, 0)
    }
    const land = 1 - smooth((t - 2.786) / 0.585)
    const walk = smooth((t - DOWN) / 2.919)
    const z = lerp(0.539, 0.617, walk)
    const camera = shot(
      3.564 - 1.189 * walk,
      1.124 + 0.371 * land + 0.363 * walk,
      z,
      p.x + 0.299 - 0.962 * walk,
      1.343 + 0.641 * land + 0.041 * walk,
      p.z - 0.117,
      3.52 + 0.826 * land + 1.19 * walk,
      0.577,
    )
    this.set(camera, 0)
  }
}
