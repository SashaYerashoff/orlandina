import * as T from 'three'
import { asset, geometry, TAU } from './craft.js'
import { vec, color, standard } from './shape.js'
import { randomSeed } from '../core/catalog.js'
import { floor, trajectory } from '../play/china.js'
import { saturate } from '../cat/kinematics.js'
import { sculpture } from './sculpture.js'

const { sin, cos, abs, min, max, sqrt } = Math
const paint = [0xdb2030, 0x0d788a, 0x234fbd, 0xf5b114, 0xe44275]
const tea = [0x71200a, 0xb1420d, 0x8e3000, 0x993611, 0x58210b]
const water = [0x94c4d6, 0xe4f6fd, 0x8cceeb, 0xd7dff4]
const matrix = new T.Matrix4(),
  point = vec(),
  dims = vec(),
  up = vec(0, 1, 0),
  rot = new T.Quaternion()

// A splash separates at the moving rim. An expanding drop becomes a
// flattened lens of liquid when it reaches the floor. Adjacent lenses
// merge into several irregular pools with a bright meniscus.
export function liquid(root, m) {
  const ink = m.kind === 'pot',
    drink = m.kind === 'cup'
  const palette = ink ? paint : drink ? tea : water
  const rng = randomSeed(1639 + (drink ? 179 : ink ? 726 : 0))
  const n = ink ? 144 : drink ? 152 : 63
  const mat = standard(0xffffff, { roughness: 0.151, metalness: 0.118 })
  if (!ink) {
    mat.transparent = true
    mat.opacity = drink ? 0.77 : 0.52
  }
  const drops = new T.InstancedMesh(geometry('berry'), mat, n)
  drops.frustumCulled = false
  drops.receiveShadow = true
  drops.visible = false
  root.add(drops)
  const spots = []
  const wet = (m.wet = [])
  for (let j = 0; j < n; j++) {
    const pop = j % 3 === 0
    const a = TAU * rng()
    const time = pop ? m.crash - 0.018 + rng() * 0.062 : m.rim + 0.042 + rng() * (m.crash - m.rim - 0.045)
    const p = trajectory(m, min(time, m.crash))
    const y0 = pop ? 0.043 : max(0.061, p.y + (drink ? 0.276 : 0.471) * cos(p.angle))
    const h = floor(m) - 0.006
    const v = (pop ? 3.615 : 2.281) * (0.281 + 0.719 * rng())
    const life = (v + sqrt(v * v + 38.62 * (y0 - h))) / 19.31
    const pos = p.d + (pop ? 0.214 : (drink ? 0.24 : 0.389) * sin(p.angle))
    const startX = pos * m.dx + 0.12 * cos(a)
    const startZ = pos * m.dz + 0.12 * sin(a)
    const index = j % palette.length
    const gene = j % 11 === 0 ? 0.81 : 1
    const target = ink ? index * 1.627 : 0.576
    const spread = ink ? 0.371 : drink ? 0.142 : 0.111
    const width = spread + (1.024 - spread) * rng() ** 2.3
    const dx = cos(target) * spread * 1.253 + width * cos(a)
    const dz = sin(target) * spread * 1.253 + width * sin(a)
    const radius = m.edge + 0.688 + (drink ? 0.194 : ink ? 0.215 : 0.073)
    const endX = radius * m.dx + max(m.dx === 1 ? -0.394 : -2, min(m.dx === -1 ? 0.391 : 2, dx))
    const endZ = radius * m.dz + max(m.dz === 1 ? -0.683 : -2, dz)
    const size = 0.026 + 0.056 * rng()
    const mark = (j < palette.length ? 0.314 : 0.039 + 0.164 * rng() ** 2) * gene
    const yaw = a + 0.173 * rng()
    drops.setColorAt(j, color(palette[index]))
    spots.push({
      time,
      startX,
      startZ,
      y0,
      v,
      life,
      h,
      endX,
      endZ,
      size,
      mark,
      yaw,
      flat: 0.536 + 0.488 * rng(),
      pop,
    })
    if (ink)
      wet.push({
        time: time + life,
        x: endX + m.x,
        z: endZ + m.z,
        size: mark * 0.38 + 0.103,
        shade: palette[index],
      })
  }
  let still = false
  return (age) => {
    drops.visible = age >= m.rim
    if (!drops.visible) {
      still = false
      return
    }
    if (still) return
    if (age > m.crash + 0.636) still = true
    for (const [j, s] of spots.entries()) {
      const dt = age - s.time
      if (dt <= 0) matrix.makeScale(0, 0, 0)
      else {
        const u = saturate(dt / s.life)
        point.set(
          s.startX + (s.endX - s.startX) * u,
          max(s.h, s.y0 + dt * (s.v - 9.655 * dt)),
          s.startZ + (s.endZ - s.startZ) * u,
        )
        const squish = saturate((dt - s.life) / 0.09)
        const l = s.size * min(1, dt * 38)
        const w = (l + (s.mark - l) * squish) * (ink ? 1.34 : 1.074)
        const rise = min(1, abs(s.v - 19.31 * dt) * 0.086) * 1.383
        const height = l * (1 + rise) * (1 - squish) + (0.009 + 0.038 * s.mark) * squish
        dims.set(w, height, w * s.flat)
        matrix.compose(point, rot.setFromAxisAngle(up, s.yaw), dims)
      }
      drops.setMatrixAt(j, matrix)
    }
    drops.instanceMatrix.needsUpdate = true
  }
}

function signature() {
  const d = sculpture()
  d.ball([0, 0, 0.026], [0.047, 0.003, 0.031], 0xffffff, 11, 6)
  for (const s of [-1, 1]) {
    d.ball([s * 0.023, 0, 0.037], [0.035, 0.003, 0.027], 0xffffff, 11, 6)
    d.ball([s * 0.023, 0, -0.045], [0.02, 0.003, 0.027], 0xffffff, 10, 6)
    d.ball([s * 0.059, 0, -0.021], [0.016, 0.003, 0.023], 0xffffff, 10, 6)
  }
  return d.combine()
}

// The brush pot leaves a little paint on individual paws. Like marks in
// the garden, each print is sampled from an actual foot at touchdown.
export function pawPaint(parent, m, reward = () => {}) {
  const shades = new Set()
  const maxPrints = 104
  const prints = new T.InstancedMesh(
    asset('signature', signature),
    standard(0xffffff, { roughness: 0.413 }),
    maxPrints,
  )
  prints.frustumCulled = false
  prints.count = 0
  prints.visible = false
  parent.add(prints)
  const soles = Array.from({ length: 4 }, () => ({ grounded: false, tint: null, left: 0 }))
  let next = 0
  return (cat, p) => {
    if (!m.dropped) {
      next = prints.count = 0
      prints.visible = false
      for (const leg of soles) leg.left = 0
      return
    }
    if (!m.wet || m.falling < m.rim) return
    const floor = p.floor?.kind === 'floor' && !p.hidden
    cat.root.updateMatrix()
    for (const [j, leg] of cat.legs.entries()) {
      const bone = leg.joints[3]
      const v = soles[j]
      if (!floor || leg.step.swing > 0.031 || bone.center.y > 0.127) {
        v.grounded = false
        continue
      }
      if (v.grounded) continue
      v.grounded = true
      point.set(0, -0.077, -0.078).applyQuaternion(bone.frame).add(bone.center).applyMatrix4(cat.root.matrix)
      const spot = m.wet.find(
        (s) => m.falling >= s.time && (point.x - s.x) ** 2 + (point.z - s.z) ** 2 <= s.size ** 2,
      )
      if (spot) {
        if (shades.size < 3) {
          shades.add(spot.shade)
          if (shades.size === 3) reward()
        }
        v.left = 7
        v.tint = color(spot.shade)
      }
      if (v.left <= 0) continue
      const scale = 1.062 + 0.084 * v.left--
      point.y = 0.0175
      matrix.compose(point, rot.setFromAxisAngle(up, p.yaw + 0.038 * leg.s), dims.set(scale, 1, scale))
      prints.setMatrixAt(next, matrix)
      prints.setColorAt(next, v.tint)
      next = (next + 1) % maxPrints
      prints.count = min(maxPrints, prints.count + 1)
      prints.visible = true
      prints.instanceMatrix.needsUpdate = true
      prints.instanceColor.needsUpdate = true
    }
  }
}
