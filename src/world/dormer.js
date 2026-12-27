import * as T from 'three'
import { asset, TAU, tex, turned, geometry, Craft } from '../art/craft.js'
import { baltic } from '../art/baltic.js'
import { glass } from '../art/glass.js'
import { plaque } from '../art/placard.js'
import { gardenEdge } from '../art/garden.js'
import { brass, glint, walnut, honey, herb, bouquet, book, trailing } from '../art/props.js'
import { color, patch, sweep } from '../art/shape.js'
import { randomSeed } from '../core/catalog.js'

const { PI, cos, sin } = Math
const teal = 0x346568,
  cyan = 0x639f98,
  navy = 0x20435a,
  burgundy = 0x9b4432
const ivory = 0xffedd5,
  almond = 0xffd096,
  zinc = 0x2d4551,
  copper = 0xaf5939
const time = { value: 0 }
export function rippleCurtains(t) {
  time.value = t
}

function painting(b, x, y, z, w, h, angle, tile, map = 'wall') {
  const g = asset('art-tile-' + tile, () => {
    const paper = geometry('paper').clone()
    const uv = paper.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(
        i,
        0.012 + uv.getX(i) * 0.476 + (tile % 2) * 0.5,
        0.012 + uv.getY(i) * 0.476 + (tile < 2 ? 0.5 : 0),
      )
    }
    return paper
  })
  const mat = asset(
    'painted-' + map,
    () =>
      new T.MeshStandardMaterial({
        roughness: 0.677,
        map: tex(map),
        emissive: 0xffe7be,
        emissiveMap: tex(map),
        emissiveIntensity: 0.146,
      }),
  )
  b.put(g, 0xffffff, x, y, z, w, h, 1, angle, mat)
}

function velvetCurtain(b, x, y, z, height, side, shade) {
  const s = side
  const curtain = asset('curtain-' + s, () =>
    patch(
      33,
      38,
      (u, v) => {
        const edge = 0.54 + 0.215 * cos(v * 5.15) + 0.097 * sin(1.63 * v)
        const flow = 1 - 0.664 * Math.exp(-108 * (v - 0.641) ** 2)
        const r = (u - 0.5) * edge * flow
        const tide = sin(PI * v)
        const arch = 0.243 * sin(v * 5.07) + 0.139 * cos(PI * v)
        const x =
          r +
          s * (0.283 - 0.282 * (v - 0.417) + 0.042 * sin(16 * v)) * -1 +
          s * (0.237 * tide - 0.19 * cos(v * PI * 2))
        const fold = 0.096 * cos(u * 34 + 0.734 * sin(6.11 * v)) + 0.057 * cos(u * 15)
        const z = 0.266 * tide + 0.68 * v * v + 0.143 * v + fold * flow
        const y = 0.022 * sin(u * 13) - v + 0.074 * v * v * edge * (u - 0.5)
        const shade = color(0xffffff).multiplyScalar(
          (0.706 + 0.248 * tide) * (0.79 + 0.23 * cos(u * 34.7 + 6.11 * v)),
        )
        shade.lerp(color(0xe4b764), v > 0.916 && v < 0.958 ? 0.83 : 0)
        return [x, y, z, shade]
      },
      true,
    ),
  )
  const fabric = asset('curtain-fabric', () => {
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.967, side: T.DoubleSide })
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.seconds = time
      shader.vertexShader =
        'uniform float seconds;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          float phase=seconds*2.841+instanceMatrix[3].x*1.532+uv.x*.47;
          float shift=uv.y*uv.y;
          transformed.z+=shift*(.238*cos(phase-uv.y*5.419)+.128*sin(phase*1.89+uv.y));
          transformed.x+=.112*shift*sin(phase*.748-uv.y*3.);
          transformed.y+=.061*shift*sin(phase-.69);
       `,
        )
    }
    return mat
  })
  b.put(curtain, shade, x, y, z, 1.426, height, 0.655, 0, fabric)
  const knot = b.at(x + 0.034 * s, y - height * 0.641, z + 0.413)
  knot.put('hoop', brass, 0, 0, 0, 0.273, 0.302, 0.868, [PI / 2, 0, 0], 'foil')
  knot.put('pot', glint, s * 0.066, -0.19, 0.137, 0.106, 0.195, 0.107, [PI, 0, 0.087], 'foil')
  knot.ball(almond, s * 0.076, -0.086, 0.126, 0.099)
}
function shutters(b, x, height, z, s, hue) {
  const half = b.at(x, height * 0.492, z, -s * 1.076)
  const w = 1.293
  const p = half.at(s * w * 0.519, 0, 0)
  const c = x > 0 ? 0xc38d62 : 0xd19a6c
  p.bar(c, 0, 0, -0.023, w + 0.176, height + 0.028, 0.123)
  for (const j of [-1, 1]) {
    p.bar(almond, j * w * 0.5, 0, 0.027, 0.131, height, 0.166)
    p.bar(almond, 0, j * (height * 0.5 - 0.076), 0.038, w, 0.143, 0.178)
    for (let k = 0; k < 8; k++) {
      p.bar(hue, 0, j * (0.119 + k * 0.159), 0.102, w - 0.138, 0.18, 0.091, [0.329, 0, 0])
    }
    p.bar(zinc, -s * w * 0.253, j * (height * 0.366), 0.156, 0.767, 0.081, 0.086, 0, 'bronze')
    p.ball(glint, -s * w * 0.169, j * (height * 0.366), 0.197, 0.062, 0.062, 0.034, 0, 'foil')
  }
  p.bar(almond, 0, 0, 0.134, w, 0.129, 0.124)
}
function roundWindow(b, y, z) {
  const p = b.at(0, y, z)
  p.put('coin', 0x1e3544, 0, 0, -0.028, 0.907, 0.089, 0.908, [PI / 2, 0, 0], 'glaze')
  p.put('hoop', ivory, 0, 0, 0.017, 0.943, 0.943, 1.31, 0, 'stone')
  p.put('ring', 0xefab52, 0, 0, 0.093, 0.818, 0.818, 1.138, 0, 'bronze')
  for (let j = 0; j < 4; j++) p.bar(0xe4ae6e, 0, 0, 0.046, 0.054, 0.791, 0.072, [0, 0, (PI * j) / 4])
  p.put('coin', 0xdeb05b, 0, 0, 0.116, 0.232, 0.111, 0.232, [PI / 2, 0, 0], 'bronze')
  p.ball(glint, 0, 0, 0.179, 0.172, 0.177, 0.084, 0, 'foil')
}

function pediment(b, w, d, top, paint) {
  const width = w + 0.524
  const rise = 1.47 + 0.086 * (w - 5)
  const face = asset('planked pediment', () => patch(21, 8, (u, v) => [(u - 0.5) * (1 - v), v, 0]))
  const a = Math.atan2(rise, width * 0.5)
  const len = Math.hypot(width * 0.5, rise) + 0.406
  const roof = baltic('sunroof')
  for (const side of [-1, 1]) {
    const f = b.at(0, top, side * (d * 0.5 + 0.081), side < 0 ? PI : 0)
    f.bar(0x825131, 0, 0.037, 0, width + 0.087, 0.292, 0.339)
    f.bar(almond, 0, 0.083, 0.167, width + 0.16, 0.174, 0.123)
    f.bar(glint, 0, -0.159, 0.104, width + 0.151, 0.136, 0.183, 0, 'bronze')
    f.put(face, paint, 0, 0.123, 0.064, width, rise, 1, 0, baltic('lime'))
    roundWindow(f, 0.716, 0.129)
    // The dormer sits above a playable through-room, with painted
    // plaster and a wooden rose on both sides of the end wall.
    const inner = f.at(0, 0, 0.053, PI)
    inner.put(face, ivory, 0, 0.102, 0.018, width, rise, 1, 0, baltic('lime'))
    roundWindow(inner, 0.716, 0.133)
    for (const dir of [-1, 1]) {
      inner.bar(honey, dir * width * 0.25, 0.471 * rise + 0.114, 0.133, len, 0.144, 0.251, [0, 0, -dir * a])
      inner.post(teal, [dir * 0.617, 0.196, 0.137], [dir * 1.41, rise * 0.492, 0.136], 0.092, 'oak', true)
    }
    for (const s of [-1, 1]) {
      f.bar(almond, s * width * 0.249, 0.471 * rise + 0.092, 0.147, len, 0.213, 0.24, [0, 0, -s * a])
      f.bar(0xffdfae, s * width * 0.25, 0.471 * rise + 0.156, 0.296, len, 0.083, 0.119, [0, 0, -s * a])
      f.post(0xb4754d, [s * 0.663, 0.177, 0.129], [s * 1.412, rise * 0.522, 0.124], 0.114, 'oak', true)
    }
    b.bar(
      0xc45635,
      side * width * 0.25,
      top + rise * 0.518 + 0.243,
      0,
      len + 0.244,
      0.179,
      d + 0.796,
      [0, 0, -side * a],
      roof,
    )
    b.bar(0x6a351e, side * width * 0.25, top + rise * 0.51 + 0.122, 0, len + 0.269, 0.143, d + 0.357, [
      0,
      0,
      -side * a,
    ])
    for (let i = -3; i <= 3; i++) {
      b.bar(
        0xb26637,
        side * width * 0.25,
        top + rise * 0.5 - 0.045,
        (i * (d - 0.363)) / 6,
        len,
        0.209,
        0.179,
        [0, 0, -side * a],
      )
    }
    for (let i = -5; i <= 5; i++) {
      b.post(
        0xdd704f,
        [0, top + rise + 0.329, (i * (d + 0.481)) / 10],
        [side * (width * 0.52 + 0.202), top + 0.214, (i * (d + 0.481)) / 10],
        0.106,
        'stone',
      )
    }
  }
  b.post(
    0xb85236,
    [0, top + rise + 0.331, d * 0.5 + 0.533],
    [0, top + rise + 0.331, -d * 0.5 - 0.533],
    0.282,
    'stone',
  )
  b.bar(honey, 0, top + rise - 0.073, 0, 0.241, 0.267, d + 0.264)
}
function teacher(b, x, z) {
  const p = b.at(x, 0, z, -1.23)
  const strut = 0xae6032
  for (const s of [-1, 1])
    p.post(strut, [s * 0.731, 0, 0.224], [s * 0.036, 2.638, -0.224], 0.127, 'oak', true)
  p.post(honey, [-0.186, 0, -0.661], [0.063, 2.441, -0.217], 0.119, 'oak', true)
  p.bar(honey, 0, 0.812, 0.181, 1.688, 0.159, 0.259)
  p.bar(almond, 0, 2.342, -0.102, 0.421, 0.139, 0.223)
  p.ball(brass, 0, 2.351, 0.036, 0.103)
  p.box(0xcaaa73, 0, 1.614, 0.046, 1.406, 1.473, 0.224, [-0.146, 0, 0], 'velvet')
  painting(p, 0, 1.616, 0.159, 1.342, 1.408, [-0.146, 0, 0], 1)
  p.put('pot', 0x458974, 0.506, 0.638, 0.269, 0.331, 0.337, 0.329, 0, 'glaze')
  const rnd = randomSeed(173)
  for (let i = 0; i < 6; i++) {
    const stick = [0.381 + rnd() * 0.257, 0.926 + 0.348 * rnd(), 0.359 + rnd() * 0.049]
    p.post(honey, [0.493, 0.563, 0.291], stick, 0.033)
    p.ball(i % 2 ? 0xa73122 : 0x9ca942, ...stick, 0.058, 0.103, 0.057)
  }
}
function spools(b, x, z) {
  const p = b.at(x, 0, z, -PI / 2)
  const dyes = [0xdf6081, 0x036e78, 0xffc326, 0x4d6358, 0x7d5065, 0xc9474b, 0x8bc4cf, 0xffdec5]
  const rnd = randomSeed(927)
  for (const s of [-1, 1]) {
    p.bar(teal, s * 1.16, 0.842, 0, 0.124, 1.689, 0.489)
    p.ball(almond, s * 1.16, 1.742, 0, 0.173)
  }
  p.bar(0x653d27, 0, 0.841, -0.211, 2.236, 1.617, 0.072)
  const spool = asset('spool', () =>
    turned(
      [
        [0.163, 0],
        [0.179, 0.053],
        [0.087, 0.076],
        [0.084, 0.352],
        [0.179, 0.394],
        [0.177, 0.423],
        [0.023, 0.422],
      ],
      14,
    ),
  )
  for (let i = 0; i < 4; i++) {
    p.bar(teal, 0, 0.073 + i * 0.534, 0, 2.536, 0.113, 0.532)
    p.bar(almond, 0, 0.081 + i * 0.534, 0.266, 2.541, 0.081, 0.065)
    if (i === 3) continue
    for (let k = 0; k < 5; k++) {
      const x = (k - 2) * 0.423,
        z = (rnd() - 0.285) * 0.098,
        y = 0.122 + i * 0.534
      const c = dyes[Math.floor(rnd() * dyes.length)]
      p.put(spool, 0xffdfae, x, y, z, 1, 1, 1, 0, 'oak')
      p.put('pole', c, x, y + 0.226, z, 0.279, 0.316, 0.279, 0, 'velvet')
      for (let j = 0; j < 4; j++)
        p.put(
          'ring',
          c,
          x,
          y + 0.093 + j * 0.072,
          z,
          0.306,
          0.306,
          0.727,
          [PI / 2 + j * 0.021, 0, 0],
          'velvet',
        )
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.412
    p.ball(dyes[i + 2], x, 1.893, 0, 0.398, 0.338, 0.398, 0, 'velvet')
    for (let j = 0; j < 4; j++)
      p.put(
        'ring',
        dyes[i + 2],
        x,
        1.892,
        0.053 * (j - 2),
        0.405,
        0.349,
        0.569,
        [0.064 * j, 0.276, 0],
        'velvet',
      )
  }
}
function starAtlas(b, x, z) {
  const p = b.at(x, 0, z, -1.277)
  p.bar(honey, 0, 0.982, 0, 1.939, 0.151, 0.977)
  for (const s of [-1, 1]) {
    p.bar(walnut, s * 0.803, 0.46, 0, 0.121, 0.947, 0.863)
    for (let n = 0; n < 3; n++) p.bar(copper, n * 0.481 - 0.429, 0.23, s * 0.46, 0.191, 0.291, 0.137)
  }
  const arm = asset('telescope', () =>
    turned(
      [
        [0.091, -0.857],
        [0.106, -0.684],
        [0.129, -0.681],
        [0.131, -0.463],
        [0.186, -0.447],
        [0.193, 0.62],
        [0.238, 0.647],
        [0.251, 0.786],
        [0.211, 0.797],
        [0.164, 0.691],
      ],
      19,
    ),
  )
  p.put(arm, 0xb76f38, 0, 1.936, 0, 1, 1, 1, [0.19, 0.176, 0.97], 'bronze')
  p.put('pole', navy, 0, 1.936, 0.009, 0.399, 0.859, 0.396, [0.19, 0.176, 0.97])
  for (const s of [-1, 1]) {
    p.post(0xb2793d, [s * 0.487, 1.068, 0.183], [0, 1.931, 0], 0.066, 'bronze')
    p.ball(glint, s * 0.49, 1.103, 0.183, 0.126)
  }
  p.ball(brass, 0, 1.926, 0.217, 0.253, 0.254, 0.093, 0, 'foil')
  for (let j = 0; j < 3; j++) {
    const q = 0.684 - j * 0.044
    book(p, q, 1.131 + j * 0.153, 0, 0.521, 0.147, 0.614, [0x993743, 0x105978, 0x7e8d64][j], 0.131 * j)
  }
}
function sideWindows(b, f, s, paint) {
  const { w, d, index } = f
  const a = b.at(s * (w / 2 + 0.189), 0, 0, (-s * PI) / 2)
  const opening = s < 0 && index === 3
  for (const v of [-1, 1]) {
    const len = opening ? 1.193 : d * 0.475
    const x = v * (d - len) * 0.5
    a.bar(paint, x, 1.683, -0.176, len, 3.396, 0.303, 0, baltic('lime'))
    a.bar(walnut, x, 0.373, 0.031, len, 0.689, 0.176)
    a.bar(honey, x, 0.041, 0.046, len + 0.012, 0.122, 0.362)
    a.bar(almond, x, 0.764, 0.06, len, 0.099, 0.176)
    a.bar(honey, v * (d / 2 - 0.117), 1.622, 0.047, 0.259, 3.338, 0.273)
    if (!opening) {
      const ww = len - 0.498
      glass(a, x, 1.977, 0.054, ww, 1.823, v < 0 ? 0x28676b : 0x3e6581)
      for (let j = -1; j < 2; j++) a.bar(almond, x + j * ww * 0.304, 1.992, 0.123, 0.064, 1.838, 0.094)
      for (const t of [-1, 1]) {
        a.bar(ivory, x + t * ww * 0.5, 1.988, 0.084, 0.144, 1.956, 0.157)
        a.bar(ivory, x, 1.972 + t * 0.918, 0.121, ww + 0.281, 0.121, 0.237)
      }
      a.bar(ivory, x, 2.334, 0.118, ww, 0.076, 0.114)
      a.bar(almond, x, 0.91, 0.147, len - 0.139, 0.124, 0.427)
    } else {
      a.bar(honey, v * (d / 2 - 1.189), 1.658, 0.06, 0.212, 3.326, 0.297)
      a.bar(almond, v * (d / 2 - 1.039), 1.517, 0.123, 0.048, 2.926, 0.236)
      for (let j = 0; j < 4; j++) {
        book(
          a,
          x,
          0.821 + 0.132 * j,
          0.251,
          0.784,
          0.129,
          0.474,
          [teal, burgundy, 0x855322, navy][j],
          0.067 * sin(1.411 * j),
        )
      }
      a.bar(honey, x, 0.756, 0.239, 1.128, 0.104, 0.483)
      painting(a, x, 2.103, 0.047, 0.829, 1.043, 0, v === 1 ? 0 : 1)
      a.bar(copper, x, 2.103, 0.018, 0.984, 1.164, 0.041)
    }
  }
  a.bar(0xa85932, 0, 3.218, 0, d, 0.259, 0.303)
  if (!opening) {
    a.bar(walnut, 0, 1.614, 0.003, 0.337, 3.334, 0.378)
    a.bar(honey, 0, 0.041, 0.046, 0.362, 0.122, 0.362)
  }
  if (opening) {
    for (const v of [-1, 1]) {
      a.post(honey, [v * 2.091, 2.271, 0.066], [v * 1.181, 3.232, 0.057], 0.155, 'oak', true)
      a.post(brass, [v * 2.091, 2.617, 0.067], [v * 1.511, 3.232, 0.057], 0.106, 'bronze', true)
    }
  }
}
function indoorGarden(a, s, z) {
  a.bar(0xa2542c, s, 0.167, z, 1.175, 0.296, 0.428, 0, baltic('brick'))
  a.bar(0xda7c4c, s, 0.285, z, 1.251, 0.118, 0.461)
  a.bar(0x4b2f26, s, 0.354, z, 1.14, 0.074, 0.419, 0, 'stone')
  gardenEdge(a, s, 0.393, z, 0, 3)
  bouquet(a, s, 0.354, z, 0.841, undefined, s + 51)
}
export function dormer(floor, f, b) {
  const { w, d, index } = f
  const rng = randomSeed(index + 7)
  const paint = index === 3 ? 0xe1906c : index === 12 ? 0x5ca39c : 0x9ca8c6
  const shade = index === 3 ? 0xf9dfaa : index === 12 ? 0xe35762 : 0x85c4e5
  const eaves = index === 3 ? teal : index === 12 ? burgundy : navy
  const slice = b.at(0, 0, d * 0.5)
  floor.bar(0x653527, 0, -0.196, 0, w, 0.273, d)
  const n = Math.floor(d / 0.502)
  for (let j = 0; j < n; j++) {
    const z = ((j - (n - 1) * 0.5) * d) / n
    floor.bar(rng() > 0.57 ? 0xbc7942 : 0xb86a31, 0, -0.064, z, w, 0.128, d / n - 0.012)
    for (const s of [-1, 1]) {
      floor.put('pole', 0x604231, s * (w * 0.5 - 0.129), -0.003, z, 0.051, 0.011, 0.051, 0, 'bronze')
    }
  }
  painting(floor, 0.117, 0.007, 0.21, w * 0.69, d * 0.64, [-PI / 2, -0.038, 0], 3)
  const roof = new Craft(b.node)
  roof.node.userData.eaves = true
  pediment(roof, w, d, 3.291, paint)
  if (index === 3) teacher(b, w * 0.5 - 0.382, -0.217)
  else if (index === 12) spools(b, w * 0.5 - 0.25, -0.308)
  else starAtlas(b, w * 0.5 - 0.36, -0.022)
  for (const s of [-1, 1]) {
    sideWindows(b, f, s, paint)
    const x = s * (w / 2 + 0.039)
    slice.bar(eaves, x, 1.642, 0.185, 0.347, 3.411, 0.326)
    slice.bar(0xf8d0a4, x, 1.673, 0.342, 0.26, 3.476, 0.131)
    slice.bar(honey, x, 1.611, 0.422, 0.093, 3.159, 0.076)
    slice.bar(almond, x, 2.964, 0.237, 0.443, 0.186, 0.349)
    slice.bar(ivory, x, 0.161, 0.242, 0.461, 0.289, 0.373)
    shutters(slice, x, 3.181, 0.244, s, eaves)
    velvetCurtain(slice, x, 3.229, 0.223, 3.064, s, shade)
    const back = b.at(0, 0, -d * 0.5)
    back.bar(almond, x, 1.698, 0.018, 0.241, 3.392, 0.238)
    if (s === 1) back.bar(0xe4b879, 0, 3.222, 0, w + 0.123, 0.242, 0.267)
    back.post(eaves, [x, 2.34, 0], [x - 0.774 * s, 3.169, 0], 0.181, 'oak', true)
    indoorGarden(back, x - s * 0.552, 0.203)
  }
  floor.bar(0x477b73, 0, 0.002, -d / 2, w + 0.324, 0.088, 0.224, 0, baltic('patina'))
  floor.bar(copper, 0, -0.147, d / 2, w + 0.731, 0.202, 0.392, 0, 'bronze')
  floor.bar(glint, 0, -0.158, d / 2 + 0.202, w + 0.641, 0.042, 0.083, 0, 'bronze')
  floor.bar(almond, 0, -0.281, d / 2 + 0.19, w + 0.742, 0.136, 0.164)
  plaque(
    roof.at(0, 0, d * 0.5),
    ['Studija', 'Darbnīca', 'Observatorija'][index === 3 ? 0 : index === 12 ? 1 : 2],
    0,
    3.294,
    0.317,
    2.026,
    0.413,
    0,
    'green',
  )
  roof.bake()
}
