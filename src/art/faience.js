import * as T from 'three'
import { asset, TAU, tex } from './craft.js'
import { color, patch } from './shape.js'
import { randomSeed } from '../core/catalog.js'

// The borders in the limestone atlas are hand drawn. Inset the coordinates
// enough to keep neighbouring patterns out of the mipmapped image.
const panels = [
  [0.505, 0.383, 0.992, 0.492],
  [0.505, 0.264, 0.992, 0.37],
  [0.505, 0.144, 0.992, 0.258],
  [0.505, 0.008, 0.992, 0.139],
  [0.012, 0.014, 0.489, 0.486],
  [0.563, 0.154, 0.69, 0.245],
]
function enamel() {
  return asset('material/faience', () => {
    const mat = new T.MeshStandardMaterial({ map: tex('faience'), roughness: 0.513, metalness: 0.198 })
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
             #include <map_fragment>
             float metal=max(0.,diffuseColor.r-diffuseColor.b);
             float channel=dot(diffuseColor.rgb,vec3(.31,.53,.16));
          `,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `
             #include <metalnessmap_fragment>
             metalnessFactor+=.218*metal;
          `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
             #include <normal_fragment_maps>
             vec2 relief=vec2(dFdx(channel),dFdy(channel));
             normal=normalize(normal-vec3(relief*.36,0.));
          `,
        )
    }
    mat.userData.reflectWater = true
    mat.customProgramCacheKey = () => 'inlaid enamel'
    return mat
  })
}

function painted(g, n, invert = false) {
  const [x0, y0, x1, y1] = panels[n]
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i)
    uv.setXY(i, x0 + (x1 - x0) * (invert ? 1 - u : u), y0 + (y1 - y0) * uv.getY(i))
  }
  return g
}
export function relief(b, n, x, y, z, w, h, r = 0, repeat = 1, reverse = false) {
  const plane = asset('hieroglyph-' + n + '-' + reverse, () => painted(new T.PlaneGeometry(1, 1), n, reverse))
  const mat = enamel()
  const set = b.at(x, y, z, typeof r === 'number' ? r : 0)
  const width = w / repeat
  for (let i = 0; i < repeat; i++) {
    const off = width * (i + 0.5 - repeat * 0.5)
    set.put(plane, 0xfff3e7, off, 0, 0, width + 0.0006, h, 1, typeof r === 'number' ? 0 : r, mat, false)
  }
}
// A ribbon follows the varying radius of a papyriform capital. One local
// mesh per pattern can be instanced around any number of columns.
export function drum(b, n, bottom, top, r0, r1, steps) {
  const shape = asset(['drum', n, r0, r1, steps].join('/'), () => {
    const width = TAU / steps
    return painted(
      patch(Math.max(8, Math.ceil(28 / steps)), 1, (u, v) => {
        const r = r0 + (r1 - r0) * v
        const a = (u - 0.5) * width
        return [r * Math.sin(a), v, r * Math.cos(a)]
      }),
      n,
    )
  })
  const mat = enamel()
  for (let j = 0; j < steps; j++)
    b.put(shape, 0xfff5e9, 0, bottom, 0, 1, top - bottom, 1, (j * TAU) / steps, mat, false)
}

// A boundary loop with clipped, occasionally chipped corners. The middle of
// each flagstone stays level so the planted toes are flush with the surface.
export function hewn(variant = 0) {
  return asset('quarried' + variant, () => {
    const rand = randomSeed(8192 + variant * 385)
    const points = []
    for (let edge = 0; edge < 4; edge++) {
      const inset = 0.022 + 0.036 * rand()
      const chip = 0.091 + 0.784 * rand()
      for (const [u, shrink] of [
        [inset, 0.009],
        [chip - 0.041, 0.001],
        [chip, 0.029 * rand()],
        [chip + 0.036, 0.002],
        [1 - inset, 0.007],
      ]) {
        const a = u - 0.5,
          b = 0.5 - shrink
        points.push({ x: [a, b, -a, -b][edge], z: [b, -a, -b, a][edge], nick: shrink, w: rand() })
      }
    }
    const rings = [
      [0.0, -0.5, 0.562],
      [0.879, -0.5, 0.697],
      [0.993, -0.396, 0.744],
      [1, 0.211, 0.864],
      [0.992, 0.372, 0.988],
      [0.957, 0.477, 1.08],
      [0.902, 0.497, 1.014],
      [0, 0.5, 1.014],
    ]
    return patch(
      points.length,
      rings.length - 1,
      (u, v) => {
        const ring = Math.round(v * (rings.length - 1))
        const [diameter, height, ao] = rings[ring]
        const { x, z, nick, w } = points[Math.round(u * points.length) % points.length]
        const a = diameter * (1 + (ring === 4 || ring === 5 ? (0.5 - w) * 0.03 - nick * 0.972 : 0))
        const y = height - (ring === 4 || ring === 5 ? nick * 6.844 + 0.019 * w : ring === 3 ? 0.094 * w : 0)
        const shade = ao * (ring === 5 ? 1 - w * 0.162 : 1)
        return [a * x, y, a * z, color(0xffffff).multiplyScalar(shade)]
      },
      false,
      true,
    )
  })
}
