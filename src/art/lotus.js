import * as T from 'three'
import { distant } from './detail.js'
import { asset, TAU } from './craft.js'
import { color, patch, vec, standard } from './shape.js'
import { sculpture } from './sculpture.js'
import { randomSeed } from '../core/catalog.js'

const { PI, sin, cos, pow, abs } = Math
const clock = { value: 0 }
export function pondTime(t) {
  clock.value = t
}
function aquatic(moving) {
  return asset('pond-shoots/' + moving, () => {
    const mat = standard(0xffffff, { vertexColors: true, side: T.DoubleSide, roughness: 0.468 })
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.seconds = clock
      shader.vertexShader =
        'uniform float seconds;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          vec3 sprig=instanceMatrix[3].xyz;
          float roll=seconds*1.82+sprig.x*1.717+sprig.z*.951;
          float wave=sin(roll)+.45*sin(roll*1.824+.52*position.z);
          ${
            moving
              ? `
            transformed.x+=.043*wave*position.y;
            transformed.z+=.072*cos(roll*1.46)*position.y;
          `
              : `
            transformed.y+=.018*wave+.045*sin(roll+position.x*2.7)*position.z;
          `
          }
       `,
        )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
          #include <emissivemap_fragment>
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(.113,.149,.062);
       `,
      )
    }
    mat.userData.reflectWater = false
    mat.customProgramCacheKey = () => 'on-water/' + moving
    return mat
  })
}

function sepal(r, a, w, h, opening, base, tip, lite) {
  return patch(lite ? 2 : 4, lite ? 3 : 5, (u, v) => {
    const breadth = w * pow(sin(PI * v), 0.682) * (u - 0.5) * 2
    const radius = r + v * opening + 0.065 * sin(v * PI)
    const arc = abs(u - 0.5) * 2
    const y = h * pow(v, 0.942) + 0.073 * arc * arc * sin(v * PI) + 0.085 * sin(v * PI)
    const tint = color(base).lerp(color(tip), 0.17 + 0.54 * v * v + 0.248 * arc)
    tint.multiplyScalar(0.47 + 0.612 * v - 0.09 * abs(u - 0.5))
    return [sin(a) * radius + cos(a) * breadth, y, cos(a) * radius - sin(a) * breadth, tint]
  })
}
export function lilyFlower(lite = false) {
  return asset('Nymphaea' + lite, () => {
    const bundle = sculpture()
    for (let i = 0; i < 3; i++) {
      const n = (lite ? 7 : 10) - i
      for (let j = 0; j < n; j++) {
        const a = (j / n) * TAU + 0.35 * i
        const off = 0.072 - 0.019 * i
        const h = 0.194 + 0.107 * i + 0.019 * sin(j * 17.53)
        const out = 0.489 - 0.125 * i + 0.021 * cos(j * 57.393)
        bundle.coat(
          sepal(
            off,
            a,
            0.129 - 0.018 * i,
            h,
            out,
            0xfffcf4,
            i === 0 ? 0xe82472 : i === 1 ? 0xff6093 : 0xffb49e,
            lite,
          ),
        )
      }
    }
    bundle.ball([0, 0.253, 0], [0.151, 0.123, 0.151], 0xffb921, lite ? 6 : 14, lite ? 5 : 8)
    if (!lite)
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * TAU
        bundle.ball([sin(a) * 0.091, 0.342, cos(a) * 0.091], [0.029, 0.064, 0.029], 0xffc539, 6, 4)
      }
    const g = bundle.combine()
    return lite ? g : distant(g, lilyFlower(true))
  })
}
export function roundLeaf(full = false) {
  return asset('round water leaf/' + full, () =>
    patch(
      full ? 98 : 32,
      full ? 19 : 5,
      (u, v) => {
        const a = 0.132 + u * (TAU - 0.254)
        const scale = v * (0.981 + 0.012 * sin(8 * a) + 0.014 * cos(21 * a))
        const x = scale * sin(a),
          z = scale * cos(a)
        const ripple = 0.517 * sin(5 * a) + 0.358 * cos(8 * a) + 0.125 * sin(13 * a)
        const edge = 0.037 * v ** 7 * (1 + ripple)
        const vein = pow(0.5 + 0.5 * cos(a * 14.91 + 0.44 * v), 9)
        const y = 0.013 * sin(PI * v) + 0.016 * ripple * v + 0.011 * vein + edge
        const c = color(0x17604a).lerp(color(0x9aca23), 0.147 + 0.172 * ripple + 0.38 * vein + 0.251 * v ** 6)
        c.multiplyScalar(0.596 + 0.482 * v)
        return [x, y, z, c]
      },
      true,
    ),
  )
}
export function lilies(b, x, y, z, size, a = 0, flower = true) {
  const plant = b.at(x, y, z, a, size)
  const leaf = roundLeaf()
  const surface = aquatic(false)
  plant.put(leaf, 0xe3fbe4, 0, 0.051, 0, 0.699, 1, 0.62, 0, surface, false)
  plant.put(leaf, 0xb7e6bc, -0.691, 0.043, -0.581, 0.422, 1, 0.39, 1.719, surface, false)
  plant.put(leaf, 0xffffa6, 0.658, 0.036, 0.276, 0.373, 1, 0.391, -2.14, surface, false)
  if (flower)
    plant.put(lilyFlower(), 0xfffefa, 0.212, 0.088, -0.146, 0.681, 0.851, 0.681, 0.74, surface, false)
}

function reeds(lite = false) {
  return asset('bending papyrus' + lite, () => {
    const rng = randomSeed(16784)
    const sculpt = sculpture()
    for (let j = 0; j < 20; j++) {
      const a = 2.399963 * j
      const height = 0.617 + 0.972 * rng()
      const r = 0.034 + 0.29 * rng()
      const bend = 0.133 + 0.424 * rng()
      const w = 0.063 + 0.069 * rng()
      const hue = color([0x527c21, 0x45792e, 0x287135, 0x799022][j % 4])
      sculpt.coat(
        patch(lite ? 1 : 2, lite ? 3 : 7, (u, v) => {
          const width = w * (u - 0.5) * (1 - v ** 2.677)
          const radius = r + v * v * bend
          const y = -0.226 + v * height + 0.263 * sin(PI * v) + 0.039 * (1 - 2 * abs(u - 0.5))
          return [
            sin(a) * radius + width * cos(a),
            y,
            cos(a) * radius - width * sin(a),
            hue
              .clone()
              .lerp(color(0xffe353), v ** 3 * 0.472)
              .multiplyScalar(0.437 + 0.639 * v),
          ]
        }),
      )
    }
    for (let i = 0; i < 4; i++) {
      const a = i * 2.399963
      const x = 0.178 * cos(a),
        z = 0.178 * sin(a)
      const h = 1.179 + 0.427 * rng()
      const k = 0.438 * rng()
      sculpt.line(
        [
          [x, -0.117, z],
          [x * 1.14, h * 0.56, z],
          [x * (1 + k), h, z * (1 + k)],
        ],
        0.018,
        0x94a720,
        lite ? 1 : 3,
        lite ? 3 : 4,
      )
      sculpt.ball([x * (1 + k), h, z * (1 + k)], [0.044, 0.173, 0.044], 0x833e19, lite ? 5 : 7, lite ? 3 : 4)
      if (!lite) sculpt.ball([x * (1 + k), h + 0.173, z * (1 + k)], [0.012, 0.041, 0.012], 0xd49837, 5, 3)
    }
    const g = sculpt.combine()
    return lite ? g : distant(g, reeds(true))
  })
}
export function rushes(b, x, y, z, size, a = 0) {
  b.put(reeds(), 0xffffff, x, y, z, size, size, size, a, aquatic(true), false)
}
