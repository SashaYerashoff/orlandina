import * as T from 'three'
import { asset, TAU, tex } from './craft.js'
import { patch, standard, table, color } from './shape.js'
import { beveledBox } from './bevel.js'
import { distant } from './detail.js'

const { PI, sin, cos } = Math
export const redWrap = 1,
  greenWrap = 0,
  rug = 2,
  starGlass = 3
export function paper(tile, flat = false) {
  return asset('Yuletide pattern ' + tile + (flat ? ' thin' : ''), () => {
    const glass = tile === starGlass
    const fabric = tile === rug
    const map = tex('joulu')
    const m = standard(0xffffff, {
      map,
      roughness: glass ? 0.274 : fabric ? 0.939 : 0.432,
      emissive: glass ? 0xffffff : 0,
      emissiveMap: glass ? map : null,
      emissiveIntensity: glass ? 0.938 : 0,
      side: flat ? T.DoubleSide : T.FrontSide,
    })
    m.customProgramCacheKey = () => 'wrapping paper ' + tile
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
          #include <uv_vertex>
          vMapUv=uv*vec2(.488,${tile < 2 ? 0.467 : 0.504})+vec2(${(tile % 2) * 0.5 + 0.006},${tile < 2 ? 0.524 : 0.006});
          ${glass ? 'vEmissiveMapUv=vMapUv;' : ''}`,
      )
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
          #include <map_fragment>
          float thread=dot(diffuseColor.rgb,vec3(.397,.391,.212));
          float leaf=smoothstep(.096,.721,thread);
          float surface=fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          diffuseColor.rgb*=1.+${fabric ? '.086' : '.019'}*(surface-.5);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
          #include <normal_fragment_maps>
          normal=normalize(normal-vec3(clamp(vec2(dFdx(thread),dFdy(thread))*.221,vec2(-.127),vec2(.127)),0.));`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
          #include <roughnessmap_fragment>
          roughnessFactor-=leaf*${fabric ? '.115' : '.142'};`,
        )
    }
    return m
  })
}

const satin = () =>
  asset('satin', () =>
    standard(0xffffff, { metalness: 0.292, roughness: 0.217, side: T.DoubleSide, vertexColors: true }),
  )
const cut = [
  [-0.09, 0, 0],
  [-0.04, 0.02, 0.02],
  [0, 0.021, 0.022],
  [0.241, 0.206, 0.166],
  [0.421, 0.298, 0.186],
  [0.557, 0.302, 0.117],
  [0.714, 0.235, 0.034],
  [1, 0, 0.033],
]
function curl(s, tail = false, lod = false) {
  const key = 'curled satin ' + s + (lod ? ' far' : '') + (tail ? ' tie' : '')
  return asset(key, () => {
    const g = patch(lod ? 2 : 4, lod ? 9 : 20, (u, v) => {
      const a = 0.183 * sin(v * TAU) + 0.591 * v
      const side = (u - 0.5) * 0.117
      let x = s * table(cut, v, 1),
        y = table(cut, v, 2),
        z = (0.063 * v - 0.041) * sin(2.5 * v)
      if (tail) {
        x = s * (v * 0.152 + 0.036 * sin(v * 7))
        y = 0.026 - 0.029 * v + 0.037 * sin(v * 4.354)
        z = 0.431 * v - 0.054 * sin(v * 4.22)
        x += side
        if (v > 0.826) z -= (0.065 * (1 - Math.abs(2 * u - 1)) * (v - 0.826)) / 0.174
      } else {
        z += side * cos(a)
        y += side * sin(a)
      }
      const light = 0.63 + 0.377 * sin(PI * u) + 0.249 * cos(v * 9.471 + u)
      return [x, y, z, color(0xffffff).multiplyScalar(light)]
    })
    return lod ? g : distant(g, curl(s, tail, true), curl(s, tail, true))
  })
}
export function ribbon(b, x, y, z, width = 1, shade = 0xffbd3d) {
  const a = b.at(x, y, z, 0, width)
  for (const s of [-1, 1]) {
    a.put(curl(s), shade, 0, 0, 0, 1, 1, 1, 0, satin())
    a.put(curl(s, true), shade, 0, 0, 0, 1, 1, 1, 0, satin())
  }
  a.put('berry', shade, 0, 0.088, 0, 0.159, 0.178, 0.182, 0, 'foil')
}
export function gift(b, x, y, z, size = 1, pattern = 0, shade = 0xffb338, yaw = 0) {
  const a = b.at(x, y, z, yaw, size)
  const material = paper(pattern)
  const shape = asset('creased parcel', () => beveledBox(0.019))
  a.put(shape, 0xffffff, 0, 0.309, 0, 0.743, 0.616, 0.738, 0, material)
  a.put(shape, 0xffffff, 0, 0.584, 0, 0.773, 0.132, 0.786, 0, material)
  a.bar(shade, 0, 0.327, 0, 0.114, 0.663, 0.796, 0, 'foil')
  a.bar(shade, 0, 0.33, 0, 0.79, 0.667, 0.124, 0, 'foil')
  ribbon(a, 0, 0.657, 0, 0.916, shade)
}
