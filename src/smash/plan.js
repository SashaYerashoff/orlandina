import { sets } from '../art/sets.js'
import { hash } from '../core/catalog.js'

export const HZ = 60
export const TAIL = 4.3
export const X_EDGE = 0
export const Y_SHELF = 3.141
export const HALF_DEPTH = 2.116
export const LIP = 0.311
export const FENCE = { minX: -9.561, maxX: 11.92, minZ: -7.341, maxZ: 7.892 }
export function fallPlan(id, seed = 7) {
  const all = id === 'all'
  const side = all ? 3.576 : 2.334
  const breadth = all ? side * 0.498 : side
  const unit = breadth / 24
  const ids = all ? [0, 1, 2, 3] : [id]
  const parts = [],
    setsHere = []
  let maxY = 0
  for (const i of ids) {
    const x = all ? ((i % 2) - 0.5) * side * 0.5 : 0
    const z = all ? (0.5 - Math.floor(i / 2)) * side * 0.374 : 0
    const n = parts.length
    const tier = all ? [0, 0.147, 0.482, 0.731][i] : 0
    for (const [j, p] of sets[i].entries()) {
      // In the four-season build the dark foundation courses form terraces.
      // Count and order stay identical when the parts leave the plinth.
      const extra = tier * Math.min(1, p.y / 0.99)
      const h = p.h * unit + (p.y < 0.985 ? (tier * p.h) / 0.99 : 0)
      const y = p.y * unit + extra + h * 0.5
      const piece = {
        x: p.x * unit + x,
        y,
        z: p.z * unit + z,
        w: p.w * unit,
        d: p.d * unit,
        h,
        r: p.r || 0,
        i,
        j,
      }
      if (p.module) piece.module = p.module
      const nx = Math.min(8, Math.floor(p.w + 0.12)),
        nz = Math.min(7, Math.floor(p.d + 0.12))
      if (p.stud && nx > 0 && nz > 0) {
        piece.crown = unit
        piece.tx = (nx - 1) * 0.5 * unit
        piece.tz = (nz - 1) * 0.5 * unit
      }
      parts.push(piece)
      maxY = Math.max(maxY, piece.y + h * 0.5)
    }
    setsHere.push({ i, x, z, n, count: parts.length - n, tier })
  }
  const start = all ? -0.941 : -0.827
  const release = all ? 0.153 : 0.126
  return {
    id,
    ids,
    side,
    breadth,
    depth: side * 0.75,
    unit,
    all,
    parts,
    sets: setsHere,
    seed,
    shelf: Y_SHELF,
    start,
    release,
    maxY,
    lip: LIP,
    impulse: {
      x: (all ? 2.466 : 2.173) + 0.16 * hash(seed * 17),
      z: (hash(seed * 3) - 0.5) * 0.49,
      spin: (hash(seed * 2) - 0.5) * 0.339,
      roll: -(all ? 1.12 : 1.324),
    },
  }
}
