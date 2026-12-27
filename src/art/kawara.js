import * as T from 'three'
import { asset, TAU, turned } from './craft.js'
import { distant } from './detail.js'
import { sculpture } from './sculpture.js'
import { color, standard, patch, sweep } from './shape.js'
import { baltic } from './baltic.js'
import { fallen } from './momiji.js'
import { barrel, overlap, courses } from '../play/slate.js'
import { incline } from '../play/contour.js'
import { randomSeed } from '../core/catalog.js'

const { PI, sin, cos, abs, min, max, atan, sqrt } = Math
const black = 0x251d30,
  red = 0xbe321d,
  wine = 0x762324,
  gold = 0xf5bd4a
const palette = [0x4c5978, 0x535f7e, 0x5e6881, 0x485773, 0x575e7c, 0x4d5273, 0x444966]

function clay() {
  return asset('stoneware/glaze', () => {
    const m = standard(0xffffff, {
      vertexColors: true,
      metalness: 0.133,
      roughness: 0.371,
      side: T.DoubleSide,
    })
    m.onBeforeCompile = (shader) => {
      const varying = 'varying vec3 ceramic;varying vec3 each;\n'
      shader.vertexShader =
        varying +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          ceramic=position;
          each=instanceMatrix[3].xyz;
          #include <project_vertex>
       `,
        )
      shader.fragmentShader =
        varying +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
             #include <color_fragment>
             vec3 P=ceramic+each;
             float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
             float salt=.043*sin(P.x*173.+2.326*cos(P.z*18.47));
             float fleck=.436*sin(P.x*11.74+P.z*27.71)+.438*cos(P.z*18.357+P.x*5.783);
             float patina=smoothstep(.57,.96,fleck+.081*grain);
             diffuseColor.rgb*=1.+grain*.07+.059*fleck+salt;
             diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.044,.109,.081),.354*patina);
          `,
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `
             #include <roughnessmap_fragment>
             roughnessFactor=clamp(.431+.114*patina-.136*fleck+grain*.051,.306,.789);
          `,
          )
    }
    return m
  })
}

// Short alternating barrel and pan tiles. The transverse lip casts a
// fine line of shade across the head of the course immediately below.
function tile(full = true) {
  return asset('baked clay ' + full, () => {
    const profile = full
      ? barrel
      : [
          [-0.506, -0.043, 0.813],
          [-0.153, -0.031, 0.768],
          [0, 0.021, 1.154],
          [0.153, -0.031, 0.721],
          [0.506, -0.043, 0.849],
        ]
    const length = full
      ? overlap
      : [
          [-0.524, 0.004, 1.128],
          [0.391, -0.002, 1],
          [0.498, -0.004, 0.443],
        ]
    const g = patch(
      profile.length - 1,
      length.length - 1,
      (u, v) => {
        const [x, y, tint] = profile[Math.round(u * (profile.length - 1))]
        const [z, h, t] = length[Math.round(v * (length.length - 1))]
        return [x, y + h, z, color(0xf5f9ff).multiplyScalar(tint * t)]
      },
      true,
    )
    if (full) distant(g, tile(false))
    return g
  })
}

const brassFace = () =>
  asset('gilt floral end', () => {
    const d = sculpture()
    const collared = turned(
      [
        [0, -0.071],
        [0.496, -0.071],
        [0.48, 0.023],
        [0.441, 0.062],
        [0.371, 0.077],
        [0.356, 0.033],
        [0, 0.031],
      ],
      15,
    )
    d.coat(collared, 0x544157)
    d.coat(
      turned(
        [
          [0.327, 0.049],
          [0.342, 0.089],
          [0.387, 0.089],
          [0.421, 0.032],
        ],
        16,
      ),
      0xe49039,
    )
    for (let j = 0; j < 6; j++) {
      const a = (TAU * j) / 6
      d.ball([0.164 * cos(a), 0.068, 0.164 * sin(a)], [0.104, 0.041, 0.104], gold, 6, 4)
    }
    d.ball([0, 0.081, 0], [0.126, 0.067, 0.126], 0xffe189, 8, 4)
    const g = d.combine()
    const small = asset('low relief', () => {
      const s = sculpture()
      s.coat(
        turned(
          [
            [0, -0.071],
            [0.49, -0.071],
            [0.469, 0.033],
            [0, 0.041],
          ],
          8,
        ),
        0x6e5571,
      )
      s.coat(
        turned(
          [
            [0.327, 0.049],
            [0.387, 0.089],
            [0.421, 0.032],
          ],
          8,
        ),
        0xffb055,
      )
      s.ball([0, 0.081, 0], [0.212, 0.067, 0.212], 0xffcd6a, 5, 3)
      return s.combine()
    })
    return distant(g, small, small, true)
  })
const giltWork = () =>
  asset('end plates', () =>
    standard(0xffffff, { roughness: 0.354, metalness: 0.364, vertexColors: true, side: T.DoubleSide }),
  )

// A cat replacing the conventional demon carving at the end of the ridge.
function guardian() {
  return asset('roof cat', () => {
    const d = sculpture(),
      slate = 0x485574,
      pale = 0x7787a7
    d.ball([0, 0.204, 0], [0.269, 0.229, 0.137], slate)
    d.ball([0, 0.152, 0.093], [0.193, 0.116, 0.066], pale)
    for (const s of [-1, 1]) {
      const ear = patch(
        14,
        7,
        (u, v) => {
          const a = u * TAU
          const w = 0.125 * (1 - v ** 1.673)
          return [s * (0.169 + 0.091 * v) + sin(a) * w, 0.278 + v * 0.238, cos(a) * w * 0.67]
        },
        false,
        true,
      )
      d.coat(ear, slate)
      d.line(
        [
          [s * 0.062, 0.391, 0.085],
          [s * 0.158, 0.427, 0.067],
          [s * 0.241, 0.514, 0.006],
          [s * 0.247, 0.319, 0.074],
          [s * 0.217, 0.288, 0.089],
        ],
        0.018,
        gold,
        12,
        5,
      )
      d.line(
        [
          [s * 0.167, 0.275, 0.111],
          [s * 0.051, 0.226, 0.139],
          [s * 0.027, 0.316, 0.113],
          [s * 0.102, 0.358, 0.094],
          [s * 0.189, 0.347, 0.089],
        ],
        0.021,
        0xb5b7cd,
        12,
        5,
      )
      d.ball([s * 0.092, 0.207, 0.142], [0.054, 0.043, 0.023], 0xf3b22d, 9, 6)
      d.ball([s * 0.092, 0.208, 0.163], [0.013, 0.041, 0.012], black, 7, 5)
      d.ball([s * 0.048, 0.131, 0.148], [0.063, 0.043, 0.023], 0xb1b5b5, 8, 6)
      for (let i = 0; i < 2; i++)
        d.line(
          [
            [s * 0.087, 0.129 - i * 0.012, 0.155],
            [s * 0.186, 0.159 - 0.046 * i, 0.141],
            [s * 0.254, 0.223 - 0.121 * i, 0.112],
          ],
          (v) => 0.009 * (1 - v * 0.74),
          gold,
          8,
          4,
        )
    }
    d.ball([0, 0.162, 0.169], [0.041, 0.023, 0.016], gold, 7, 5)
    d.ball([0, 0.303, 0.121], [0.022, 0.031, 0.013], gold, 7, 5)
    return d.combine()
  })
}

const panel = () =>
  asset('rolled metal gable', () =>
    turned(
      [
        [0.041, -0.183],
        [0.146, -0.181],
        [0.16, -0.134],
        [0.161, 0.136],
        [0.146, 0.167],
        [0.139, 0.189],
        [0.106, 0.201],
        [0.113, 0.154],
        [0.021, 0.151],
      ],
      13,
    ),
  )
export function tiledRun(builder, f, detail = true) {
  const rng = randomSeed(f.index * 149)
  const pitch = incline(f)
  const b = builder.tilt(-atan(pitch), 0, sqrt(1 + pitch * pitch))
  const { w, d } = f
  const tiles = tile(),
    finish = clay(),
    metal = giltWork()
  const lacquer = baltic('lacquer')
  const { across: n, deep: depth, width, interval } = courses(f)
  // The skirts curl upward outside the traversable span. Keep the final
  // column broad and very dark so the player can read the far lip.
  for (let i = -3; i < n + 3; i++) {
    const edge = i < 0 ? -i : i < n ? 0 : i - n + 1
    const s = i < 0 ? -1 : 1
    const x = (i - (n - 1) * 0.5) * width
    const h = edge === 0 ? 0 : 0.094 * (edge * edge - edge + 0.5)
    const angle = s * atan((0.188 * max(0, edge - 0.5)) / width)
    const length = width / cos(angle)
    for (let j = 0; j < depth; j++) {
      const z = (j - (depth - 1) * 0.5) * interval
      const c = palette[Math.floor(rng() * palette.length)]
      b.put(tiles, c, x, h, z, length, 1, interval, [0, 0, angle], finish)
    }
    b.bar(0x28253a, x, h - 0.233, 0, length + 0.087, 0.243, d + 0.021, [0, 0, angle], 'paint')
    for (const dir of [-1, 1]) {
      const z = (d / 2 + 0.011) * dir
      b.bar(black, x, h - 0.168, z, length + 0.03, 0.143, 0.097, [0, 0, angle], 'paint')
      b.bar(wine, x, h - 0.284, z - 0.072 * dir, length + 0.02, 0.134, 0.161, [0, 0, angle], lacquer)
      b.bar(gold, x, h - 0.243, z + 0.011 * dir, length + 0.03, 0.026, 0.057, [0, 0, angle], 'foil')
      b.put(
        brassFace(),
        0xffffff,
        x,
        h - 0.112,
        z + 0.057 * dir,
        0.252,
        0.31,
        0.252,
        [(dir * PI) / 2, 0, 0],
        metal,
        detail,
      )
      b.bar(0xc15a28, x, h - 0.346, z - 0.109 * dir, 0.131, 0.126, 0.393, [0, 0, angle], lacquer)
      b.box(0xf6c482, x, h - 0.346, z + 0.102 * dir, 0.087, 0.082, 0.043, [0, 0, angle], 'foil')
    }
  }
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + width * 3 - 0.039)
    const h = 0.756
    const n = Math.ceil(d / 0.491)
    const d1 = d / n
    b.bar(black, x, h - 0.206, 0, 0.313, 0.479, d + 0.019, 0, 'glaze')
    b.bar(gold, x - 0.141 * s, h - 0.152, 0, 0.064, 0.076, d + 0.084, 0, 'foil')
    for (let j = 0; j < n; j++) {
      const z = (j - (n - 1) * 0.5) * d1
      b.put(panel(), 0x323d5c, x, h + 0.037, z, 1, d1 * 2.744, 1, [PI / 2, 0, 0], 'glaze', detail)
    }
    for (const d0 of [-1, 1]) {
      const edge = b.at(x, h, (d0 * d) / 2, d0 === 1 ? 0 : PI)
      edge.put(guardian(), 0xffffff, 0, 0, 0.132, 1.396, 1.401, 1.397, 0, metal)
      edge.put(brassFace(), 0xffffff, 0, -0.071, 0.243, 0.461, 0.721, 0.461, [PI / 2, 0, 0], metal)
      edge.bar(black, 0, -0.231, 0, 0.467, 0.112, 0.581)
      edge.bar(gold, 0, -0.26, 0, 0.512, 0.041, 0.604, 0, 'foil')
      edge.post(black, [0, -0.283, 0.154], [0, -0.617, 0.154], 0.033)
      edge.put('ball', 0xffb835, 0, -0.617, 0.153, 0.213, 0.169, 0.207, 0, 'foil')
      edge.put('pot', red, 0, -0.822, 0.151, 0.117, 0.317, 0.123, 0, 'velvet')
    }
  }
  b.box(0x3c2032, 0, -0.364, 0, w + 0.521, 0.263, d - 0.219, 0, baltic('screen'))
  for (const s of [-1, 1]) {
    for (const x of [-w * 0.417, w * 0.417]) {
      b.bar(wine, x, -0.464, s * (d / 2 - 0.304), 0.491, 0.317, 0.716, 0, lacquer)
      b.bar(0xf58931, x, -0.498, s * (d / 2 - 0.161), 0.337, 0.123, 0.571, 0, 'foil')
    }
  }
  for (let j = 0; j < 27; j++) {
    const dir = j % 2 ? 1 : -1
    const x = dir * (rng() * 0.829 + 0.167) * 0.506 * w
    const size = 0.089 + rng() * 0.233
    fallen(b, x, 0.012, (rng() - 0.5) * (d - 0.346), size, TAU * rng(), j)
  }
}
