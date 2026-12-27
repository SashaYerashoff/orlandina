import * as T from 'three'
import { asset, TAU } from './craft.js'
import { patch, sweep, color, standard } from './shape.js'
import { distant } from './detail.js'
import { sculpture } from './sculpture.js'

const { PI, abs, sin, cos, min, max } = Math
const black = 0x291e34,
  wine = 0x781b19,
  honey = 0xc16e32,
  gold = 0xf5bd4a
const lip = (u) => 0.223 * u ** 6 + 0.027 * u * u

// A hip on the lower half, a front-facing gable above. The eave
// corners of all four faces meet on the same pair of rising curves.
function seam(side, u, v) {
  const width = 1 - v
  const setback = 0.998 - 0.54 * min(v, 0.554)
  const x = side ? 0.5 * width : 0.5 * u * width
  const z = side ? 0.5 * setback * u : 0.5 * setback
  const y = 0.951 * v ** 1.638 + lip(u) * (1 - v) ** 3 + 0.029 * v
  return [x, y, z]
}
function flange(u) {
  const t = 0.554 + 0.446 * u
  const a = seam(true, 1, t)
  a[2] += 0.073 * u + 0.047
  a[1] += 0.019 + 0.011 * sin(u * PI)
  return a
}

function planes(tier = 0) {
  return asset('irimoya snowless ' + tier, () => {
    const sculpt = sculpture()
    const n = [6, 4, 2][tier]
    const layers = [14, 11, 7][tier]
    for (const dir of [-1, 1]) {
      for (const side of [true, false]) {
        const count = side ? 21 : 19
        const g = patch(
          n * count,
          side ? layers : layers - 3,
          (u, v) => {
            const t = side ? v : v * 0.554
            const [x, y, z] = seam(side, 2 * u - 1, t)
            const ridge = 0.5 + 0.5 * cos(u * TAU * count)
            const curve = y + 0.021 * ridge ** 1.996 * (side ? 1 : 1 - 0.73 * v)
            const c = color(0xefefff).multiplyScalar(
              (0.686 + 0.326 * ridge + 0.26 * t) * (0.68 + 0.372 * min(1, v * 8)),
            )
            return [dir * x, curve, dir * z, c]
          },
          side,
        )
        const { uv } = g.attributes
        for (let i = 0; i < uv.count; i++) {
          uv.setXY(i, uv.getX(i) * count, uv.getY(i) * (side ? 13 : 7))
        }
        sculpt.coat(g)
      }
    }
    const g = sculpt.combine()
    if (tier < 2) distant(g, planes(2), planes(2))
    return g
  })
}

function roofTile() {
  return asset('crested roof-glaze', () => {
    const m = standard(0xffffff, {
      vertexColors: true,
      metalness: 0.116,
      roughness: 0.394,
      side: T.DoubleSide,
    })
    m.onBeforeCompile = (shader) => {
      const vars = 'varying vec2 pan;\n'
      shader.vertexShader =
        vars +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          #include <project_vertex>
          pan=uv;
       `,
        )
      shader.fragmentShader =
        vars +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
             #include <color_fragment>
             float seam=.5-abs(fract(pan.y)-.5);
             float width=clamp(fwidth(pan.y),.014,.33);
             float edge=1.-smoothstep(.0,.04+width,seam);
             vec2 q=floor(pan);
             float pick=fract(37.193*sin(q.x*34.77+q.y*2.39));
             float line=.5+.5*cos(pan.x*6.283185);
             float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
             diffuseColor.rgb*=.91+.183*pick+.042*grain-.43*edge+.151*line;
             diffuseColor.rgb+=vec3(.039,.042,.062)*pow(line,11.)*smoothstep(.031,.119,seam);
          `,
          )
          .replace(
            '#include <opaque_fragment>',
            `
             if(!gl_FrontFacing)outgoingLight*=vec3(.241,.173,.317);
             #include <opaque_fragment>
          `,
          )
    }
    return m
  })
}

function timber(tier = 0) {
  return asset('irimoya timber ' + tier, () => {
    const d = sculpture()
    const n = tier ? 13 : 23
    const stripe = [
      [-0.143, 0x491c1a],
      [-0.117, 0xac3a1c],
      [-0.103, 0x783323],
      [-0.092, gold],
      [-0.077, 0xe68c2b],
      [-0.069, black],
      [-0.012, 0x251936],
      [0.004, 0x584c66],
    ]
    for (const sign of [-1, 1]) {
      for (const side of [true, false]) {
        d.coat(
          patch(
            n,
            stripe.length - 1,
            (u, v) => {
              const [x, y, z] = seam(side, 2 * u - 1, 0)
              const j = Math.round(v * (stripe.length - 1))
              const [off, c] = stripe[j]
              const flare = 0.974 + (0.031 * j) / stripe.length
              return [x * sign * flare, y + off, z * sign * flare, color(c)]
            },
            side,
          ),
        )
        d.coat(
          patch(
            n,
            4,
            (u, v) => {
              const [x, y, z] = seam(side, 2 * u - 1, 0)
              return [
                x * sign * (0.975 - 0.681 * v),
                y * (1 - v) - 0.142 + 0.121 * v,
                z * sign * (0.975 - 0.681 * v),
              ]
            },
            side,
          ),
          0x6a2b23,
        )
      }
      // Ridged triangular panels close the opening between the hips.
      d.coat(
        patch(
          18,
          9,
          (u, v) => {
            const s = u * 2 - 1,
              t = 0.554 + 0.446 * v
            const [x, y, z] = seam(false, s, t)
            const tint = color(v < 0.093 ? 0x361a23 : 0x9c381d).multiplyScalar(0.647 + 0.203 * cos(u * 8.13))
            return [sign * x, y - 0.007, sign * (z + 0.012), tint]
          },
          sign < 0,
        ),
      )
      d.coat(
        patch(
          17,
          4,
          (u, v) => {
            const [x, y, z] = seam(false, u * 2 - 1, 0.554)
            return [sign * x, y + v * 0.035, sign * (z + 0.019), color(v < 0.63 ? gold : 0x4c2634)]
          },
          false,
        ),
      )
      for (const s of [-1, 1]) {
        d.coat(
          patch(
            n,
            4,
            (u, v) => {
              const [x, y, z] = flange(u)
              const tint = color(v < 0.9 ? 0x354262 : 0x647691)
              const r = 0.022 + 0.042 * u
              return [s * x, y + 0.018, sign * (z + v * r - r), tint]
            },
            false,
          ),
        )
        const band = [
          [-0.081, black],
          [-0.071, gold],
          [-0.052, honey],
          [-0.043, wine],
          [0.006, black],
          [0.013, 0x494b5b],
        ]
        d.coat(
          patch(
            n,
            band.length - 1,
            (u, v) => {
              const [x, y, z] = flange(u)
              const [h, c] = band[Math.round(v * (band.length - 1))]
              return [s * x, y + h, sign * z, color(c)]
            },
            true,
          ),
        )
      }
    }
    const g = d.combine()
    if (!tier) distant(g, timber(1))
    return g
  })
}

function crests(tier = 0) {
  return asset('blue ridge ' + tier, () => {
    const d = sculpture()
    const sides = tier ? 4 : 7
    const n = tier ? 8 : 13
    for (const dir of [-1, 1]) {
      for (const s of [-1, 1]) {
        const path = Array.from({ length: 16 }, (_, i) => {
          const [x, y, z] = seam(true, 1, (i / 15) * 0.576)
          return [s * x, y + 0.032, dir * z]
        })
        d.coat(
          sweep(path, (t) => 0.014 + 0.009 * (1 - t) ** 3, n, sides),
          0x24213d,
        )
        d.coat(
          sweep(
            path.map(([x, y, z]) => [x, y + 0.053, z]),
            (t) => 0.006 + 0.002 * (1 - t),
            n,
            sides,
          ),
          0xc47a36,
        )
        const [x, y, z] = path[0]
        d.ball([x, y + 0.035, z], [0.021, 0.067, 0.024], 0xd18a33, 8, 5)
        d.line(
          [
            [x, y + 0.053, z],
            [x * 1.017, y + 0.096, z * 1.009],
            [x * 1.023, y + 0.117, z * 1.024],
          ],
          (t) => 0.014 - 0.012 * t,
          gold,
          5,
          4,
        )
      }
      const [x, y, z] = flange(1)
      d.ball([0, y + 0.031, dir * z], [0.027, 0.073, 0.018], 0xe8a04a, 9, 6)
      d.line(
        [
          [0, 0.988, dir * z],
          [0, 1.103, 0.43 * dir],
          [0, 1.168, 0.462 * dir],
          [0, 1.241, 0.448 * dir],
        ],
        (t) => 0.016 - 0.011 * t,
        gold,
        8,
        sides,
      )
      for (let i = 0; i < 5; i++) {
        const a = (TAU * i) / 5
        d.ball([0.027 * cos(a), 0.629 + 0.117 * sin(a), 0.368 * dir], [0.018, 0.059, 0.011], 0xd6983b, 7, 5)
      }
      d.ball([0, 0.631, 0.376 * dir], [0.019, 0.063, 0.012], 0xd85728, 7, 5)
    }
    const g = d.combine()
    if (!tier) distant(g, crests(1), crests(1), true)
    return g
  })
}

const relief = () =>
  asset('irimoya accents', () =>
    standard(0xffffff, { vertexColors: true, roughness: 0.457, metalness: 0.163, side: T.DoubleSide }),
  )

export function roof(b, x, y, z, w, h, d, high = true) {
  const a = b.at(x, y, z, 0, [w, h, d])
  a.put(planes(high ? 0 : 1), 0x4c5977, 0, 0, 0, 1, 1, 1, 0, roofTile())
  a.put(timber(high ? 0 : 1), 0xffffff, 0, 0, 0, 1, 1, 1, 0, relief(), high)
  a.put(crests(high ? 0 : 1), 0xffffff, 0, 0, 0, 1, 1, 1, 0, relief(), high)
  a.bar(black, 0, 1, 0, 0.047, 0.096, 0.859)
  a.bar(gold, 0, 1.048, 0, 0.037, 0.026, 0.851, 0, 'foil')
  for (const s of [-1, 1]) {
    for (let i = -9; i <= 9; i++) {
      const u = i / 9.5,
        t = lip(u)
      const h = 0.077
      a.put('slab', gold, u * 0.491, t - 0.167, s * 0.466, 0.014, h, 0.051, 0, 'foil', false)
      if (high) a.put('slab', gold, s * 0.466, t - 0.167, u * 0.491, 0.051, h, 0.014, 0, 'foil', false)
    }
  }
}
