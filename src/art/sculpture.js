import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { color, patch, sweep } from './shape.js'

const { PI, sin, cos } = Math
const TAU = 2 * PI

// Join the coloured pieces into one draw call for each finish. Geometries
// are consumed here and must be private to this sculpture.
export function sculpture(ivory = 0xffffff) {
  const parts = []
  function coat(g, shade = ivory) {
    if (!g.attributes.color) {
      const rgb = new Float32Array(g.attributes.position.count * 3)
      const tint = color(shade)
      for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i)
      g.setAttribute('color', new T.BufferAttribute(rgb, 3))
    }
    parts.push(g)
    return g
  }
  function ball(pos, dims, c = ivory, cols = 14, rows = 8) {
    const g = patch(
      cols,
      rows,
      (u, v) => {
        const a = u * TAU,
          b = (v - 0.5) * PI
        return [
          pos[0] + sin(a) * cos(b) * dims[0],
          pos[1] + sin(b) * dims[1],
          pos[2] + cos(a) * cos(b) * dims[2],
        ]
      },
      false,
      true,
    )
    coat(g, c)
  }
  function line(points, r, c = ivory, n = 24, sides = 7) {
    coat(sweep(points, r, n, sides), c)
  }
  function combine() {
    const out = mergeGeometries(parts)
    for (const g of parts) g.dispose()
    return out
  }
  return { coat, line, ball, combine }
}
