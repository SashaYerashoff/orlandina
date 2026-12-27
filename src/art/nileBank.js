import * as T from 'three'
import { asset, TAU, turned } from './craft.js'
import { color, patch, vec, sweep } from './shape.js'
import { baltic } from './baltic.js'
import { relief, drum } from './faience.js'
import { gold, lapis, enamel, umber, light, sand } from './temple.js'
import { herb, trailing } from './props.js'
import { profile } from '../play/earthenware.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, PI } = Math
const clock = { value: 0 }
export function dateBreeze(t) {
  clock.value = t
}

// A palm frond has a strong curved midrib and two rows of flexible pinnae.
// Each blade folds along a central ridge, narrowing toward the tip.
function plume(down, high) {
  return asset('frond-' + down + '-' + high, () => {
    const rng = randomSeed(down ? 9231 : 843)
    const p = [],
      tint = [],
      index = []
    const n = high ? 18 : 12,
      k = high ? 4 : 3
    const spine = (t) =>
      vec(
        0.068 * sin(5.3 * t),
        (0.929 + (down ? 0.11 : 0)) * sin(PI * t * 0.906) + (down ? -1.103 : 0.201) * t,
        (down ? 1.79 : 1.689) * t,
      )
    const vertex = (o, c) => {
      p.push(...o.toArray())
      tint.push(...c.toArray())
    }
    const a = vec()
    for (let i = 0; i < 2 * n; i++) {
      const t = i / (2 * n - 1)
      const mid = spine(t)
      const r = 0.036 - 0.029 * t
      const id = p.length / 3
      for (const s of [-1, 1]) vertex(a.copy(mid).addScaledVector(vec(1, 0, 0), s * r), color(0xffdd85))
      if (i) index.push(id - 2, id, id - 1, id + 1, id - 1, id)
    }
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1]) {
        const t = 0.083 + (0.894 * (i + 0.22 * rng())) / n
        const width = (0.083 + 0.016 * rng()) * (18 / n)
        const len = (0.375 + 0.147 * rng()) * Math.pow(sin(PI * t), 0.531)
        const bend = 0.178 + 0.178 * rng()
        const tip = -0.149 + 0.144 * rng()
        const dy = 0.072 * (rng() - 0.5)
        const spread = 0.219 + 0.137 * rng() + 0.151 * t
        const start = spine(t)
        for (let j = 0; j <= k; j++) {
          const v = j / k
          for (let l = -1; l <= 1; l++) {
            const lateral = width * (1 - v ** 1.641) * l
            const x = start.x + s * (len * v - 0.236 * lateral)
            const y =
              start.y + 0.067 * sin(PI * v) + tip * v - bend * v * v + dy * v - 0.32 * Math.abs(lateral)
            const z = start.z + spread * v + lateral
            const ao = 0.613 + 0.321 * v + 0.153 * t - 0.14 * (l !== 0)
            const c = color(l === 0 ? 0xffffc5 : l < 0 ? 0xeaffb6 : 0xdae191).multiplyScalar(ao)
            const ix = p.length / 3
            vertex(vec(x, y, z), c)
            if (j < k && l < 1) {
              if (s === 1) index.push(ix, ix + 1, ix + 3, ix + 4, ix + 3, ix + 1)
              else index.push(ix, ix + 3, ix + 1, ix + 4, ix + 1, ix + 3)
            }
          }
        }
      }
    const g = new T.BufferGeometry()
    g.setIndex(index)
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
    g.computeVertexNormals()
    return g
  })
}

function leaflet() {
  return asset('date leaf', () => {
    const m = new T.MeshStandardMaterial({
      roughness: 0.713,
      side: T.DoubleSide,
      vertexColors: true,
      shadowSide: T.DoubleSide,
    })
    m.onBeforeCompile = (shader) => {
      shader.uniforms.seconds = clock
      shader.vertexShader =
        'uniform float seconds;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          vec3 sprig=instanceMatrix[3].xyz;
          float phase=seconds*1.83+sprig.x*1.547+sprig.z*.531+position.z;
          float wave=sin(phase)+.61*cos(phase*1.73+.83*position.x);
          transformed.y+=wave*.037*position.z;
          transformed.x+=.053*cos(1.33*phase)*position.z;
       `,
        )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
          #include <emissivemap_fragment>
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(.21,.156,.05);
       `,
      )
    }
    m.userData.reflectWater = true
    m.customProgramCacheKey = () => 'date-fronds'
    return m
  })
}

export function dates(builder, x, y, z, size = 1, seed = 500, high = true) {
  const rng = randomSeed(81124 + seed)
  const b = builder.at(x, y, z, seed, size)
  const trunk = asset('date-bark' + high, () =>
    patch(
      high ? 13 : 9,
      high ? 72 : 31,
      (u, v) => {
        const a = u * TAU
        const row = ((Math.round(v * 72) % 4) + 4) % 4
        const h = 0.025 * sin(8 * a + Math.floor(v * 18) * 1.171)
        const radius = 0.224 - 0.104 * v + 0.069 * v ** 8 + [0.006, 0.017, 0.041, 0.045][row]
        const axis = 0.219 * sin(4.86 * v) - 0.187 * v
        const shade = [0.47, 0.69, 0.88, 1][row] * (0.777 + 0.234 * sin(a * 5.96 + v * 173))
        return [
          axis + radius * cos(a),
          3.466 * v + h,
          radius * sin(a) + v * 0.187,
          color(0xffecc9).multiplyScalar(shade),
        ]
      },
      true,
      true,
    ),
  )
  b.put(trunk, 0xb56834, 0, -0.061, 0, 1, 1, 1, 0, baltic('fossil'), high)
  const crown = b.at(-0.406, 3.376, 0.177)
  for (let j = 0; j < (high ? 17 : 13); j++) {
    const a = j * 2.39996
    const down = j < 8
    const shade = down ? [0x84a131, 0x405e25, 0x267d65, 0x839d21] : [0xd7d535, 0x539d54, 0x95c539, 0x388849]
    const rot = [-0.129 + rng() * 0.227 - (j >= 13 ? 0.362 : 0), a, 0.459 * rng() - 0.236]
    crown.put(
      plume(down, high),
      shade[j % 4],
      0,
      0,
      0,
      0.964 + rng() * 0.349,
      0.849 + 0.352 * rng(),
      0.811 + 0.329 * rng(),
      rot,
      leaflet(),
      high,
    )
  }
  if (high)
    for (let i = 0; i < 5; i++)
      crown.ball(
        0x9b4726,
        0.241 * cos(i * 1.271),
        -0.229 + 0.064 * sin(i * 1.71),
        0.247 * sin(i * 1.271),
        0.267,
        0.354,
        0.237,
        [0, 0, 0.171 * sin(i)],
        baltic('ochre'),
      )
  if (high) {
    for (let i = 0; i < 4; i++) {
      const fruit = crown.at(0, 0, 0, 1.574 * i + 0.131)
      fruit.post(0xba7c15, [0, -0.118, 0.233], [0, -0.461, 0.382], 0.03)
      for (let j = 0; j < 21; j++) {
        const a = j * 2.39996,
          r = 0.091 + 0.023 * sin(j)
        fruit.put(
          'berry',
          j % 3 === 0 ? 0xbd4622 : 0xec9423,
          cos(a) * r,
          -0.347 - j * 0.014,
          0.423 + sin(a) * r,
          0.059,
          0.127,
          0.064,
          [0.11, a, 0.036],
        )
      }
    }
  }
}

export function blossoms(b, x, y, z, s = 1, seed = 109) {
  const n = b.at(x, y, z, 0, s)
  const rng = randomSeed(seed)
  herb(n, 0, 0, 0, 0.992, 17, seed)
  const bud = asset('bougainvillea', () =>
    patch(5, 6, (u, v) => {
      const w = sin(PI * v) ** 0.603 * (u - 0.5)
      return [
        w * 0.72,
        v,
        0.132 * sin(PI * v) - 0.326 * w * w + 0.219 * v,
        color(0xffd0db).lerp(color(0xffffff), v),
      ]
    }),
  )
  const m = asset(
    'orchid',
    () =>
      new T.MeshStandardMaterial({
        roughness: 0.636,
        vertexColors: true,
        side: T.DoubleSide,
        emissive: 0x9c0823,
        emissiveIntensity: 0.186,
      }),
  )
  for (let i = 0; i < 15; i++) {
    const a = 2.39996 * i
    const r = 0.151 + 0.204 * rng()
    const h = 0.287 + 0.351 * rng()
    n.post(0x476621, [0, 0, 0], [cos(a) * r, h, sin(a) * r], 0.022)
    const sprig = n.at(cos(a) * r, h, sin(a) * r, a)
    const dye = [0xff2579, 0xc4124e, 0xff427e, 0xff5797][i % 4]
    const size = 0.092 + 0.081 * rng()
    for (let j = 0; j < 3; j++) {
      sprig.put(bud, dye, 0, 0, 0, size, size, size, [0.193 + rng(), j * 2.094, 0.63], m, false)
    }
    sprig.put('berry', 0xffe296, 0, 0.043, 0, 0.041, 0.067, 0.041, 0, 'bulb', false)
  }
}
export function amphora(b, x, y, z, size = 1, a = 0, c = lapis) {
  const p = b.at(x, y, z, a, size)
  const shape = asset('ancient jug', () =>
    turned([[0.0001, 0], ...profile, [0.146, 1.311], [0.119, 1.162], [0.128, 0.991], [0.007, 0.951]], 27),
  )
  p.put(shape, c, 0, 0, 0, 1, 1, 1, 0, 'glaze')
  for (const [dy, w] of [
    [0.11, 0.533],
    [0.429, 0.772],
    [0.861, 0.824],
    [1.016, 0.457],
    [1.341, 0.594],
  ]) {
    p.put('hoop', gold, 0, dy, 0, w, w, 0.437, [PI / 2, 0, 0], 'foil')
  }
  drum(p, 0, 0.441, 0.707, 0.399, 0.455, 2)
  drum(p, 1, 0.707, 0.881, 0.457, 0.44, 2)
  const ear = asset('jug handle', () =>
    sweep(
      [
        [0.187, 1.241, 0],
        [0.39, 1.172, 0],
        [0.475, 1.073, 0],
        [0.419, 0.989, 0],
        [0.314, 0.942, 0],
      ],
      0.043,
      14,
      7,
    ),
  )
  for (const s of [-1, 1]) p.put(ear, gold, 0, 0, 0, 1, 1, 1, s < 0 ? PI : 0, 'foil')
}
export function platformBase(b, x, z, w, d, tall = 6.6) {
  const p = b.at(x, 0, z)
  const stone = baltic('ochre')
  p.bar(0xa5653e, 0, -0.509 * tall, 0, w * 0.876, tall, d * 0.934, 0, stone)
  p.bar(light, 0, -0.176, 0, w, 0.345, d, 0, stone)
  p.bar(0xe4aa67, 0, -0.497, 0, w * 0.97, 0.418, d * 0.963, 0, stone)
  p.bar(gold, 0, -0.371, 0, w * 0.978, 0.059, d * 0.969, 0, 'foil')
  p.bar(0xb7663d, 0, -0.762, 0, w * 0.958, 0.158, d * 0.955, 0, stone)
  for (let i = 0; i < 7; i++) {
    p.bar(i % 2 ? 0xce803a : 0xd08b4d, 0, -1.246 - 0.821 * i, 0, w * 0.89, 0.81, d * 0.941, 0, stone)
  }
  for (const s of [-1, 1]) {
    relief(p, 0, 0, -0.498, s * d * 0.485, w * 0.958, 0.308, s > 0 ? 0 : PI, Math.ceil(w / 2))
    relief(p, 0, s * w * 0.489, -0.498, 0, d * 0.95, 0.309, (s * PI) / 2, Math.ceil(d / 2))
  }
}
