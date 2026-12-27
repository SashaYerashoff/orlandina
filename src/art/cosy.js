import * as T from 'three'
import { asset, tex, TAU, softSpot, cord } from './craft.js'
import { group, mesh, patch, standard, color, smooth } from './shape.js'
import { sculpture } from './sculpture.js'
import { baltic } from './baltic.js'
const { cos, sin, PI, pow, abs, max, min } = Math

function cloth(tile, repeatX = 1, repeatY = 1) {
  return asset('hearth fabric ' + tile, () => {
    const m = standard(0xffffff, { map: tex('rigas'), side: T.DoubleSide, roughness: 0.963 })
    m.onBeforeCompile = (shader) => {
      shader.uniforms.strip = { value: new T.Vector4((tile % 2) * 0.5, tile < 2 ? 0.5 : 0, repeatX, repeatY) }
      shader.fragmentShader =
        'uniform vec4 strip;\n' +
        shader.fragmentShader
          .replace(
            '#include <map_fragment>',
            `
            vec2 tile=1.-abs(1.-mod(vMapUv*strip.zw,2.));
            vec2 point=strip.xy+.004+.492*tile;
            vec3 yarn=texture2D(map,point).rgb;
            float weave=dot(yarn,vec3(.57,.351,.079));
            diffuseColor.rgb*=yarn;
          `,
          )
          .replace(
            '#include <normal_fragment_maps>',
            `
             #include <normal_fragment_maps>
             vec2 ripple=vec2(dFdx(weave),dFdy(weave));
             float edge=1.-abs(dot(normal,normalize(vViewPosition)));
             normal=normalize(normal-vec3(ripple*.637,0.));
             diffuseColor.rgb+=edge*edge*.041;
          `,
          )
    }
    m.customProgramCacheKey = () => 'hearth fabric'
    return m
  })
}

export function stitched(parent) {
  const root = group(parent, -0.812, 1.694, -0.214)
  root.rotation.set(-0.171, 0.358, 0.204, 'YXZ')
  function panel(u, v, s = 1) {
    const x = u - 0.5,
      y = v - 0.5
    const sewn = pow(abs(x * 2), 3.1) + pow(abs(y * 2), 3.1)
    const puff = pow(max(0, (1 - 4 * x * x) * (1 - 4 * y * y)), 0.521)
    const ripple = sin(x * 21 + v * 33.1) + cos(u * 51.7 - y * 12.7)
    const z = puff * (0.247 + 0.034 * sewn * ripple) + 0.022 * pow(sewn * 0.5, 2)
    return [1.124 * x * (1 + 0.213 * y * y), 1.09 * y * (1 + 0.238 * x * x), z * s]
  }
  mesh(root, patch(37, 34, panel), cloth(2))
  mesh(
    root,
    patch(22, 24, (u, v) => panel(u, v, -0.857), true),
    standard(0xab2516),
  )
  const path = []
  for (const n of [0, 1, 2, 3]) {
    for (let i = 0; i < 14; i++) {
      const f = i / 14
      const u = n === 0 ? f : n === 1 ? 1 : n === 2 ? 1 - f : 0
      const v = n === 0 ? 0 : n === 1 ? f : n === 2 ? 1 : 1 - f
      path.push(panel(u, v))
    }
  }
  path.push(path[0])
  cord(root, 0xffcf88, path, 0.017, 84)
  return root
}

export function honeyThrow(parent, h) {
  function clothAt(u, v) {
    const edge = smooth((abs(u - 0.5) - 0.366) / 0.133)
    const turn = min(1, max(0, (v - 0.593) / 0.168))
    const fall = max(0, v - 0.761)
    const x = (u - 0.463) * 1.938 + 0.068 * sin(v * 13) * v + 0.027 * edge * sin(v * 23)
    const rib = sin(u * 32 + v * 1.25)
    const ripple =
      0.023 * pow(0.5 + 0.5 * sin(u * TAU * 8.367 + v * 0.47), 1.621) + 0.018 * sin(u * 39 - v * 3.23)
    const crease =
      0.014 * sin(u * 73 + v * 1.25) +
      0.032 * sin(u * 19 - v * 2.7) +
      ripple +
      edge * 0.037 * sin(v * 23.58 + u * 3)
    const lifted = 0.201 * smooth((u - 0.823 + sin(v * 3.48) * 0.044) / 0.174) * (1 - turn)
    const depth = 0.232 + crease
    const a = PI * 0.5 * turn
    const y = h - 0.172 + depth * cos(a) - fall * (2.532 - 0.21 * rib) + lifted
    const z = -0.669 + min(v, 0.593) * 3.017 + depth * sin(a) + fall * 0.134
    return [x, y, z]
  }
  mesh(parent, patch(106, 74, clothAt, true), cloth(0, 1.671, 2.681))
  for (const v of [0.968, 0.981, 0.999]) {
    const path = Array.from({ length: 68 }, (_, i) => clothAt(i / 67, v))
    cord(parent, v === 0.981 ? 0xffbe24 : 0xd77917, path, 0.0136, 98)
  }
  const fringe = sculpture()
  for (let i = 0; i < 33; i++) {
    const [x, y, z] = clothAt((i + 0.5) / 33, 1)
    const l = 0.146 + 0.058 * cos(4.614 * i)
    const twist = i * 0.971
    const a = 0.016 * cos(twist)
    const drop = [x + 0.027 * sin(i), y - l, z + 0.027 * cos(i * 0.662)]
    fringe.line(
      [[x, y + 0.01, z], [x + a, y - 0.04, z], [x - a, y - 0.071, z + 0.01], drop],
      0.021,
      i % 2 ? 0xd48418 : 0xf9ac1b,
      12,
    )
  }
  mesh(parent, fringe.combine(), standard(0xffffff, { vertexColors: true, roughness: 0.89 }))
  softSpot(parent, 2.52, 2.2, -0.017, h + 0.109, 0.076, 0.649)
}

export function seatBack(b, teal, dark) {
  const fabric = baltic('damask')
  const pad = asset('tall channel', () =>
    patch(
      33,
      38,
      (u, v) => {
        const a = TAU * u,
          t = v - 0.577
        const edge = pow(1 - pow(abs(2 * v - 1), 6.74), 0.264)
        const bulge = pow(abs(cos(a)), 0.719) * Math.sign(cos(a))
        const notch = Math.exp(-0.871 * pow(sin(a) * 5.31, 2) - 0.667 * pow(t * 37, 2))
        const pleats = 0.018 * sin(a * 22 + t * 11.83) * Math.exp(-abs(t) * 12)
        const z = edge * (bulge * 0.431 - 0.149 * notch + pleats)
        return [
          0.329 * sin(a) * edge,
          (v - 0.5) * 2.327,
          z,
          color(0xffffff).multiplyScalar((1 - 0.478 * notch) * (0.617 + 0.383 * sin(PI * v))),
        ]
      },
      false,
      true,
    ),
  )
  const woven = asset('tufted damask', () => {
    const a = fabric.clone()
    a.vertexColors = true
    a.onBeforeCompile = fabric.onBeforeCompile
    a.customProgramCacheKey = fabric.customProgramCacheKey
    return a
  })
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.547
    b.put(pad, i % 2 ? teal : 0x175361, x, 1.984, -0.916, 1, 1, 1, [-0.136, 0, (2 - i) * 0.024], woven)
    b.ball(dark, x, 2.198, -0.612, 0.113, 0.113, 0.089, 0, 'velvet')
    b.put('ring', 0x32717a, x, 2.198, -0.582, 0.108, 0.108, 0.121)
  }
}

// Fold a runner over a rolled seat. Pin its centre to the gameplay height,
// letting only the unweighted hem curl up and over the sides.
export function warmingQuilt(parent, h) {
  const edging = sculpture()
  const thread = standard(0xffffff, { vertexColors: true, roughness: 0.89 })
  function pad(u, v) {
    const t = (u - 0.5) * 2
    const a = abs(t)
    const fold = sin(v * 37 + u * 5) + 0.723 * sin(v * 64.2 + u * 8)
    const edge = smooth((abs(v - 0.5) - 0.373) / 0.139)
    const q = smooth((a - 0.508) / 0.244)
    const r = 0.178 + fold * 0.011 * q
    const angle = min(1, max(0, (a - 0.589) / 0.177)) * PI * 0.5
    const free = max(0, (a - 0.766) / 0.234)
    const x = Math.sign(t) * (min(a, 0.589) * 1.681 + r * sin(angle) + 0.047 * free)
    const y =
      h -
      0.178 +
      r * cos(angle) -
      free * (0.363 + 0.044 * sin(v * 7.31) + 0.032 * t) +
      0.011 * q * fold +
      edge * 0.009 * sin(u * 49.405)
    const z = (v - 0.5) * 1.796 + 0.059 * t - 0.017 + 0.016 * q * sin(u * 22.05)
    return [x, y, z]
  }
  mesh(parent, patch(92, 62, pad, true), cloth(2))
  for (const v of [0, 0.014, 0.986, 1]) {
    edging.line(
      Array.from({ length: 84 }, (_, i) => pad(i / 83, v)),
      0.012,
      v === 0 || v === 1 ? 0x882722 : 0xe9aa5b,
      96,
    )
  }
  for (const s of [-1, 1]) {
    const u = s * 0.5 + 0.5
    const start = Array.from({ length: 59 }, (_, i) => pad(u, i / 58))
    edging.line(start, 0.014, 0x972c24, 72)
    for (let i = 0; i < 34; i++) {
      const [x, y, z] = pad(u, (i + 0.5) / 34)
      const length = 0.126 + 0.014 * cos(1.562 * i)
      const dx = 0.018 * sin(i * 3.97)
      edging.line(
        [
          [x, y, z],
          [x + 0.013 * s, y - 0.029, z],
          [x + 0.022 * s + dx, y - 0.067, z + dx],
          [x + 0.031 * s + dx, y - length, z + dx * 0.5],
        ],
        0.0125,
        i % 6 < 4 ? 0xf9d082 : 0x9c2524,
        8,
      )
    }
  }
  for (const s of [-1, 1]) {
    const z = s * 0.932
    const y = 0.531
    edging.line(
      [
        [-1.051, y, z],
        [-0.649, y - 0.006, z],
        [0.613, y - 0.006, z],
        [1.042, y, z],
      ],
      0.022,
      0xd1934b,
    )
    for (let i = 0; i < 17; i++)
      edging.ball([(i - 8) * 0.127, 0.613, z], [0.022, 0.025, 0.023], 0xfaaf49, 8, 5)
  }
  mesh(parent, edging.combine(), thread)
}
