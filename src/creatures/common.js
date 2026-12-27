import * as T from 'three'
import { asset, Craft, TAU } from '../art/craft.js'
import { color, group, mesh, patch, standard, sweep, table, vec } from '../art/shape.js'

const { sin, cos, PI } = Math
export const ink = 0x291e34,
  ivory = 0xffeed3,
  mint = 0x35b9ae,
  saffron = 0xffb835,
  lip = 0xaa2738
// lathed sections can shift along the body's longitudinal axis.
export function form(key, rows, half = false, segments = 22, rings = 22) {
  return asset('character/' + key, () =>
    patch(
      segments,
      rings,
      (u, v) => {
        const a = u * TAU
        const y = T.MathUtils.lerp(rows[0][0], rows.at(-1)[0], v)
        const w = Math.max(0.0001, table(rows, y, 1)),
          d = Math.max(0.0001, table(rows, y, 2))
        const cz = rows[0].length > 3 ? table(rows, y, 3) : 0
        return [sin(a) * w, y, cz - cos(a) * d]
      },
      true,
      true,
    ),
  )
}
export function line(b, key, c, pts, radius, polish = 'paint', seg = 15) {
  const shape = asset(key, () => sweep(pts, radius, seg, 7))
  b.put(shape, c, 0, 0, 0, 1, 1, 1, 0, polish)
}
export function eye(b, x, y, z, size = 1, dir = 1, angry = 1, iris = saffron, lid = ink) {
  const a = b.at(x, y, z, dir * 0.263, size)
  a.ball(ivory, 0, 0, 0, 0.191, 0.223, 0.118, [0, 0, dir * 0.18], 'glaze')
  a.ball(iris, -0.012 * dir, -0.006, 0.052, 0.149, 0.182, 0.046, 0, 'glaze')
  a.ball(ink, -0.021 * dir, -0.014, 0.078, 0.09, 0.124, 0.022)
  a.ball(0xffffff, -0.036 * dir, 0.017, 0.089, 0.033, 0.036, 0.022, 0, 'bulb')
  a.ball(lid, 0, 0.082, 0.049, 0.297, 0.068, 0.093, [0, 0, dir * 0.42 * angry])
}
export function pair(b, w, y, z, size = 1, angry = 1, iris, lid) {
  for (const s of [-1, 1]) eye(b, s * w, y, z, size, s, angry, iris, lid)
}
export function windingKey(parent, c) {
  const b = new Craft(parent)
  b.post(c, [0, 0, 0], [0, 0, -0.339], 0.051, 'bronze')
  for (const d of [-1, 1]) b.put('hoop', c, 0.123 * d, 0, -0.372, 0.288, 0.287, 0.428, 0, 'foil')
  return b.bake()
}
export function openStar(b, x, y, z, s, c) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU
    b.put(
      'sprig',
      c,
      x - 0.31 * s * sin(a),
      y + 0.31 * s * cos(a),
      z,
      0.471 * s,
      0.618 * s,
      0.28 * s,
      [0, 0, a],
      'foil',
    )
  }
  b.put('coin', c, x, y, z, 0.673 * s, 0.14 * s, 0.673 * s, [PI / 2, 0, 0], 'foil')
}

export function pulse(parent, tint = 0xff4b28) {
  const ring = group(parent)
  const bands = []
  for (let i = 0; i < 2; i++) {
    const shape = asset('waveband' + i, () => new T.TorusGeometry(1, 0.049, 7, 78))
    const material = new T.MeshBasicMaterial({
      color: i === 0 ? tint : 0xffe399,
      transparent: true,
      opacity: 0.87,
      depthWrite: false,
      toneMapped: false,
    })
    const band = mesh(ring, shape, material)
    band.rotation.x = -PI / 2
    band.castShadow = band.receiveShadow = false
    bands.push(band)
  }
  ring.visible = false
  return (state) => {
    const wave = state.traps.at(-1)
    ring.visible = !!wave
    if (!wave) return
    ring.position.set(wave.x, wave.y + 0.071, wave.z)
    for (const [i, o] of bands.entries()) {
      const r = Math.max(0.012, wave.r - i * 0.183)
      o.scale.set(r, r, i === 0 ? 2.387 : 1.04)
      o.material.opacity = Math.max(0, Math.min(0.895, (12 - r) * 0.411))
    }
  }
}
