import * as T from 'three'
import { asset, geometry } from './craft.js'
import { patch } from './shape.js'

// Scenery uses a small number of interchangeable unit meshes. The recipes,
// instance matrices and colours never change. Reducing the tessellation of
// the whole batch doesn't allocate new geometries while the camera moves.
function proxy(kind) {
  return asset('distant:' + kind, () => {
    switch (kind) {
      case 'ball':
        return new T.SphereGeometry(0.5, 9, 6)
      case 'berry':
        return new T.SphereGeometry(0.5, 6, 4)
      case 'cushion':
        return geometry('block')
      case 'pot':
        return new T.CylinderGeometry(0.5, 0.383, 1, 7)
      case 'pole':
        return new T.CylinderGeometry(0.5, 0.5, 1, 6)
      case 'coin':
        return new T.CylinderGeometry(0.5, 0.5, 1, 10)
      case 'hoop':
        return new T.TorusGeometry(0.45, 0.05, 4, 14)
      case 'ring':
        return new T.TorusGeometry(0.474, 0.026, 4, 12)
      case 'sprig':
        return new T.ConeGeometry(0.5, 1, 6)
      case 'leaf':
        return patch(
          2,
          4,
          (u, v) => {
            const w = Math.sin(v * Math.PI) ** 0.7 * (u - 0.5)
            return [w, 0.026 * Math.cos(v * Math.PI) - 0.12 * Math.abs(w) - 0.16 * (v - 0.5) ** 2, v - 0.5]
          },
          true,
        )
      default:
        return geometry('slab')
    }
  })
}
const tiny = new Set(['ball', 'berry', 'pole', 'coin', 'ring', 'hoop', 'sprig', 'leaf', 'pot'])
const tiers = new Map()
const alternatives = new WeakMap()

// Scenic sculptures can supply a corresponding pair of lighter meshes
// with identical materials, coordinate frames and UV conventions.
export function distant(geometry, mid, far = mid, delicate = false) {
  alternatives.set(geometry, { meshes: [geometry, mid, far], tiny: delicate })
  return geometry
}
function detail(kind) {
  if (tiers.has(kind)) return tiers.get(kind)
  const source = geometry(kind)
  const near = kind === 'ball' ? asset('sphere12', () => new T.SphereGeometry(0.5, 12, 8)) : source
  const far = proxy(kind)
  const mid = kind === 'block' ? geometry('inlay') : kind === 'cushion' ? geometry('block') : far
  const bundle = [near, mid, far]
  tiers.set(kind, bundle)
  return bundle
}
export function batchDetail(node, background = false) {
  const pool = []
  node.traverse((obj) => {
    if (!obj.isInstancedMesh) return
    const g = obj.geometry,
      key = g.userData.unit
    const custom = alternatives.get(g)
    if (custom) {
      pool.push({ obj, casts: obj.castShadow, ...custom })
      return
    }
    if (!key || key === 'slab' || key === 'paper') return
    const meshes = detail(key)
    pool.push({ obj, meshes, casts: obj.castShadow, tiny: tiny.has(key) })
  })
  let previous = -1
  return (distance, quality) => {
    const at = distance + (background ? 9.5 : 0) + (quality === 'low' ? 10 : quality === 'medium' ? 4 : 0)
    const tier = at > 27.5 ? 2 : at > 14.1 ? 1 : 0
    if (previous === tier) return
    previous = tier
    for (const entry of pool) {
      entry.obj.geometry = entry.meshes[tier]
      entry.obj.castShadow = entry.casts && !(entry.tiny && (tier === 2 || (background && tier === 1)))
    }
  }
}
