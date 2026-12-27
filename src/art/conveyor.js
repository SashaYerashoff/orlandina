import * as T from 'three'
import { asset, Craft, TAU, softSpot } from './craft.js'
import { patch, mesh, standard } from './shape.js'
import { gold, berry, log, spruce, needle, cream, steel } from './north.js'
import { baltic } from './baltic.js'
import { gift } from './joulu.js'

const { PI, sin, cos, min, max } = Math
const black = 0x291e34,
  iron = 0x594561,
  brass = 0xb06a36
const roller = 0.176
const pitch = 0.309
const cross = [0, 0, PI / 2]

// The middle run is flat at floor height. The UV distance continues
// around both drums and back underneath, with a whole number of slats.
function track(width, span) {
  const perimeter = 2 * (span + PI * roller)
  const profile = []
  const line = (y, z, u) => profile.push({ y, z, u })
  line(0, -span * 0.5, 0)
  line(0, span * 0.5, span)
  for (let i = 1; i <= 12; i++) {
    const t = (PI * i) / 12
    line(roller * (cos(t) - 1), span * 0.5 + sin(t) * roller, span + t * roller)
  }
  line(-2 * roller, -span * 0.5, 2 * span + PI * roller)
  for (let i = 1; i <= 12; i++) {
    const t = PI + (PI * i) / 12
    line(roller * (cos(t) - 1), -span * 0.5 + sin(t) * roller, 2 * span + t * roller)
  }
  const shape = patch(
    1,
    profile.length - 1,
    (u, v) => {
      const { y, z } = profile[Math.round(v * (profile.length - 1))]
      return [(u - 0.5) * width, y, z]
    },
    true,
  )
  const uv = shape.attributes.uv
  for (const [j, { u }] of profile.entries()) {
    uv.setY(j * 2, u)
    uv.setY(j * 2 + 1, u)
  }
  return { shape, perimeter }
}
export function rubber(width, span) {
  const { shape, perimeter } = track(width, span)
  const phase = { value: 0 },
    direction = { value: 1 }
  const m = standard(0xffffff, { metalness: 0.177, roughness: 0.617 })
  const step = perimeter / (4 * Math.round((0.25 * perimeter) / pitch))
  const repeat = { value: step }
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { travel: phase, forward: direction, stepSize: repeat })
    shader.vertexShader =
      'varying vec2 tread;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
       #include <project_vertex>
       tread=uv;`,
      )
    shader.fragmentShader =
      'varying vec2 tread; uniform float travel; uniform float forward; uniform float stepSize;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
       #include <color_fragment>
       float dist=(tread.y-travel)/stepSize;
       float w=abs(tread.x-.5)*2.;
       float shift=fract(dist);
       float channel=smoothstep(.04,.081,min(shift,1.-shift));
       float pitch=step(.51,fract(dist*.5));
       float grain=fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
       vec3 core=mix(vec3(.047,.069,.119),vec3(.113,.149,.185),pitch);
       core+=vec3(.067,.079,.086)*smoothstep(.067,.11,shift)*(1.-smoothstep(.11,.281,shift))+.013*grain;
       core*=.741+.259*smoothstep(.013,.531,1.-w);
       float bevel=(fract(dist*.25)-.5)*forward;
       float chevron=abs(w*.256+bevel-.076);
       float mark=(1.-smoothstep(.046,.057,chevron))*(1.-smoothstep(.49,.51,w))*abs(forward);
       float stud=length(vec2((w-.892)*3.131,shift-.5));
       float bolt=1.-smoothstep(.096,.144,stud);
       vec3 ink=mix(vec3(.071,.649,.453),vec3(1.,.452,.094),forward*.5+.5);
       core=mix(core,ink,mark*.911);
       core=mix(core,vec3(.416,.286,.103),bolt);
       core=mix(core,vec3(.408,.222,.08),smoothstep(.931,.982,w));
       diffuseColor.rgb*=mix(vec3(.013,.011,.029),core,channel);`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
       outgoingLight+=mark*ink*.171;
       #include <opaque_fragment>`,
        )
  }
  return {
    shape,
    m,
    tick(b) {
      phase.value = b.run % perimeter
      direction.value = b.angle
    },
  }
}

function plinth(b, f) {
  const { w, d, belt: k } = f
  const pine = baltic('pine')
  b.bar(black, 0, -0.741, 0, w, 0.811, d - 0.093, 0, 'bronze')
  b.bar(berry, 0, -0.548, 0, w + 0.089, 0.434, d, 0, 'glaze')
  for (const s of [-1, 1]) {
    const x = s * w * 0.5
    b.bar(gold, 0, -0.588, s * (d / 2 + 0.011), w + 0.117, 0.063, 0.078, 0, 'foil')
    b.bar(needle, 0, -0.946, s * (d / 2 + 0.031), w + 0.237, 0.169, 0.189, 0, 'glaze')
    b.bar(black, x, -0.347, 0, 0.147, 0.687, d - 0.131, 0, 'glaze')
    for (let i = 0; i < 11; i++)
      b.put('berry', brass, (w * (i - 5)) / 11, -0.763, s * (d / 2 + 0.016), 0.079, 0.077, 0.081, 0, 'foil')
    for (const dir of [-1, 1]) {
      const z = dir * (d / 2 - 0.369)
      const u = x - s * 0.374
      b.post(log, [u, -6, z], [u, -0.761, z], 0.361, 'oak', true)
      b.post(0x653437, [u, -2.14, z], [u - s * 0.939, -0.931, z], 0.253, 'oak', true)
      b.put('pole', needle, u, -1.272, z, 0.602, 0.341, 0.591, 0, 'bronze')
      b.put('pole', gold, u, -1.133, z, 0.647, 0.097, 0.649, 0, 'foil')
    }
    const edge = k.x + s * (k.width / 2 + 0.118)
    const span = Math.abs(edge - x)
    const n = Math.ceil(span / 0.503)
    for (let j = 0; j < n; j++) {
      const middle = edge + ((x - edge) * (j + 0.5)) / n
      b.bar(
        [0xc16e34, 0x96402b, 0xb55d29][j % 3],
        middle,
        -0.134,
        0,
        d,
        0.268,
        span / n - 0.009,
        PI / 2,
        pine,
      )
      for (const t of [-1, 1])
        b.put('pole', black, middle, 0.002, t * (d * 0.5 - 0.147), 0.041, 0.006, 0.041, 0, 'bronze')
    }
    b.bar(spruce, edge - 0.051 * s, -0.189, 0, 0.133, 0.384, d, 0, 'glaze')
    b.bar(gold, edge - 0.051 * s, 0.009, 0, 0.058, 0.017, d, 0, 'foil')
    {
      const z = s * (d * 0.5 - 0.387)
      b.box(needle, x * 0.714, -0.516, z, 0.296, 0.821, 0.686, 0, 'glaze')
      b.put('pole', iron, x * 0.714, -0.423, z, 0.197, 0.719, 0.194, cross, 'bronze')
      for (let j = -1; j <= 1; j++)
        b.bar(0x572c39, x - 0.086 * s, 0.011, j * d * 0.336, 0.093, 0.027, 1.644, 0, 'glaze')
    }
    const ledge = b.at(x, 0, 0, (s * PI) / 2)
    ledge.bar(needle, 0, -0.186, 0.026, d - 0.077, 0.331, 0.247, 0, 'glaze')
    ledge.bar(gold, 0, -0.311, 0.116, d + 0.023, 0.058, 0.162, 0, 'foil')
    ledge.bar(berry, 0, -0.813, 0, d, 0.662, 0.236, 0, 'glaze')
    for (let j = -3; j <= 3; j++)
      ledge.bar(brass, (j * d) / 8, -0.729, 0.166, 0.237, 0.472, 0.113, [0, 0, PI / 7], 'foil')
  }
}
function transmission(node, f) {
  const { width: w, span: d, x } = f.belt
  const drums = []
  for (const s of [-1, 1]) {
    const b = new Craft(node, x, -roller, (d * s) / 2)
    b.put('pole', black, 0, 0, 0, roller * 1.854, w + 0.227, roller * 1.854, cross, 'bronze')
    for (const dir of [-1, 1]) {
      const edge = dir * (w * 0.5 + 0.064)
      b.put('coin', iron, edge, 0, 0, 0.331, 0.091, 0.331, cross, 'bronze')
      b.put('coin', brass, edge + 0.041 * dir, 0, 0, 0.243, 0.107, 0.243, cross, 'foil')
      for (let j = 0; j < 6; j++) {
        const a = (j * TAU) / 6
        b.put('berry', black, edge + dir * 0.089, 0.093 * sin(a), 0.093 * cos(a), 0.029, 0.038, 0.038)
      }
    }
    drums.push(b.bake())
  }
  return (b) => {
    for (const d of drums) d.rotation.x = b.run / roller
  }
}
export function conveyorDeck(b, f, upper) {
  plinth(b, f)
  const k = f.belt
  const belt = rubber(k.width, k.span)
  const fabric = mesh(b.node, belt.shape, belt.m, k.x, 0, 0)
  fabric.castShadow = false
  const turn = transmission(b.node, f)
  const m = upper
  for (const s of [-1, 1]) {
    const x = s * (f.w / 2 + 0.456)
    m.bar(0x643245, x, -0.336, 0, 0.976, 0.53, f.d - 0.291)
    m.bar(needle, x, -0.036, 0, 0.917, 0.119, f.d - 0.292, 0, 'velvet')
    m.bar(gold, x + s * 0.407, 0.024, 0, 0.041, 0.083, f.d - 0.427, 0, 'foil')
    const count = f.index === 20 ? 3 : 2
    for (let i = 0; i < count; i++) {
      const z = ((i + 0.5 - count / 2) * (f.d - 0.16)) / count
      if ((f.index === 21 && s < 0 && z < 0) || (f.index === 20 && s === 1 && i === 1)) continue
      const scale = 0.879 + 0.134 * sin(i + f.index * s)
      gift(m, x, -0.017, z, scale, (i + f.index + (s + 1) / 2) % 2, i % 2 ? cream : gold, 0.131 * s)
    }
    for (const dir of [-1, 1]) {
      const z = dir * (f.d / 2 - 0.417)
      const post = m.at(x, 0, z)
      post.put('pot', needle, 0, 0.131, 0, 0.362, 0.266, 0.361, [PI, 0, 0], 'glaze')
      post.put('pole', berry, 0, 0.552, 0, 0.189, 0.713, 0.188, 0, 'glaze')
      for (let j = 0; j <= 2; j++) {
        post.put('pole', cream, 0, 0.371 + j * 0.17, 0, 0.192, 0.076, 0.192, [0.136, 0, 0.236], 'glaze')
      }
      post.put('pole', brass, 0, 0.911, 0, 0.281, 0.111, 0.281, 0, 'foil')
      post.put('berry', 0xffda73, 0, 1.047, 0, 0.289, 0.294, 0.287, 0, 'text', false)
    }
  }
  return () => {
    belt.tick(k)
    turn(k)
  }
}
export function lever(node, m) {
  const base = new Craft(node)
  base.box(0x35213a, 0, 0.134, 0, 0.566, 0.297, 0.681, 0, 'glaze')
  base.box(berry, 0, 0.289, 0, 0.523, 0.274, 0.617, 0, 'glaze')
  base.bar(gold, 0, 0.362, 0, 0.553, 0.063, 0.642, 0, 'foil')
  base.put('coin', needle, 0, 0.417, 0, 0.54, 0.403, 0.541, cross, 'bronze')
  for (const s of [-1, 1]) {
    base.put('coin', gold, s * 0.221, 0.423, 0, 0.337, 0.092, 0.331, cross, 'foil')
    base.put('coin', black, s * 0.269, 0.423, 0, 0.124, 0.023, 0.124, cross, 'bronze')
  }
  base.bake()
  softSpot(node, 1.181, 1.416, 0, 0.013, 0, 0.601)
  const arm = new Craft(node, 0, 0.419, 0)
  arm.put('pole', black, 0, 0.339, 0, 0.111, 0.691, 0.111, 0, 'bronze')
  arm.put('pot', gold, 0, 0.647, 0, 0.187, 0.219, 0.189, 0, 'foil')
  arm.ball(0xf2141d, 0, 0.819, 0, 0.426, 0.441, 0.419, 0, 'glaze')
  arm.put('ring', gold, 0, 0.821, 0, 0.441, 0.427, 0.612, [PI / 2, 0, 0], 'foil')
  arm.bake()
  return (t) => {
    const b = m.f.belt
    arm.node.rotation.x = b.angle * 0.611 + 0.084 * b.cool * sin(t * 21.633)
  }
}
