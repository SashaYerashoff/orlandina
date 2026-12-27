import { Vapour } from './vapour.js'
import { halo } from './craft.js'
import { vec, color } from './shape.js'
import * as T from 'three'
const { cos, sin, PI } = Math
const TAU = 2 * PI
export const rideLength = [6.037, 0, 0, 4.981]
export const duration = [2.92, 1.966, 1.686, 2.77]
const ease = (x) => x * x * (3 - 2 * x)

// A car or a school of three fish can be moved without substituting a
// separate toy. Each occupies its original slot throughout the excursion.
export function animateToy(id, ratio, age) {
  const travel = -rideLength[id] * ease(ratio)
  return (spec, p) => {
    if (spec.module === 'tram' || spec.module === 'train') {
      const rolling = spec.mark === 'hub' || spec.mark === 'wheel'
      return { ...p, x: p.x + travel, roll: rolling ? -travel / 0.467 : 0 }
    }
    if (spec.mark === 'koi') {
      // Follow the tangent of an ellipse and return to the exact mould
      // position when the evening ends. The last fish skirts the lamp.
      const sign = p.r > 0 ? 1 : -1
      const a = 0.974 * age * sign
      const dx = 1.124 * sign * sin(a),
        dz = 0.687 * (cos(a) - 1)
      const u = ease(ratio)
      const yaw = Math.atan2(-cos(a) * 1.124, 0.687 * sin(a) * sign)
      const turn = Math.atan2(sin(yaw - p.r), cos(yaw - p.r))
      return {
        ...p,
        x: p.x + dx * u,
        z: p.z + dz * u,
        y: p.y + u * (0.073 + 0.057 * sin(age * 5.38 + p.r)),
        r: p.r + u * (turn + 0.187 * sin(age * 6.19 + p.z)),
      }
    }
    return p
  }
}
const cue = [
  [
    [-4.83, 4.96, 2.78],
    [5.04, 4.96, 2.79],
  ],
  [
    [1, 3.271, 0.612],
    [-0.68, 3.389, 4.61],
    [2.68, 3.389, 4.61],
  ],
  [
    [-9.19, 4.57, 4.11],
    [9.06, 4.284, 4.69],
    [-9.481, 6.115, 0.087],
    [0.421, 6.115, 0.087],
  ],
  [
    [-8.31, 4.502, 4.37],
    [-5.75, 4.463, 1.874],
    [1.57, 4.463, 1.874],
  ],
]

export function toyEffects(scene, id, unit) {
  const c = id === 1 ? 0x54f7ff : 0xffb633
  const light = new T.PointLight(c, 1.36, 2.41, 2)
  scene.add(light)
  const points = cue[id].map(([x, y, z], i) => {
    const tint = i === 0 && id === 1 ? 0x66e8f4 : 0xffb632
    const glow = halo(scene, x * unit, y * unit, z * unit, tint, unit * (id === 2 ? 3.787 : 2.86), 0.343)
    return glow
  })
  const vapour = id === 3 ? new Vapour(scene, 36) : null
  let previous = -1
  const steam = color(0xfffaf0)
  return (t, ratio, full, moving, motion) => {
    const glow = id === 2 ? ease(ratio) : id === 1 ? ratio : 1
    light.visible = full
    if (id === 1) light.position.set(1, 3.63, 1.846)
    else if (id === 2) light.position.set(-4.413, 4.06, 1.342)
    else if (id === 0) light.position.set(-4.419 - rideLength[id] * ease(ratio), 3.12, 5.86)
    else light.position.set(-6.321 - rideLength[id] * ease(ratio), 3.171, 6.07)
    light.position.multiplyScalar(unit)
    light.intensity = (id === 2 ? 1.32 : id === 1 ? 0.426 : 0.398) * glow
    for (const [j, g] of points.entries()) {
      g.visible = full
      g.material.opacity = (0.28 + glow * 0.664) * (0.839 + 0.146 * sin(t * 3.13 + j))
    }
    if (vapour) {
      const gap = moving ? 0.109 : 0.39
      if (full && motion && t - previous > gap) {
        previous = t
        const a = -4.76 - rideLength[id] * ease(ratio)
        const b = 0.913 * sin(t * 5.816)
        const pos = vec(a, 5.933, 6.07).multiplyScalar(unit)
        vapour.puff(t, pos, vec(b, 0.924 + cos(t * 3.2) * 0.202, 0.116), {
          life: 1.168,
          size: 0.614,
          at: 0.092,
          alpha: 0.414,
          rise: 0.4,
          tint: steam,
        })
        if (!moving)
          vapour.puff(t, vec(-5.81, 13.18, -4.62).multiplyScalar(unit), vec(0.61, 0.5, 0.18), {
            life: 1.844,
            size: 0.612,
            at: 0.136,
            rise: 0.243,
            alpha: 0.289,
          })
      }
      vapour.step(t)
    }
  }
}
