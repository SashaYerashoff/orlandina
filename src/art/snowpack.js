import * as T from 'three'
import { asset, TAU } from './craft.js'
import { powder } from './frost.js'
import { registerGround } from './gravel.js'
import { color, patch } from './shape.js'
import { outcrop, berries } from './fell.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, abs, min, max, pow } = Math

function drift(f) {
  const coat = powder(true)
  const mat = coat.clone()
  const ground = registerGround(f)
  mat.userData.shared = false
  mat.addEventListener('dispose', () => ground.texture.dispose())
  mat.customProgramCacheKey = () => 'pressed snow'
  mat.onBeforeCompile = (shader) => {
    coat.onBeforeCompile(shader)
    shader.uniforms.pads = { value: ground.texture }
    shader.uniforms.island = { value: new T.Vector2(f.w, f.d) }
    shader.fragmentShader =
      'uniform sampler2D pads;uniform vec2 island;\n' +
      shader.fragmentShader
        .replace(
          'vec3 P=field;',
          `
          vec2 uv0=vMapUv;
          vec2 uvX=vec2(.014/island.x,0.),uvY=vec2(0.,.014/island.y);
          float press=texture2D(pads,uv0).r-.50196;
          vec2 delta=vec2(
             texture2D(pads,uv0+uvX).r-texture2D(pads,uv0-uvX).r,
             texture2D(pads,uv0+uvY).r-texture2D(pads,uv0-uvY).r);
          float lift=dot(delta,vec2(.76,.42));
          float bottom=smoothstep(.04,.31,-press);
          vec3 weightOnSnow=mix(vec3(1.),vec3(.317,.433,.731),bottom);
          weightOnSnow*=clamp(1.+press*.576+1.123*lift,.25,1.98);
          diffuseColor.rgb*=weightOnSnow;
          vec3 P=field;`,
        )
        .replace('dp*.431', 'dp*.431+vec2(dFdx(press),dFdy(press))*.831')
  }
  return mat
}

const profile = [
  [0, 0.0013],
  [0.423, 0.0013],
  [0.757, 0.0013],
  [0.893, 0.0013],
  [0.961, 0.0013],
  [0.989, 0.0009],
  [1.015, -0.019],
  [1.046, -0.06],
  [1.077, -0.141],
  [1.105, -0.238],
  [1.096, -0.369],
  [1.051, -0.551],
  [0.986, -0.761],
  [0.773, -1.34],
]

export function driftShape(f) {
  const w = f.w * 0.5,
    d = f.d * 0.5,
    seed = f.index * 0.9961
  const g = patch(
    132,
    profile.length - 1,
    (u, v) => {
      const a = TAU * u
      const lobe = sin(7 * a + seed) * 0.117 + 0.081 * cos(11 * a - seed) + 0.08 * cos(4 * a + seed * 0.741)
      const snow = cos(17 * a + 2.434) * 0.041 + 0.069 * sin(6 * a + seed)
      const [r, h] = profile[Math.round(v * (profile.length - 1))]
      const shape = 1 / (abs(cos(a)) ** 16 + abs(sin(a)) ** 16) ** (1 / 16)
      const reach = shape * r
      const loose = max(0, (v - 0.406) / 0.594)
      const x = cos(a) * (w * reach + loose * lobe)
      const z = sin(a) * (d * reach + 0.67 * loose * lobe)
      const y = h + (lobe + snow) * loose + 0.021 * cos(a * 22) * loose
      const shade = color(0xfaf9ff).lerp(color(0x7394d7), min(1, loose * 1.17))
      if (r > 0.93) shade.multiplyScalar(0.909 + 0.232 * lobe)
      return [x, y, z, shade]
    },
    false,
    true,
  )
  const { uv, position } = g.attributes
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, 0.5 + position.getX(i) / f.w, 0.5 - position.getZ(i) / f.d)
  }
  return g
}
export function snowSurface(b, f) {
  const g = asset('fresh drift/' + f.index, () => driftShape(f))
  b.put(g, 0xffffff, 0, 0, 0, 1, 1, 1, 0, drift(f))
}

export function vergeSnow(b, f) {
  const { w, d, index } = f
  const rng = randomSeed(index * 682 + 21)
  const sides = index >= 100 ? 3 : 4
  const base = f.index === 10 ? 1.223 : 3.481
  outcrop(b, 0, -base * 0.62 - 0.633, 0, w * 1.023, base, d * 1.062, 0, 0x775f65, true)
  for (let k = 0; k < 4; k++) {
    const s = k % 2 ? -1 : 1
    const a = k < 2 ? b : b.at(0, 0, 0, Math.PI * 0.5)
    const depth = k < 2 ? d : w
    const span = k < 2 ? w : d
    for (let i = 0; i < sides; i++) {
      const z = depth * ((i + 0.5) / sides - 0.5)
      const h = 0.294 + 0.774 * rng()
      const size = 0.96 + 0.531 * rng()
      const u = (span * 0.5 - 0.421) * s
      outcrop(a, u, -0.74, z, 1.251 * size, h, (depth / sides) * 1.658, 0.147 * rng(), 0x655663, false)
    }
  }
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.088)
    for (let i = 0; i < 6; i++) {
      const z = d * (rng() - 0.5) * 0.907
      const n = 0.143 + rng() * 0.467
      outcrop(b, x + s * n * 0.136, -0.274, z, 0.637 + n, 0.316 + n, 1.283, 0.509 * rng(), 0x726175, true)
      if (n > 0.49 && i % 2 === 0 && index < 100) berries(b, x, 0, z, 0.47 + 0.391 * rng(), s * i * 3.16)
    }
  }
}
