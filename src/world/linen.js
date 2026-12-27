import * as T from 'three'
import { Craft, asset, finish, geometry, TAU, turned } from '../art/craft.js'
import { color, group, mesh, patch, sweep, vec } from '../art/shape.js'
import { brass, honey, glint, walnut } from '../art/props.js'
import { clearView } from '../art/cutaway.js'
import { baltic } from '../art/baltic.js'
import { gardenEdge } from '../art/garden.js'

const { cos, sin, PI } = Math
const teal = 0x1d7f80,
  brich = 0xe6a95f,
  blue = 0x42789d,
  rust = 0xb0492d,
  milk = 0xffedd6
function yAt(u, v) {
  const k = Math.abs(u - 0.5) * 2
  const edge = k ** 2.87
  const gather = 0.044 * sin(v * 52 + u * 4.881) + 0.038 * cos(v * 22 + u)
  const cycle = 0.013 * cos(u * 18 + v * 13.429) + 0.01 * sin(v * 33 + 5.33 * u)
  return -0.012 + (0.289 + gather) * edge + cycle * (0.36 + 0.36 * k) + 0.047 * (v - 0.5) ** 2
}
function stripe(kind, full = false) {
  return asset('flax-' + kind, () => {
    const mat = new T.MeshStandardMaterial({ roughness: 0.892, side: T.DoubleSide, vertexColors: true })
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
          #include <color_fragment>
          vec2 cloth=vMapUv;
          float d=.5-abs(cloth.x-.5);
          float seam=1.-smoothstep(.0,.012,abs(d-.037));
          float edge=1.-smoothstep(.043,.047,abs(.09-d));
          float threads=sin(cloth.y*502.)*cos(cloth.x*390.);
          float stripe=sin(cloth.y*221.)*cos(cloth.x*27.);
          float grain=smoothstep(.021,.071,d);
          diffuseColor.rgb*=1.+.037*threads+.021*stripe;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.866,.792,.653),seam*.919);
          ${
            full
              ? `
            float hem=.5-abs(cloth.y-.5);
            float rim=1.-smoothstep(.0,.021,min(abs(hem-.066),abs(d-.066)));
            float tint=.27+.18*step(.5,fract(24.*cloth.x))+.09*step(.5,fract(16.*cloth.y));
            vec3 linen=diffuseColor.rgb*vec3(.32,.44,.49);
            float band=step(.867,fract(6.*cloth.x))*.261+step(.871,fract(5.*cloth.y))*.324;
            diffuseColor.rgb=mix(diffuseColor.rgb,linen,min(.966,.26*tint+band+rim));
          `
              : `
            float border=1.-smoothstep(.002,.021,abs(cloth.y-.906));
            float hem=1.-smoothstep(.0,.005,abs(cloth.y-.942));
            diffuseColor.rgb*=1.-edge*.294;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.738,.514),border*.571+hem*.857);
          `
          }
       `.replace('vMapUv', 'loomUV'),
      )
      shader.vertexShader =
        'varying vec2 loomUV;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nloomUV=uv;')
      shader.fragmentShader = 'varying vec2 loomUV;\n' + shader.fragmentShader
    }
    mat.customProgramCacheKey = () => kind
    return mat
  })
}
const hammock = () =>
  asset('flax-shape', () =>
    patch(
      33,
      42,
      (u, v) => {
        const tint = color(0xffffff).multiplyScalar(0.942 + 0.057 * cos(u * 9 + v * 3.4))
        return [u - 0.5, yAt(u, v), v - 0.5, tint]
      },
      true,
    ),
  )
const towel = () =>
  asset('towel-shape', () =>
    patch(
      33,
      31,
      (u, v) => {
        const fold = sin(u * 18.78 + v * 0.567 + 0.92) * 0.056 + cos(u * 39 + v * 1.82) * 0.021
        const width = 0.883 + 0.147 * sin(v * 2) + 0.069 * v
        const light = 0.84 + 0.072 * sin(u * 18.78 + v * 2) + 0.097 * sin(PI * v)
        return [
          (u - 0.5) * width + 0.136 * sin(v * 1.463),
          -v + 0.077 * sin(u * PI) * v,
          0.163 * v ** 2 + 0.146 * sin(v * 4.676) * v + fold,
          color(0xffffff).multiplyScalar(light),
        ]
      },
      true,
    ),
  )
function sheets(node, w, d) {
  const list = []
  const surface = towel()
  const mat = stripe('towel-weave')
  const pegs = new Craft(node)
  for (let i = 0; i < 4; i++) {
    const u = (i + 0.5) * 0.25
    const width = w * 0.243
    const x = (u - 0.5) * w
    const height = 1.097 + 0.425 * sin(i * 1.87)
    const py = yAt(u, 1) - 0.087
    const a = group(node, x, py, d * 0.503)
    const b = new Craft(a)
    for (const s of [-1, 1]) {
      const p = x + s * width * 0.334
      const y = yAt(0.5 + p / w, 1)
      pegs.box(brich, p, y - 0.082, d * 0.513, 0.064, 0.271, 0.063, [0.023, 0, s * 0.081])
      pegs.box(0x592f28, p, y - 0.064, d * 0.522, 0.079, 0.041, 0.067, 0, 'bronze')
    }
    b.put(surface, [blue, 0xf9dae3, teal, 0xf0ce91][i], 0, 0, 0, width, height, 1, 0, mat)
    b.bake()
    list.push(a)
  }
  pegs.bake()
  return list
}
export function washingPoles(b, w, d) {
  const timber = asset('towelPost', () =>
    turned(
      [
        [0.258, -2.163],
        [0.222, -1.644],
        [0.171, -1.537],
        [0.166, -0.662],
        [0.142, -0.582],
        [0.125, -0.527],
        [0.094, 1.547],
        [0.161, 1.661],
        [0.164, 1.789],
        [0.117, 1.953],
        [0.027, 2.073],
      ],
      14,
    ),
  )
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.189)
    b.box(0x975835, x, -4.758, 0, 1.143, 6.42, d + 0.537, 0, baltic('brick'))
    b.box(0xffcd8d, x, -1.617, 0, 1.306, 0.196, d + 0.658, 0, 'stone')
    b.bar(0x478988, x, -1.502, 0, 1.327, 0.109, d + 0.711, 0, baltic('patina'))
    gardenEdge(b, x + 0.293 * s, -1.486, 0.017, 1, 7)
    for (const j of [-1, 1]) {
      const z = j * d * 0.389
      b.put(timber, honey, x, 0, z, 1, 1, 1, 0, 'oak')
      b.put('pole', brass, x, 1.764, z, 0.352, 0.068, 0.343, 0, 'bronze')
      b.ball(glint, x, 2.049, z, 0.147, 0.147, 0.146, 0, 'foil')
      b.put('hoop', 0xc2833a, x - s * 0.069, 1.448, z, 0.324, 0.324, 0.723, PI * 0.5, 'foil')
      b.put('pole', 0x316064, x, -0.323, z, 0.337, 0.256, 0.337, 0, 'bronze')
      b.post(walnut, [x, -1.142, z], [x, -0.423, j * d * 0.136], 0.131, 'oak')
    }
    b.bar(honey, x, 1.672, 0, 0.129, 0.124, d * 0.827)
    b.bar(walnut, x, -0.352, 0, 0.227, 0.232, d * 0.882)
  }
}
export function laundrySwing(node, m) {
  const { w, d } = m.f
  const span = w * 0.973,
    depth = d * 0.936
  const bed = group(node)
  const b = new Craft(bed)
  const cloth = hammock()
  b.put(cloth, 0xf9c889, 0, 0, 0, span, 1, depth, 0, stripe('sheet-weave', true))
  const tethers = []
  const shape = asset('linen-line', () =>
    sweep(
      Array.from({ length: 13 }, (_, i) => [i / 12 - 0.5, yAt(i / 12, 0.21) - 0.037, 0]),
      0.043,
      23,
      9,
    ),
  )
  for (const s of [-1, 1]) {
    b.post(honey, [s * w * 0.49, 0.257, -depth * 0.55], [s * w * 0.49, 0.257, depth * 0.55], 0.129, 'oak')
    for (let n = 0; n < 6; n++)
      b.put(
        'pole',
        glint,
        s * w * 0.49,
        0.259,
        (n / 5 - 0.5) * depth,
        0.145,
        0.061,
        0.145,
        [PI / 2, 0, 0],
        'bronze',
      )
    for (const j of [-1, 1]) {
      const pin = vec(s * (w / 2 + 0.189), 1.482, j * d * 0.389)
      const end = vec(s * w * 0.49, 0.267, j * d * 0.389)
      const cord = mesh(
        node,
        geometry('pole'),
        asset('ecru', () => new T.MeshStandardMaterial({ color: 0xd49756, roughness: 0.829 })),
      )
      clearView(cord)
      tethers.push({ pin, end, cord })
    }
  }
  for (const v of [-1, -0.32, 0.32, 1])
    b.put(shape, v > 0 ? milk : brich, 0, 0, v * depth * 0.5, span, 1, 1, 0, 'velvet')
  // The woven arrows point towards the next roof and stay flat underfoot.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      b.box(teal, s * 0.194, 0.004, -0.771 + j * 0.33, 0.561, 0.018, 0.137, -s * 0.573, 'velvet')
    }
  }
  b.bake()
  const towels = sheets(bed, span, depth)
  const axis = vec(0, 1, 0),
    diff = vec()
  return (t, p) => {
    const line = m.f.line
    const y = line?.height ?? 0,
      z = line?.travel ?? 0
    node.position.z = m.f.z
    bed.position.set(0, y, z)
    for (let i = 0; i < towels.length; i++) {
      const a = towels[i]
      a.rotation.x = -0.214 - 0.187 * sin(t * 3.24 + i * 0.691) + 0.473 * z
      a.rotation.z = 0.064 * sin(t * 3.57 - i * 1.629) - 0.018
    }
    for (const { pin, end, cord } of tethers) {
      diff.copy(end).add(bed.position).sub(pin)
      cord.position.copy(pin).addScaledVector(diff, 0.5)
      cord.scale.set(0.061, diff.length(), 0.061)
      cord.quaternion.setFromUnitVectors(axis, diff.normalize())
    }
  }
}
