import * as T from 'three'
import { asset, TAU, tex } from './craft.js'
import { color, patch, sweep, standard } from './shape.js'
import { distant } from './detail.js'
import { powder } from './frost.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, PI, pow, abs } = Math
const clock = { value: 0 }
export function winterWind(t) {
  clock.value = t
}

function needles() {
  return asset('blue spruce', () => {
    const mat = standard(0xffffff, {
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.868,
      alphaTest: 0.512,
      map: tex('spruce'),
    })
    mat.customProgramCacheKey = () => 'spruce needles'
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.windTime = clock
      shader.vertexShader =
        'uniform float windTime;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          float t=windTime+instanceMatrix[3].x*1.781+instanceMatrix[3].z*2.694;
          float snowWeight=position.z*position.z;
          transformed.x+=.018*snowWeight*sin(t*1.617+position.x*.76);
          transformed.y+=.016*snowWeight*cos(t*2.361);
          #include <project_vertex>`,
        )
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <alphatest_fragment>',
          `
             diffuseColor.a*=smoothstep(.737,2.994,vViewPosition.z);
             #include <alphatest_fragment>`,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `
             #include <normal_fragment_begin>
             normal=normalize(normal+.281*vec3(0.,1.,.112));`,
        )
    }
    return mat
  })
}

// Local +Z points from the branch joint to its tip. Near the end the
// branches droop under the weight of the last snowfall. Each silhouette
// keeps its open notches and shaded underside through detail changes.
function fan(tile, tier = 0) {
  return asset('fir fan ' + tile + '/' + tier, () => {
    const g = patch(
      [5, 3, 2][tier],
      [6, 4, 2][tier],
      (u, v) => {
        const x = u - 0.5
        const y =
          (0.127 + 0.351 * v) * (-3.16 * x * x) +
          0.091 * sin(PI * v) -
          0.29 * v ** 2 +
          0.031 * sin(x * 9.367 + v * 1.682)
        const c = color(0xf6faff).multiplyScalar(0.39 + 0.667 * v + 0.17 * abs(x))
        return [x, y, v, c]
      },
      true,
    )
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(
        i,
        0.005 + (tile % 2) * 0.5 + 0.49 * uv.getX(i),
        0.006 + (tile < 2 ? 0.5 : 0) + 0.488 * uv.getY(i),
      )
    }
    if (!tier) distant(g, fan(tile, 1), fan(tile, 2), true)
    return g
  })
}
export function sprig(b, tile, x, y, z, width, height, length, rotation, tint = 0xffffff) {
  b.put(fan(tile), tint, x, y, z, width, height, length, rotation, needles(), false)
}

function icyCap(tier = 0) {
  return asset('snowpack over fir ' + tier, () => {
    const g = patch(
      [13, 8, 6][tier],
      [10, 6, 4][tier],
      (u, t) => {
        const a = u * TAU
        const y = cos(a),
          x = sin(a)
        const k = pow(sin(PI * t), 0.413)
        const w = k * (0.386 + 0.067 * cos(t * 13.53) + 0.021 * sin(a * 7 + t * 16))
        const arch = 0.073 + 0.157 * sin(t * PI) - 0.209 * t * t
        const lobe = 1 + 0.033 * sin(12 * t + 4.831 * x) + 0.011 * sin(9 * a + 2.132 * t)
        const c = color(0x788ecb).lerp(color(0xffffff), 0.391 + 0.438 * y + 0.162 * t)
        const h = 0.213 * (1 + 0.235 * cos(t * 17 + x * 3.43)) * k * y
        return [x * w, arch + h - 0.23 * x * x * k, t * lobe, c]
      },
      true,
      true,
    )
    if (!tier) distant(g, icyCap(1), icyCap(2), true)
    return g
  })
}
function taperedTrunk() {
  return asset('fir trunk', () =>
    sweep(
      [
        [0, -0.294, 0],
        [0.041, 0.121, 0],
        [-0.045, 0.827, 0.035],
        [0.039, 1.951, -0.041],
        [-0.032, 3.813, 0],
        [0.012, 5.183, 0.024],
      ],
      (t) => 0.213 * (1 - t ** 0.683) + 0.021,
      12,
      8,
    ),
  )
}
export function spruceTree(builder, x, y, z, size = 1, seed = 51, detail = true, indoors = false) {
  const rng = randomSeed(81339 + Math.round(seed * 188.14))
  const k = size * (indoors ? 1 : 0.944 + 0.184 * rng())
  const h = size * (indoors ? 1 : 0.86 + 0.234 * rng())
  const b = builder.at(x, y, z, seed, [k, h, k]).tilt((rng() - 0.5) * 0.069, (rng() - 0.5) * 0.103)
  const load = 0.713 + 0.437 * rng()
  const cap = icyCap(),
    fresh = powder(true)
  b.put(taperedTrunk(), 0x69372d, 0, 0, 0, 1, 1, 1, 0, 'oak', detail)
  const tint = seed % 2 === 0 ? 0xf9faff : 0xe9f2ff
  for (let j = 0; j < 7; j++) {
    const t = j / 6
    const base = 1.069 + t * 3.833
    const r = 1.654 - 0.991 * t - 0.317 * t * t
    const n = Math.round((detail ? 7 : 6) - 3.36 * t)
    const a = 2.39996 * j
    for (let i = 0; i < n; i++) {
      const angle = a + (i * TAU) / n + 0.253 * rng()
      const tilt = 0.197 - 0.163 * t + 0.233 * rng()
      const roll = 0.323 * (rng() - 0.5)
      const y = base + 0.234 * rng()
      const span = r * (0.846 + 0.299 * rng())
      const w = span * (1.021 + 0.197 * rng()) + 0.313 * t
      const shift = [tilt, angle, roll]
      const height = 0.616 * span + 0.316
      if (indoors) {
        sprig(b, 0, 0, y, 0, w * 1.14, height * 1.37, span * 1.088, shift, 0xfffbc3)
        sprig(
          b,
          0,
          0,
          y - 0.173,
          0,
          w * 1.149,
          height * 1.658,
          span * 0.921,
          [tilt - 0.134, angle + 0.363, roll - 0.14],
          0xc7eabe,
        )
        sprig(
          b,
          0,
          0,
          y + 0.254,
          0,
          w * 0.951,
          height * 1.344,
          span * 0.947,
          [tilt - 0.418, angle + 0.157, roll + 0.249],
          0xffefa1,
        )
        continue
      }
      const heavy = (i + j) % 3 !== 1
      sprig(b, heavy ? 2 : 1, 0, y, 0, w * 1.104, height, span, shift, 0xd6e8ed)
      if (detail && heavy && j < 5) {
        sprig(
          b,
          0,
          0,
          y - 0.123,
          0,
          w * 0.821,
          height * 1.521,
          span * 0.956,
          [tilt + 0.098, angle + 0.248, roll + 0.381],
          0x83aabd,
        )
      }
      if (!heavy && !detail && j < 6) continue
      const stretch = heavy ? 0.937 : 0.801
      b.put(cap, tint, 0, y + 0.021, 0, w * stretch, height * load, span * stretch, shift, fresh, detail)
    }
  }
  for (let i = 0; i < 3; i++) {
    const a = (i * TAU) / 3
    sprig(b, indoors ? 0 : 2, 0, 4.812, 0, 0.543, 0.441, 0.751, [-1.164, a, 0], tint)
  }
  if (!indoors) b.put(cap, 0xffffff, 0, 4.94, 0, 0.513, 0.718, 0.613, [-1.432, 0, 0], fresh, detail)
}
