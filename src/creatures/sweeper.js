import * as T from 'three'
import { asset, Craft, halo, TAU, turned, softSpot } from '../art/craft.js'
import { sculpture } from '../art/sculpture.js'
import { color, group, mesh, patch, standard, sat, smooth, vec } from '../art/shape.js'
import { onFloor } from './danger.js'
import { lid, cleanerScale } from '../play/cleaner.js'
const { cos, sin, PI } = Math
const black = 0x1d192c,
  red = 0xe62e25,
  brass = 0xf5c267,
  teal = 0x0ae6d9
function bodywork() {
  const d = sculpture()
  const plate = (rows, c) => d.coat(turned(rows, 64), c)
  plate(
    [
      [0.36, 0.033],
      [0.433, 0.047],
      [0.484, 0.068],
      [0.523, 0.104],
      [0.531, 0.143],
      [0.533, 0.332],
      [0.562, 0.353],
      [0.563, 0.365],
      [0.516, 0.41],
      [0.039, 0.411],
    ],
    black,
  )
  plate(
    [
      [0.55, 0.091],
      [0.569, 0.112],
      [0.569, 0.167],
      [0.557, 0.182],
      [0.54, 0.184],
    ],
    0x303443,
  )
  plate(
    [
      [0.542, 0.182],
      [0.555, 0.194],
      [0.558, 0.281],
      [0.548, 0.306],
      [0.527, 0.308],
    ],
    red,
  )
  plate(
    [
      [0.547, 0.308],
      [0.552, 0.328],
      [0.552, 0.349],
      [0.524, 0.353],
    ],
    brass,
  )
  plate(
    [
      [0.544, 0.36],
      [0.553, 0.371],
      [0.523, 0.407],
      [0.491, 0.426],
      [0.407, 0.432],
      [0, 0.432],
    ],
    0xe63724,
  )
  plate(
    [
      [0.462, 0.428],
      [0.451, 0.436],
      [0.032, 0.436],
      [0, 0.436],
    ],
    0xeeeeec,
  )
  for (let j = 0; j < 68; j++) {
    const a = (TAU * (j + 0.5)) / 68
    if (cos(a) > 0.041) continue
    const l = new T.BoxGeometry(0.012, 0.065, 0.037)
      .rotateY(a)
      .translate(0.549 * sin(a), 0.25, 0.549 * cos(a))
    d.coat(l, black)
  }
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 0.032
    d.coat(
      new T.BoxGeometry(0.017, 0.002, 0.078 + 0.035 * cos((i - 5) * 0.489)).translate(x, 0.436, -0.311),
      0x6a6771,
    )
  }
  for (let s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const a = s * (0.721 + i * 0.199)
      d.ball([0.517 * sin(a), 0.409, 0.517 * cos(a)], [0.016, 0.009, 0.016], brass, 8, 5)
    }
  }
  return d.combine()
}
function roller(parent, s) {
  const bracket = new Craft(parent, s * 0.447, 0.051, 0.341)
  bracket.put('coin', black, 0, 0.026, 0, 0.15, 0.06, 0.15)
  const d = sculpture()
  for (let j = 0; j < 3; j++) {
    const a = (j * TAU) / 3,
      forward = vec(sin(a), 0, cos(a)),
      out = vec(cos(a) * s, 0, -sin(a) * s)
    const at = (u, slip) => forward.clone().multiplyScalar(u).addScaledVector(out, slip).toArray()
    d.line([[0, 0.01, 0], at(0.057, 0), at(0.118, 0.019)], (t) => 0.033 - 0.012 * t, 0x535069, 7, 5)
    for (let i = -4; i <= 4; i++) {
      const v = i / 4
      const tip = at(0.245 + 0.019 * cos(i), 0.079 + v * 0.061)
      tip[1] = -0.047 + 0.007 * sin(i)
      d.line(
        [at(0.081, 0), at(0.143, 0.018 + 0.022 * v), tip],
        (t) => 0.01 - 0.006 * t,
        i % 2 ? 0xefe9dc : 0x9ca8af,
        7,
        4,
      )
    }
  }
  mesh(bracket.node, d.combine(), standard(0xffffff, { vertexColors: true }))
  return bracket.bake()
}

function catchment(scene) {
  const u = { age: { value: 0 }, spin: { value: 0 } }
  const pulse = onFloor(
    scene,
    `
   uniform float age;
   uniform float spin;
   void main(){
      float r=length(at);
      if(r>1.) discard;
      float a=atan(at.x,at.y);
      float p=a*6.+8.173*age+9.*r;
      float ring=smoothstep(.35,.987,r)*(1.-smoothstep(.97,.999,r));
      float spiral=pow(max(0.,cos(p)),7.)*(1.-r);
      float alpha=.197+.761*spin;
      float part=pow(max(0.,cos(20.*r+18.*age)),16.);
      gl_FragColor=vec4(.155,1.63,1.21,alpha*(ring*(.116+.389*part)+spiral*.743));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
   }`,
    u,
  )
  return (t, e, on) => {
    pulse.visible = !!(on && e.cleaning)
    if (!pulse.visible) return
    pulse.position.set(e.x, e.y + 0.056, e.z)
    pulse.scale.setScalar(e.whirl ? 5.788 : 3.04)
    u.age.value = t
    u.spin.value = smooth(e.whirl / 0.371)
  }
}
export function vacuum(scene) {
  const root = group(scene)
  mesh(
    root,
    asset('rotary sweeper', bodywork),
    standard(0xffffff, { vertexColors: true, metalness: 0.27, roughness: 0.279 }),
  )
  const b = new Craft(root)
  const locator = new Craft(root)
  locator.put('coin', black, 0, 0.474, 0, 0.223, 0.071, 0.223, 0, 'glaze')
  locator.put('coin', brass, 0, 0.511, 0, 0.201, 0.023, 0.201, 0, 'bronze')
  locator.put('coin', 0xff4732, 0, 0.533, 0, 0.157, 0.022, 0.157, 0, 'bulb')
  locator.bake()
  b.box(black, 0, 0.26, 0.54, 0.621, 0.162, 0.116, 0, 'glaze', 'cushion')
  b.put('hoop', 0xc7c8c0, 0, 0.434, 0, 0.743, 0.743, 0.074, [PI / 2, 0, 0], 'bronze')
  b.put('coin', black, 0, 0.439, 0.239, 0.108, 0.009, 0.108, 0, 'glaze')
  b.put('ring', teal, 0, 0.447, 0.239, 0.073, 0.073, 0.075, [PI / 2, 0, 0], 'bulb')
  b.bake()
  const redEyes = new Craft(root),
    glad = new Craft(root)
  for (const s of [-1, 1]) {
    redEyes.box(0xff3527, 0.13 * s, 0.264, 0.605, 0.183, 0.043, 0.018, [0, 0, s * 0.341], 'bulb')
    for (let i = -1; i <= 1; i++)
      glad.box(
        teal,
        0.129 * s + 0.05 * i,
        0.265 - 0.037 * i * i,
        0.605,
        0.087,
        0.033,
        0.018,
        [0, 0, -i * 0.768],
        'bulb',
      )
  }
  for (const [b, c] of [
    [redEyes, 0xff4630],
    [glad, teal],
  ]) {
    b.bake()
  }
  const brushes = [roller(root, -1), roller(root, 1)]
  const light = halo(root, 0, 0.574, 0, red, 0.643, 0.45)
  const shadow = softSpot(root, 1.461, 1.344, 0, lid / cleanerScale + 0.006, 0, 0.74)
  const effects = catchment(scene)
  function pose(t, e) {
    const on = !!e.taken
    locator.node.position.y = on ? -0.113 : -0.113 * smooth((e.rest ?? 0) * 2)
    redEyes.node.visible = !on
    glad.node.visible = on
    shadow.visible = !!e.cleaning
    brushes.forEach((v, j) => (v.rotation.y = (j ? 1 : -1) * (t * 9.585 + (e.mileage ?? 0) * 2.53)))
    const mat = light.material
    mat.color.setHex(on ? teal : red)
    mat.opacity = on ? 0 : e.rest > 0 ? 0.068 : 0.351 + 0.167 * sin(t * 16.481)
    light.scale.setScalar(0.446 + 0.286 * (e.whirl ?? 0))
  }
  return { root, pose, effects }
}
