import { DoubleSide } from 'three'
import { asset, Craft, TAU, turned } from '../art/craft.js'
import { gold } from '../art/north.js'
import { paper, greenWrap } from '../art/joulu.js'
import { color, group, mesh, patch, standard, sweep, table } from '../art/shape.js'

const { PI, sin, cos } = Math
const black = 0x291733,
  ash = 0x6b3934,
  glint = 0xffd975
const wire = 0xb7541a,
  foil = 0xffc745
const across = [0, 0, PI / 2]
const inside = 0x926a2c
const arc = [
  [0, 0.001, 0.158],
  [0.15, -0.191, 0.185],
  [0.341, -0.457, 0.248],
  [0.51, -0.526, 0.417],
  [0.673, -0.417, 0.617],
  [0.819, -0.393, 0.856],
  [1, -0.609, 0.923],
]

// The last wrap leaves the bobbin along its forward tangent. Keep the
// outer selvage bright on both faces as it twists behind the boots.
function stream(s) {
  return asset('reel ribbon ' + s, () =>
    patch(8, 67, (u, v) => {
      const hook = v > 0.89 ? 0.061 * (1 - Math.abs(2 * u - 1)) * ((v - 0.89) / 0.11) : 0
      const t = v - hook
      const spin = s * (0.223 * t + sin(t * 5.741) * 1.955 * t)
      const w = (u - 0.5) * 0.136
      const x = s * (0.173 * t + 0.19 * t * t) + w * cos(spin)
      const y = table(arc, t, 1) + w * sin(spin)
      const z = table(arc, t, 2) + 0.052 * t * sin(PI * t) + 0.014 * (0.5 - u) * v
      const c = u === 0.125 || u === 0.875 ? 0xff6342 : 0xc31422
      return [x, y, z, color(c).multiplyScalar(0.917 + 0.25 * sin(2 * PI * u))]
    }),
  )
}
function silk() {
  const t = { value: 0 },
    gust = { value: 0 }
  const m = standard(0xffffff, { vertexColors: true, metalness: 0.186, roughness: 0.279, side: DoubleSide })
  m.customProgramCacheKey = () => 'silk on rollers'
  m.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = t
    shader.uniforms.gust = gust
    shader.vertexShader =
      'uniform float seconds;uniform float gust;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
       float v=uv.y;
       float a=seconds*6.391-10.213*v+position.x*12.;
       float b=seconds*4.283-5.144*v;
       transformed.x+=.103*v*v*sin(a)*(1.+gust);
       transformed.y+=.083*v*v*cos(a)*(1.+gust)+.231*gust*v*v;
       transformed.z+=.116*v*sin(b)-.361*gust*v;
       #include <project_vertex>`,
      )
  }
  return { m, t, gust }
}
function spool(arm, s) {
  const b = new Craft(arm)
  const shape = asset('tape spool', () =>
    turned(
      [
        [0, -0.099],
        [0.167, -0.1],
        [0.174, -0.086],
        [0.176, -0.068],
        [0.178, 0.067],
        [0.177, 0.079],
        [0.165, 0.094],
        [0, 0.099],
      ],
      34,
    ),
  )
  b.put(shape, 0xb50e22, 0, 0, 0, 1, 1, 1, across, 'glaze')
  for (let j = 0; j < 13; j++) {
    const x = (j - 6) * 0.0113
    b.put('pole', j % 3 === 0 ? 0xc41625 : 0xe3292a, x, 0, 0, 0.359, 0.009, 0.359, across, 'glaze')
  }
  for (const i of [-1, 1]) {
    b.put('coin', wire, 0.091 * i, 0, 0, 0.403, 0.046, 0.403, across, 'foil')
    b.put('coin', gold, 0.113 * i, 0, 0, 0.404, 0.027, 0.404, across, 'foil')
    b.put('coin', inside, 0.13 * i, 0, 0, 0.331, 0.017, 0.333, across, 'bronze')
  }
  b.put('coin', glint, 0.142 * s, 0, 0, 0.317, 0.014, 0.317, across, 'foil')
  b.put('coin', wire, 0.162 * s, 0, 0, 0.137, 0.106, 0.137, across, 'foil')
  b.put('coin', foil, 0.209 * s, 0, 0, 0.117, 0.021, 0.117, across, 'foil')
  for (let j = 0; j < 4; j++) {
    const a = (PI * j) / 2
    b.put('berry', wire, 0.15 * s, 0.115 * sin(a), 0.115 * cos(a), 0.027, 0.023, 0.023, 0, 'foil')
  }
  return b.bake()
}

export function printRoom(parent, print = paper) {
  const stand = new Craft(parent)
  stand.box(black, 0, 0.842, -0.412, 0.918, 0.667, 0.278, 0, 'glaze', 'cushion')
  const shaft = new Craft(parent, 0, 1.467, -0.576)
  shaft.put('coin', 0xfffdd4, 0, 0, 0, 0.672, 1.563, 0.681, across, print(greenWrap))
  const loose = asset('sheet pulled off roll', () =>
    patch(2, 13, (u, v) => {
      const v2 = v * v * (3 - 2 * v)
      return [1.357 * (u - 0.5), -0.037 - v * 0.948, -0.334 + v2 * 0.259]
    }),
  )
  shaft.put('pole', black, 0, 0, 0, 0.171, 1.953, 0.17, across, 'bronze')
  stand.put(loose, 0xffffff, 0, 1.467, -0.576, 1, 1, 1, 0, print(greenWrap, true))
  stand.put('pole', wire, 0, 0.788, -0.775, 0.139, 1.528, 0.131, across, 'foil')
  const reels = []
  const fabric = silk()
  for (const s of [-1, 1]) {
    const holder = asset('brass feed fork ' + s, () =>
      sweep(
        [
          [s * 0.384, 0.579, -0.342],
          [s * 0.661, 0.833, -0.522],
          [s * 0.693, 1.061, -0.513],
          [s * 0.893, 1.123, -0.584],
          [s * 0.923, 1.241, -0.577],
          [s * 0.924, 1.477, -0.576],
        ],
        0.041,
        23,
        8,
      ),
    )
    stand.put(holder, foil, 0, 0, 0, 1, 1, 1, 0, 'foil')
    stand.post(ash, [s * 0.566, 0.776, -0.431], [s * 0.694, 1.054, -0.51], 0.089, 'bronze')
    for (let i = 0; i < 8; i++) {
      const r = 0.673 - i * 0.054
      shaft.put(
        'coin',
        i % 2 === 1 ? 0x124b32 : 0x977738,
        s * (0.785 + i * 0.0019),
        0,
        0,
        r,
        0.014,
        r,
        across,
        'velvet',
      )
    }
    shaft.put('coin', gold, s * 0.839, 0, 0, 0.359, 0.086, 0.36, across, 'foil')
    shaft.put('coin', ash, s * 0.882, 0, 0, 0.262, 0.064, 0.262, across, 'bronze')
    shaft.put('coin', foil, s * 0.928, 0, 0, 0.219, 0.087, 0.221, across, 'foil')
    shaft.put('coin', glint, s * 0.977, 0, 0, 0.106, 0.049, 0.107, across, 'foil')
    shaft.bar(black, s * 1.003, 0, 0, 0.013, 0.067, 0.017, 0, 'bronze')
    // Raised ring at each end of the winding drum.
    shaft.put('ring', gold, s * 0.772, 0, 0, 0.692, 0.691, 0.613, [0, PI / 2, 0], 'foil')
    const carrier = group(parent, 0.784 * s, 0.816, -0.277)
    carrier.rotation.y = s * 0.141
    const roll = spool(carrier, s)
    mesh(carrier, stream(s), fabric.m)
    stand.put('coin', black, 0.567 * s, 0.813, -0.24, 0.249, 0.254, 0.251, across, 'bronze')
    stand.put('coin', foil, 0.632 * s, 0.813, -0.24, 0.31, 0.033, 0.31, across, 'foil')
    reels.push(roll)
  }
  shaft.bake()
  stand.bake()
  return (t, speed, tug) => {
    fabric.t.value = t
    fabric.gust.value = tug
    shaft.node.rotation.x = speed
    for (const roll of reels) roll.rotation.x = speed * 1.881
  }
}
