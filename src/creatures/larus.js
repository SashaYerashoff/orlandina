import * as T from 'three'
import { group, mesh, color, patch, standard, vec, table, lerp, sat, smooth, sweep } from '../art/shape.js'
import { asset, Craft, TAU, halo } from '../art/craft.js'
import { sculpture } from '../art/sculpture.js'
import { brick } from '../art/blocks.js'
import { flightWing, fan, plume } from './remiges.js'
import { squall } from './squall.js'
import { beakPitch, beached, bite, neck } from '../play/swoop.js'
import { form, line } from './common.js'

const { sin, cos, PI, abs, max, min, pow } = Math
const white = 0xfff7e9,
  ash = 0xdce5f1,
  grey = 0x9ca7be,
  ink = 0x2b2636,
  gold = 0xf49c23
function down(d, from, to, w, c = white, edge = ash) {
  const a = vec(...from),
    axis = vec(...to).sub(a)
  const side = vec(1, 0, 0).cross(axis).normalize()
  const normal = vec().crossVectors(axis, side).normalize()
  d.coat(
    patch(
      11,
      10,
      (u, t) => {
        const angle = u * TAU
        const width = sin(PI * t) ** 0.669 * w * (1.337 - 0.718 * t)
        const p = a
          .clone()
          .addScaledVector(axis, t)
          .addScaledVector(normal, width * cos(angle))
          .addScaledVector(side, width * 0.53 * sin(angle) + 0.016 * sin(t * PI))
        return [...p.toArray(), color(c).lerp(color(edge), 0.684 * t)]
      },
      true,
      true,
    ),
  )
}
function chest() {
  const d = sculpture()
  const torso = form(
    'Storm gull breast',
    [
      [0.207, 0.018, 0.011, 0.068],
      [0.243, 0.189, 0.23, 0.076],
      [0.327, 0.308, 0.389, 0.038],
      [0.539, 0.414, 0.527, -0.032],
      [0.739, 0.393, 0.493, -0.013],
      [0.896, 0.319, 0.344, 0.114],
      [1.016, 0.246, 0.21, 0.168],
      [1.056, 0.027, 0.02, 0.211],
    ],
    false,
    40,
    33,
  )
  const g = torso.clone(),
    data = []
  const pos = g.attributes.position
  for (let j = 0; j < pos.count; j++) {
    const y = pos.getY(j),
      z = pos.getZ(j)
    const cold = smooth((-z - 0.037) / 0.331) * smooth((y - 0.371) / 0.437)
    const plumage = 0.975 + 0.024 * cos(46 * y + 7 * z)
    data.push(...color(white).lerp(color(grey), cold).multiplyScalar(plumage).toArray())
  }
  g.setAttribute('color', new T.Float32BufferAttribute(data, 3))
  d.coat(g)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const t = j / 3
      down(
        d,
        [s * 0.243, 0.789, 0.161 - t * 0.292],
        [s * (0.364 + 0.027 * t), 0.417 + 0.095 * t, 0.164 - t * 0.451],
        0.082,
        white,
        ash,
      )
    }
  }
  return d.combine()
}

function mandible(upper) {
  const profile = upper
    ? [
        [0.195, 0.01, 0.03, 0.044],
        [0.259, 0.156, 0.085, 0.043],
        [0.378, 0.174, 0.071, 0.044],
        [0.494, 0.133, 0.067, 0.041],
        [0.581, 0.089, 0.057, 0.032],
        [0.632, 0.059, 0.042, -0.011],
        [0.654, 0.006, 0.003, -0.039],
      ]
    : [
        [0.198, 0.009, 0.012, -0.066],
        [0.258, 0.134, 0.069, -0.066],
        [0.358, 0.162, 0.062, -0.078],
        [0.457, 0.133, 0.054, -0.119],
        [0.514, 0.116, 0.062, -0.144],
        [0.569, 0.078, 0.051, -0.155],
        [0.604, 0.006, 0.007, -0.186],
      ]
  return patch(
    26,
    37,
    (u, v) => {
      const z = lerp(profile[0][0], profile.at(-1)[0], v)
      const x = table(profile, z, 1) * sin(u * TAU),
        y = table(profile, z, 3) + table(profile, z, 2) * cos(u * TAU)
      const tint = color(upper ? 0xffbe24 : 0xf18a14).lerp(color(0xffdf53), 0.53 * max(0, cos(u * TAU)))
      tint.lerp(color(0xc44813), 0.624 * smooth((v - 0.782) / 0.211))
      return [x, y, z, tint]
    },
    false,
    true,
  )
}
function sight(parent, s) {
  const pivot = group(parent, 0.165 * s, 0.107, 0.253)
  pivot.rotation.set(-0.011, 0.396 * s, 0.317 * s, 'YXZ')
  const b = new Craft(pivot)
  b.ball(ink, 0, 0, 0.001, 0.301, 0.277, 0.139)
  b.ball(0xfff3db, 0, 0, 0.014, 0.286, 0.259, 0.138, 0, 'glaze')
  b.bake()
  const iris = new Craft(pivot)
  iris.ball(0x5b2631, 0, 0.013, 0.081, 0.137, 0.157, 0.041, 0, 'glaze')
  iris.ball(0xff932c, 0, 0.011, 0.089, 0.129, 0.143, 0.044, 0, 'glaze')
  iris.ball(0x2e1b31, 0, 0.017, 0.106, 0.074, 0.108, 0.023, 0, 'glaze')
  iris.ball(0xffffff, -0.018, 0.041, 0.117, 0.026, 0.031, 0.011, 0, 'bulb')
  iris.bake()
  const d = sculpture()
  down(d, [-s * 0.154, 0.017, 0.071], [s * 0.165, 0.096, 0.032], 0.059, white, ash)
  d.line(
    [
      [-s * 0.131, 0.015, 0.102],
      [s * 0.044, 0.013, 0.121],
      [s * 0.141, 0.029, 0.084],
    ],
    (u) => 0.011 - 0.006 * u,
    ink,
    18,
    6,
  )
  const brow = mesh(
    pivot,
    d.combine(),
    standard(0xffffff, { vertexColors: true, roughness: 0.78, side: T.DoubleSide }),
  )
  return (t, b, low) => {
    const surprise = b.phase === 'recover' ? 0.661 : low
    const timed = b.phase === 'dizzy' ? sat((b.time - 0.088) / 0.314) : 0
    const wobble = sin(t * 12.61 + s) * 0.037 * timed
    iris.node.position.set(
      -s * (0.024 + 0.013 * (1 - low)) + wobble,
      -0.018 + 0.026 * sin(t * 10) * timed,
      0.004,
    )
    brow.position.y = 0.041 + 0.052 * surprise
    brow.rotation.z = -s * 0.217 * surprise
    pivot.rotation.z = s * (0.307 - 0.295 * surprise - 0.14 * timed)
    pivot.scale.y =
      1 - 0.917 * smooth(1 - abs(b.phase === 'dizzy' ? b.time - 0.101 : (t % 3.787) - 1.024) / 0.097)
  }
}

function skull(parent) {
  const head = group(parent)
  const b = new Craft(head)
  const shape = form(
    'Head of Larus',
    [
      [-0.266, 0.018, 0.012],
      [-0.231, 0.172, 0.161],
      [-0.104, 0.313, 0.292],
      [0.027, 0.357, 0.33],
      [0.144, 0.327, 0.296],
      [0.252, 0.24, 0.211],
      [0.316, 0.11, 0.14],
      [0.338, 0.005, 0.005],
    ],
    false,
    39,
    26,
  )
  b.put(shape, white, 0, 0, 0, 1, 1, 1)
  b.ball(0x5d1b14, 0, -0.045, 0.326, 0.289, 0.207, 0.324, [0.343, 0, 0])
  b.ball(0xf77042, 0, -0.114, 0.442, 0.165, 0.053, 0.212, [0.271, 0, 0], 'glaze')
  for (const s of [-1, 1]) {
    b.ball(0x964115, s * 0.091, 0.091, 0.391, 0.046, 0.017, 0.073, [0.013, s * 0.251, s * -0.534])
    b.ball(0xe44714, s * 0.102, -0.151, 0.501, 0.059, 0.068, 0.064)
  }
  b.bake()
  const f = sculpture()
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const r = i / 4
      down(
        f,
        [0.272 * s, -0.013 + r * 0.121, 0.064],
        [s * (0.358 + 0.018 * r), -0.167 + 0.183 * r, -0.057 - r * 0.111],
        0.053,
        white,
        ash,
      )
    }
  for (let j = -1; j <= 1; j++) {
    const x = 0.061 * j
    plume(
      f,
      [x, 0.272, 0.117],
      [x * 0.87 - 0.069, 0.423 - 0.042 * abs(j), -0.291 + 0.057 * j],
      0.082,
      white,
      ash,
      0.01,
      true,
    )
  }
  mesh(head, f.combine(), standard(0xffffff, { vertexColors: true, side: T.DoubleSide, roughness: 0.702 }))
  for (const up of [true, false]) {
    mesh(
      head,
      asset('Gull beak ' + up, () => mandible(up)),
      standard(0xffffff, { vertexColors: true, side: T.DoubleSide, roughness: 0.396 }),
    )
  }
  const eyes = [sight(head, -1), sight(head, 1)]
  const prize = brick(head, 0xffbd22, bite.unit, 0, bite.y, bite.z)
  prize.receiveShadow = false
  prize.material.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 local;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n local=position;')
    s.fragmentShader =
      'varying vec3 local;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
       #include <color_fragment>
       if (local.z>.995){
          vec2 offset=local.xy-vec2(0.,-.113);
          float pad=length(offset*vec2(.788,1.))-.144;
          for (int i=0;i<4;i++){
             float a=(float(i)-1.5)*.686;
             vec2 k=local.xy-vec2(.292*sin(a),.325*cos(a)-.059);
             pad=min(pad,length(k*vec2(1.,.76))-.075);
          }
          float f=clamp(fwidth(pad),.008,.06);
          float rim=abs(pad-.021);
          float line=max(.71*max(0.,1.-rim/f),1.-smoothstep(.0,f*1.6,pad));
          line=max(line,1.-smoothstep(.003,.018+f,abs(abs(local.x)-.927+cos(6.*local.y)*.141)+abs(local.y)*.44));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.409,.128,.018),line);
       }
    `,
      )
  }
  prize.material.metalness = 0.394
  prize.material.roughness = 0.229
  const shine = halo(head, 0.119, bite.y + 0.041, bite.z + 0.119, 0xffe189, 0.473, 0.431)
  function pose(t, b, low) {
    const search = b.phase === 'warn' ? sin((PI * b.time) / b.duration) : 0
    const idle = 1 - low
    head.position.set(0, lerp(1.047 + 0.017 * sin(6.7 * t), neck.y, low), lerp(0.26, neck.z, low))
    const x = 0.044 + 0.119 * search + 0.04 * sin(t * 3.037)
    head.rotation.set(
      lerp(x, beakPitch, low),
      0.183 * sin(t * 3.571) * idle,
      0.082 * cos(t * 4.29) * idle,
      'YXZ',
    )
    for (const eye of eyes) eye(t, b, low)
    prize.visible = b.hp > 0
    shine.visible = prize.visible
    shine.scale.setScalar(0.136 + 0.544 * max(0, sin(7 * t)) ** 7)
  }
  return { prize, pose }
}

function talon(parent, s) {
  const joint = group(parent, 0.174 * s, 0.361, -0.011)
  const b = new Craft(joint)
  b.ball(ash, 0, -0.002, 0, 0.163, 0.239, 0.196, [0.28, 0, 0])
  line(
    b,
    'gull shank ' + s,
    gold,
    [
      [0, 0, 0],
      [0.021 * s, -0.106, -0.054],
      [0.023 * s, -0.158, -0.043],
      [0.034 * s, -0.246, 0.073],
      [0.031 * s, -0.291, 0.106],
    ],
    (v) => 0.036 - 0.012 * sin(v * PI),
    'glaze',
  )
  b.ball(0xf49722, 0.021 * s, -0.129, -0.054, 0.078, 0.106, 0.086)
  b.bake()
  const d = sculpture()
  const start = [0.03 * s, -0.296, 0.116]
  d.ball(start, [0.059, 0.04, 0.067], gold)
  for (let j = -1; j <= 1; j++) {
    const end = [start[0] + j * 0.123, -0.322, 0.297 - 0.048 * abs(j)]
    d.line([start, [start[0] + j * 0.054, -0.316, 0.193], end], (u) => 0.037 - 0.013 * u, 0xffac20, 9, 7)
    d.line(
      [end, [end[0] + 0.017 * j, -0.322, end[2] + 0.025], [end[0] + 0.018 * j, -0.344, end[2] + 0.044]],
      (u) => 0.019 - 0.018 * u,
      ink,
      10,
      6,
    )
    if (j === 1) break
    d.coat(
      patch(5, 9, (u, v) => {
        const r = j + u
        const z = 0.116 + (0.177 - 0.047 * abs(r) - 0.04 * sin(PI * u)) * v
        return [start[0] + r * 0.123 * v, -0.303 - 0.018 * v - 0.01 * sin(u * PI), z]
      }),
      0xe17a1d,
    )
  }
  mesh(joint, d.combine(), standard(0xffffff, { vertexColors: true, side: T.DoubleSide }))
  return (t, b, low) => {
    const kick = low * (0.747 + 0.51 * sin(21 * t + s))
    joint.rotation.set(lerp(0.862, 0.973, low) + kick + 0.103 * sin(t * 6 + s), 0.264 * s, 0.193 * s)
    joint.position.y = 0.38 + low * 0.177
    joint.position.z = -0.131 - 0.113 * low
  }
}

export function larus(scene) {
  const root = group(scene)
  const body = group(root)
  const flesh = mesh(
    body,
    asset('Down of Larus', chest),
    standard(0xffffff, { vertexColors: true, side: T.DoubleSide, roughness: 0.761 }),
  )
  flesh.position.set(0, -0.588, 0.007)
  const head = skull(root)
  const wings = [flightWing(root, -1), flightWing(root, 1)]
  const feet = [talon(root, -1), talon(root, 1)]
  const tail = fan(root)
  function pose(t, b) {
    const low = beached(b)
    body.position.set(0, 0.596 + 0.031 * low, -0.043 * low)
    body.rotation.x = 0.609 * low + 0.037 * sin(4 * t)
    head.pose(t, b, low)
    for (const wing of wings) wing.pose(t, b)
    for (const kick of feet) kick(t, b, low)
    tail(t, b)
  }
  return { root, pose, wings, prize: head.prize, effects: squall(scene) }
}
