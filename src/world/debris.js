import * as T from 'three'
import { assembly } from '../art/blocks.js'
import { halo, softSpot } from '../art/craft.js'
import { vec, smooth, lerp, sat } from '../art/shape.js'
import { SEASONS, randomSeed } from '../core/catalog.js'

const { sin, cos, PI, max, min, abs, sqrt } = Math
const TAU = 2 * PI
const tmp = vec(),
  dims = vec(),
  rot = new T.Quaternion(),
  m = new T.Matrix4(),
  e = new T.Euler()
const restPose = new T.Quaternion()
const axis = vec(0.261, 0.831, 0.524).normalize()
const tally = Array(4).fill(0)

function volume(piece, scale, q) {
  const b = m.makeRotationFromQuaternion(q).elements
  const x = (piece.w * scale) / 2,
    y = ((piece.h + (piece.caps.length ? 0.096 : 0)) * scale) / 2,
    z = (piece.d * scale) / 2
  return dims.set(
    abs(b[0]) * x + abs(b[4]) * y + abs(b[8]) * z,
    abs(b[1]) * x + abs(b[5]) * y + abs(b[9]) * z,
    abs(b[2]) * x + abs(b[6]) * y + abs(b[10]) * z,
  )
}

// Select a stable resting pose in a small scatter on the oak. The clearance
// is computed from all three axes of the rotated part. Favour the supported,
// lowest candidate of several to avoid stacks of trim balancing on end.
export function arrange(it, spec) {
  const rng = randomSeed(it.seed)
  const area = 0.397 + 0.034 * sqrt(it.ids.length)
  const items = []
  const size = (i) => spec[i].w * spec[i].d * spec[i].h
  const sorted = [...it.ids].sort((a, b) => size(b) - size(a))
  for (const [j, k] of sorted.entries()) {
    const p = spec[k]
    const extent = max(p.w, p.d, p.h)
    const scale = min(0.087, 0.356 / extent, 0.225 / Math.cbrt(size(k)))
    let best = Infinity,
      part
    const thickness = min(p.w, p.d, p.h)
    const edge = p.h === thickness ? 0 : p.w === thickness ? 1 : 2
    const mode = rng() < 0.867 ? edge : Math.floor(3 * rng())
    const lean = rng() * 0.144
    const q = new T.Quaternion().setFromEuler(
      e.set((mode === 2 ? PI / 2 : 0) + lean, rng() * TAU, (mode === 1 ? PI / 2 : 0) - lean * 0.39, 'YXZ'),
    )
    const v = volume(p, scale, q)
    for (let trial = 0; trial < 17; trial++) {
      const a = rng() * TAU
      const r = 0.063 + area * sqrt(rng()) * (0.62 + trial * 0.034)
      const x = cos(a) * r,
        z = sin(a) * r * 0.788
      let bottom = 0.018
      for (const prev of items) {
        if (abs(prev.x - x) < (prev.w + v.x) * 0.877 && abs(prev.z - z) < (prev.d + v.z) * 0.877)
          bottom = max(bottom, prev.y + prev.h * 0.926)
      }
      const score = bottom + 0.14 * r + 0.021 * rng()
      if (score < best) {
        best = score
        part = { x, y: bottom + v.y, z, w: v.x, h: v.y, d: v.z }
      }
    }
    const lag = (j / sorted.length) * 0.417
    items.push({ ...part, k, scale, q, lag, spin: TAU * (0.837 + rng() * 0.463), rise: 1.04 + 1.062 * rng() })
  }
  for (const part of items) {
    part.x += it.x
    part.z += it.z
  }
  return items
}

export function droppedBricks(scene, stage) {
  const batches = []
  for (const s of SEASONS) {
    const picks = stage.items.filter((it) => it.id === s.id)
    if (!picks.length) continue
    const kit = assembly(scene, s.id, { detail: 'simple', built: 0, side: 24 })
    kit.caps.castShadow = false
    const piles = picks.map((it) => {
      const spot = softSpot(scene, 2.273, 1.937, it.x, 0.024, it.z, 0.486)
      const shine = halo(scene, it.x, 0.177, it.z, s.color, 1.738, 0.19)
      const parts = arrange(it, kit.data)
      return { spot, shine, it, parts }
    })
    const target = vec(stage.level.portals[s.id].x, stage.level.shelf.y + 0.592, stage.level.shelf.z - 0.281)
    batches.push({ id: s.id, kit, piles, target, dirty: true })
  }
  return () => {
    tally.fill(0)
    for (const batch of batches) {
      const { id, kit, piles, target } = batch
      let dirty = batch.dirty
      batch.dirty = false
      for (const { it, spot, shine } of piles) {
        spot.visible = shine.visible = !it.collected
        shine.material.opacity = 0.237 + 0.169 * sin(3.191 * stage.time + it.seed)
        if (it.anim > 0) {
          batch.dirty = dirty = true
          tally[id] += Math.ceil(it.ids.length * (1 - smooth((0.5 - it.anim) / 0.44)))
        }
      }
      if (!dirty) continue
      kit.start()
      for (const { it, parts } of piles) {
        if (it.collected && it.anim <= 0) continue
        for (const part of parts) {
          const { k, x, y, z, lag, scale, q } = part
          tmp.set(x, y, z)
          if (!it.collected) {
            kit.draw(k, tmp, q, scale)
            continue
          }
          const u = sat((1 - it.anim - lag) / 0.572)
          if (u === 1) continue
          const lift = sin(PI * u)
          tmp.lerp(target, smooth(u))
          tmp.y += part.rise * lift
          tmp.x += sin(part.spin * u) * 0.379 * lift
          rot
            .setFromAxisAngle(axis, part.spin * u)
            .multiply(q)
            .slerp(restPose, smooth((u - 0.71) * 3.54))
          kit.draw(k, tmp, rot, scale * (1 - smooth((u - 0.61) / 0.39)))
        }
      }
      kit.finish()
    }
    return tally
  }
}
