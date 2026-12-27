import * as T from 'three'
import { asset, Craft, TAU, turned } from '../art/craft.js'
import { patch, standard, color, sweep, table, vec } from '../art/shape.js'
import { sculpture } from '../art/sculpture.js'
import { distant } from '../art/detail.js'
import { gear } from '../art/cog.js'

const { PI, sin, cos, sqrt, asin, max, min, abs, atan2 } = Math
export const ivory = 0xffeed9,
  black = 0x291e34,
  ink = 0x3e2734,
  red = 0xc61d2a,
  vermilion = 0xe83e1f,
  plum = 0x7d1124,
  glint = 0xffe399,
  gold = 0xf0ac34,
  copper = 0xac5417,
  orange = 0xe9792a

// Soft rectangular reflections on the glazed ceramic, with a warmer
// horizon below the hand-painted spots.
export function glaze(metal = false, colour = false) {
  return asset('maneki/glaze/' + metal + colour, () => {
    const m = standard(0xffffff, {
      vertexColors: colour,
      roughness: metal ? 0.267 : 0.241,
      metalness: metal ? 0.439 : 0.087,
    })
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
          vec3 ray=reflect(-normalize(vViewPosition),normal);
          vec3 light=vec3(dot(viewMatrix[0].xyz,ray),dot(viewMatrix[1].xyz,ray),dot(viewMatrix[2].xyz,ray));
          float edge=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),2.46);
          vec3 warm=vec3(1.,.559,.294);
          vec3 enamel=mix(vec3(.054,.026,.008),vec3(.123,.153,.177),smoothstep(.047,.621,light.y));
          vec2 pos=abs(light.xy-vec2(-.489,.327));
          float box=(1.-smoothstep(.224,.367,pos.x))*(1.-smoothstep(.129,.173,pos.y));
          float beam=exp(-174.*pow(abs(light.y-.314+.126*light.z),2.));
          float window=pow(max(.0,dot(light,normalize(vec3(.571,.541,.643)))),17.);
          vec3 mirror=enamel+vec3(1.,.813,.574)*box*max(.0,light.z)+vec3(.593,.611,.663)*window;
          float strength=${metal ? '.862' : '.253'};
          vec3 tint=${metal ? 'diffuseColor.rgb+vec3(.193,.123,.068)' : 'vec3(.898,.844,.706)'};
          outgoingLight+=tint*((mirror+.237*beam*warm)*strength+edge*vec3(.373,.163,.125));
          #include <opaque_fragment>
       `,
      )
    }
    m.customProgramCacheKey = () => 'fine-porcelain/' + metal
    return m
  })
}

const profile = [
  [0.004, 0.039, 0.037, 0.0],
  [0.025, 0.541, 0.426, 0],
  [0.053, 0.609, 0.511, 0.047],
  [0.137, 0.681, 0.553, 0.063],
  [0.346, 0.662, 0.557, 0.045],
  [0.548, 0.591, 0.488, 0.027],
  [0.707, 0.497, 0.412, 0],
  [0.837, 0.428, 0.369, -0.034],
  [0.907, 0.077, 0.131, -0.031],
  [0.924, 0.011, 0.019, -0.036],
]
const radius = (y, i) => max(0.001, table(profile, y, i))
const center = (y) => table(profile, y, 3)
const aim = 0.266,
  w = 0.358,
  h = 0.206
const curveX = (y) => w * sqrt(max(0, 1 - ((y - aim) / h) ** 2))
const zAt = (x, y) => center(y) + sqrt(max(0, 1 - (x / radius(y, 1)) ** 2)) * radius(y, 2)

function door(arc, depth = 0) {
  const x = w * sin(arc),
    y = aim + h * cos(arc)
  return [x, y, zAt(x, y) + depth]
}
function casing() {
  return asset('maneki/housing', () => {
    const d = sculpture()
    const rows = [0.004, 0.012, 0.021, 0.027, 0.039, 0.049]
    for (let i = 0; i <= 30; i++) rows.push(aim - h * cos((PI * i) / 30))
    for (let i = 1; i <= 21; i++) rows.push(aim + h + ((0.924 - aim - h) * i) / 21)
    // Each ring is open at the front for the visible clock train. Cosine
    // sampling puts more vertices at both tight turns of the aperture.
    d.coat(
      patch(62, rows.length - 1, (u, v) => {
        const y = rows[Math.round(v * (rows.length - 1))]
        const r = radius(y, 1),
          q = radius(y, 2)
        const a0 = asin(curveX(y) / r)
        const a = a0 + (TAU - 2 * a0) * u
        const x = sin(a) * r,
          z = cos(a) * q + center(y)
        const shade = 0.739 + 0.285 * min(1, y * 10) - 0.286 * max(0, (y - 0.549) * 3.1)
        const coat = color(ivory).multiplyScalar(shade * (0.821 + 0.181 * max(0, z * 2)))
        return [x, y, z, coat]
      }),
    )
    d.coat(
      patch(
        68,
        6,
        (u, v) => {
          const [x, y, z] = door(u * TAU)
          const k = 1 - 0.084 * sin(PI * v)
          return [k * x, aim + (y - aim) * k, z + (0.247 - z) * v, color(v > 0.136 ? 0x5b2630 : copper)]
        },
        true,
        true,
      ),
    )
    d.ball([0, aim, 0.235], [0.417, 0.263, 0.034], 0x241622, 28, 12)
    d.line(
      Array.from({ length: 77 }, (_, i) => door((i / 76) * TAU, 0.004)),
      0.021,
      gold,
      76,
      8,
    )
    d.line(
      Array.from({ length: 77 }, (_, i) => door((i / 76) * TAU, -0.039)),
      0.016,
      0x743118,
      76,
      7,
    )
    for (let k = 0; k < 14; k++) {
      const a = (TAU * (k + 0.5)) / 14
      const x = (w + 0.057) * sin(a),
        y = aim + (h + 0.039) * cos(a)
      if (y < 0.103 || y > 0.454) continue
      const z = zAt(x, y) + 0.002
      d.ball([x, y, z], [0.026, 0.028, 0.021], copper, 9, 6)
      d.ball([x, y, z + 0.004], [0.021, 0.021, 0.021], glint, 9, 6)
    }
    return d.combine()
  })
}

const train = [
  [-0.133, 0.314, 0.423, 13],
  [0.124, 0.223, 0.412, 10],
  [-0.012, 0.12, 0.366, 5],
]
export function works(body, root) {
  body.put(casing(), 0xffffff, 0, 0, 0, 1, 1, 1, 0, glaze(false, true))
  const joints = []
  for (const [x, y, z, n] of train) {
    const b = new Craft(root, x, y, z)
    b.put(gear(n), 0xffffff, 0, 0, 0, 1, 1, 1, 0, glaze(true, true))
    const axle = asset('neko-axle', () =>
      turned(
        [
          [0, 0],
          [0.029, 0],
          [0.027, 0.272],
          [0, 0.273],
        ],
        9,
      ),
    )
    body.put(axle, copper, x, y, 0.223, 1, (z - 0.209) / 0.273, 1, [PI / 2, 0, 0], glaze(true))
    joints.push(b.bake())
  }
  const [, , , a] = train[0]
  const alpha = atan2(train[0][0] - train[1][0], train[1][1] - train[0][1])
  const beta = atan2(train[2][0] - train[1][0], train[1][1] - train[2][1])
  const clock = (t) => {
    const f0 = t * 2.346
    const f1 = alpha + PI + PI / 10 + ((alpha - f0) * a) / 10
    const f2 = beta + PI + PI / 5 + ((beta - f1) * 10) / 5
    joints[0].rotation.z = f0
    joints[1].rotation.z = f1
    joints[2].rotation.z = f2
  }
  return (t, state) => {
    if (!state.jammed) return clock(t)
    const stop = state.seized ?? t
    if (state.phase === 'dizzy' || state.phase === 'fall') {
      const quiver = 0.051 * Math.exp(-state.time * 3.1) * sin(state.time * 78.1)
      clock(stop + quiver)
    } else {
      const u = min(1, state.time / 0.83)
      clock(stop + (t - stop) * u * u * (3 - 2 * u))
    }
  }
}

function haunch(s) {
  return asset('rounded haunch/' + s, () => {
    const d = sculpture()
    const rings = [
      [0.009, 0.017, 0.041, 0.067],
      [0.023, 0.151, 0.239, 0.062],
      [0.087, 0.235, 0.32, 0.068],
      [0.243, 0.265, 0.334, 0.071],
      [0.451, 0.217, 0.279, 0.091],
      [0.613, 0.138, 0.191, 0.043],
      [0.661, 0.021, 0.024, 0.052],
    ]
    const pos = (u, y) => {
      const r = table(rings, y, 1)
      const x = Math.sin(u) * r + 0.571 * s
      const z = Math.cos(u) * table(rings, y, 2) + table(rings, y, 3)
      return [x, y, z]
    }
    const coat = patch(
      44,
      23,
      (u, v) => {
        const y = 0.009 + 0.649 * (1 - cos(v * PI)) * 0.5
        const [x, , z] = pos(u * TAU, y)
        const shade = 0.478 + 0.524 * min(1, v * 3.12)
        return [x, y, z, color(ivory).multiplyScalar(shade)]
      },
      false,
      true,
    )
    d.coat(coat)
    const spot = (angle, height, wide, tall, hue) => {
      d.coat(
        patch(
          27,
          7,
          (u, v) => {
            const a = u * TAU
            const t = v * (1 + 0.112 * sin(a * 3 + 1.6) + 0.07 * sin(5 * a))
            const x = angle + t * wide * sin(a)
            const y = height + t * tall * cos(a)
            const [px, , pz] = pos(x, y)
            return [px + 0.0036 * sin(x), y, pz + 0.0047 * cos(x)]
          },
          false,
          true,
        ),
        hue,
      )
    }
    spot(s * 0.386, 0.293, 0.471, 0.112, s < 0 ? ink : orange)
    spot(s * 0.746, 0.518, 0.333, 0.089, s < 0 ? orange : ink)
    const path = Array.from({ length: 31 }, (_, i) => {
      const q = Math.cos(PI * (i / 30 - 0.5))
      const y = 0.015 + 0.478 * q
      const p = pos(s * (1.585 + (i / 15 - 1) * 1.087), y)
      p[0] += 0.001 * s
      return p
    })
    d.line(path, 0.0065, gold, 32, 5)
    for (let i = 3; i < 31; i += 5) {
      d.ball(path[i], [0.019, 0.02, 0.02], gold, 8, 5)
    }
    const cap = turned(
      [
        [0, -0.071],
        [0.137, -0.062],
        [0.147, -0.046],
        [0.139, -0.023],
        [0.13, 0.027],
        [0.083, 0.062],
        [0.061, 0.071],
        [0, 0.077],
      ],
      19,
    )
    d.coat(cap.rotateZ((-s * PI) / 2).translate(s * 0.812, 0.244, 0.034), copper)
    d.coat(new T.TorusGeometry(0.111, 0.016, 5, 21).rotateY(PI / 2).translate(s * 0.863, 0.244, 0.034), gold)
    d.coat(
      turned(
        [
          [0, 0],
          [0.083, 0],
          [0.084, 0.019],
          [0.068, 0.032],
          [0.034, 0.041],
          [0, 0.041],
        ],
        15,
      )
        .rotateZ((-s * PI) / 2)
        .translate(s * 0.886, 0.244, 0.034),
      black,
    )
    d.ball([s * 0.92, 0.244, 0.034], [0.023, 0.051, 0.05], gold)
    return d.combine()
  })
}
const toeProfile = [
  [0.002, 0.097, 0.083],
  [0.011, 0.168, 0.187],
  [0.041, 0.203, 0.232],
  [0.102, 0.213, 0.238],
  [0.161, 0.198, 0.218],
  [0.211, 0.154, 0.181],
  [0.263, 0.059, 0.087],
  [0.272, 0.007, 0.012],
]
function toes() {
  return asset('neko hind paw', () => {
    const d = sculpture()
    const pos = (a, y) => {
      const r = table(toeProfile, y, 1),
        len = table(toeProfile, y, 2)
      const x = sin(a) * r
      const t = cos(a)
      const z = 0.037 + len * t
      const groove = Math.exp(-((abs(x) - 0.067) ** 2 / 0.000181)) * max(0, t) ** 3
      const curve = (1 - y / 0.29) ** 0.524
      return [x, y, z - 0.038 * groove * curve + 0.019 * curve]
    }
    d.coat(
      patch(
        67,
        21,
        (u, v) => {
          const a = TAU * u,
            t = 0.002 + 0.27 * v
          const [x, y, z] = pos(a, t)
          return [x, y, z, color(ivory).multiplyScalar(0.628 + 0.379 * min(1, y * 9.36))]
        },
        false,
        true,
      ),
    )
    for (const s of [-1, 1]) {
      const points = []
      for (let j = 0; j <= 16; j++) {
        const y = 0.019 + (0.19 * j) / 16
        const a = s * asin(0.067 / table(toeProfile, y, 1))
        const [x, , z] = pos(a, y)
        points.push([x, y, z + 0.011])
      }
      d.line(points, (t) => 0.001 + 0.008 * sin(PI * t) ** 0.48, gold, 17, 6)
    }
    return d.combine()
  })
}
export function seated(body) {
  for (const s of [-1, 1]) {
    body.put(haunch(s), 0xffffff, 0, 0, 0, 1, 1, 1, 0, glaze(false, true))
    body.put(toes(), 0xffffff, s * 0.507, -0.002, 0.418, 1, 1, 1, s * 0.126, glaze(false, true))
  }
}

function waveSilk() {
  return asset('lucky wave velvet', () => {
    const m = standard(0xffffff, { roughness: 0.714 })
    m.onBeforeCompile = (shader) => {
      const vars = 'varying vec2 lining;\n'
      shader.vertexShader =
        vars +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          #include <project_vertex>
          lining=uv;
       `,
        )
      shader.fragmentShader =
        vars +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          vec2 pq=lining*vec2(4.87,3.719);
          float seam=.0;
          for(int i=0;i<3;i++){
             float n=floor(pq.y)+1.-float(i);
             vec2 wing=vec2(2.*fract(pq.x+n*.5)-1.,(pq.y-n)*.543);
             float dist=length(wing);
             if(dist>.987||wing.y<.0)continue;
             float roll=fract(4.*dist+.05);
             float edge=clamp(fwidth(dist)*3.11,.033,.29);
             seam=1.-smoothstep(.114-edge,.133+edge,abs(roll-.778));
             break;
          }
          float deep=.627+.348*sin(lining.x*3.14159);
          float fibre=.044*sin(lining.x*598.)*sin(lining.y*291.);
          diffuseColor.rgb=mix(vec3(.588,.012,.017),vec3(.967,.424,.093),seam*.931)*(deep+fibre);
       `,
        )
    }
    return m
  })
}

const bib = (u, v) => {
  const a = (u - 0.5) * 1.764
  const y = 0.516 + 0.187 * a * a + (0.337 - 0.155 * a * a) * v
  const x = (radius(y, 1) + 0.031) * sin(a)
  const z = (radius(y, 2) + 0.039) * cos(a) + center(y)
  return [x, y, z]
}
function border() {
  return asset('bias binding', () => {
    const d = sculpture()
    const base = Array.from({ length: 43 }, (_, i) => bib(i / 42, 0))
    d.line(base, 0.021, gold, 48, 8)
    d.line(
      base.map(([x, y, z]) => [x, y - 0.007, z + 0.017]),
      0.005,
      glint,
      48,
      5,
    )
    for (const dir of [0, 1]) {
      d.line(
        Array.from({ length: 9 }, (_, i) => bib(dir, i / 8)),
        0.017,
        gold,
        8,
        7,
      )
    }
    return d.combine()
  })
}
function scarf() {
  return asset('neko braid', () => {
    const center = (a, r) => [sin(a) * (0.507 + r), 0.832 - 0.011 * cos(a), cos(a) * (0.42 + r) + 0.012]
    return patch(
      129,
      22,
      (u, v) => {
        const a = TAU * u,
          t = TAU * v
        const braid = abs(sin(PI * u * 41 + t)) ** 0.61
        const h = 0.087 + 0.012 * braid
        const [x, y, z] = center(a, h * cos(t))
        const tone = color(0xca1425).multiplyScalar(0.669 + 0.331 * braid)
        if (v < 0.068 && u < 0.21) tone.multiplyScalar(0.813)
        return [x, y + h * sin(t), z, tone]
      },
      false,
      true,
    )
  })
}
function bell() {
  return asset('lucky bell', () => {
    const d = sculpture()
    d.coat(
      turned(
        [
          [0.001, -0.156],
          [0.044, -0.15],
          [0.086, -0.132],
          [0.117, -0.094],
          [0.142, -0.042],
          [0.148, -0.004],
          [0.149, 0.025],
          [0.142, 0.054],
          [0.113, 0.102],
          [0.073, 0.143],
          [0.027, 0.158],
          [0, 0.157],
        ],
        32,
      ),
      gold,
    )
    d.coat(
      turned(
        [
          [0.136, 0.0],
          [0.158, 0.006],
          [0.163, 0.014],
          [0.167, 0.022],
          [0.163, 0.03],
          [0.158, 0.036],
          [0.147, 0.038],
          [0.142, 0.036],
        ],
        29,
      ),
      glint,
    )
    d.coat(new T.TorusGeometry(0.051, 0.013, 6, 16).translate(0, 0.177, 0), copper)
    d.ball([0, -0.031, 0.145], [0.023, 0.024, 0.009], black, 12, 8)
    d.line(
      [
        [0, -0.031, 0.145],
        [0, -0.078, 0.13],
        [0, -0.113, 0.099],
        [0, -0.139, 0.073],
        [0, -0.151, 0.044],
      ],
      0.006,
      black,
      13,
      5,
    )
    return d.combine()
  })
}

export function collar(body, parent) {
  body.put(
    asset('embroidered bib', () => patch(47, 17, bib)),
    0xffffff,
    0,
    0,
    0,
    1,
    1,
    1,
    0,
    waveSilk(),
  )
  body.put(border(), 0xffffff, 0, 0, 0, 1, 1, 1, 0, glaze(true, true))
  const woven = asset('burgundy silk', () => standard(0xffffff, { vertexColors: true, roughness: 0.774 }))
  body.put(scarf(), 0xffffff, 0, 0, 0, 1, 1, 1, 0, woven)
  for (const s of [-1, 1]) {
    body.ball(plum, s * 0.137, 0.791, -0.456, 0.321, 0.137, 0.185, [0, 0.331 * s, 0.423 * s], 'velvet')
  }
  body.ball(red, 0, 0.802, -0.512, 0.163, 0.169, 0.138, 0, 'velvet')
  body.put('hoop', gold, 0, 0.817, 0.517, 0.114, 0.121, 0.156, [0, PI / 2, 0], 'foil')
  const b = new Craft(parent, 0, 0.839, 0.559)
  b.put(bell(), 0xffffff, 0, -0.147, 0.042, 1, 1, 1, 0, glaze(true, true))
  b.bake()
  return (t, state) => {
    const fired = state.phase === 'volley' ? Math.exp(-state.time * 3.4) : 0
    const sway = 0.123 + fired * 0.713 + state.boom * 1.74
    b.node.rotation.set(-0.243 - 0.159 * cos(t * 4.974) * sway, 0, sway * sin(t * 9.71))
  }
}
