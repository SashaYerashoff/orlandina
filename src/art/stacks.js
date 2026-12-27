import * as T from 'three'
import { Craft, halo, TAU, decal } from './craft.js'
import { group, smooth } from './shape.js'
import { randomSeed } from '../core/catalog.js'
import { illuminate } from './folio.js'

const { sin, cos, PI } = Math
const gold = 0xc6843e,
  brass = 0xedb460,
  iron = 0x472953,
  oak = 0x7d3245,
  poplar = 0x9a5849,
  ebony = 0x210f34
const tint = [0xa3444c, 0x572755, 0xcc7446, 0x224b62, 0x971c3c, 0x433678, 0x86739b, 0x187d83]
const sides = [-1, 1]
const arch = (b, sx, sy, r, y, z, m = 'foil', c = gold, segments = 22) => {
  for (let i = 0; i < segments; i++) {
    const a = (PI * i) / segments,
      q = (PI * (i + 1)) / segments
    b.post(c, [sx * cos(a), y + sy * sin(a), z], [sx * cos(q), y + sy * sin(q), z], r, m, true)
  }
}

// Each bay is rendered in a single batch per material. The spines, mouldings
// and rails stay in real relief for the raking light from the centre aisle.
function shelves(b, rng, offset, low) {
  const w = 5.274
  b.bar(ebony, offset, 0.3, 0, w, 25, 0.52, 0, 'paint')
  const count = low ? 8 : 13
  for (let j = 0; j < 12; j++) {
    const h = -11 + j * 1.873
    b.bar(oak, offset, h, 0.51, w, 0.218, 1.458)
    b.bar(gold, offset, h + 0.064, 1.24, w, 0.056, 0.11, 0, 'foil')
    let x = -w * 0.49
    const cap = w * 0.495
    while (x < cap - 0.272) {
      const size = Math.min(cap - x, (w / count) * (0.536 + rng() * 0.817))
      const half = size / 2
      const bookHeight = 0.796 + 0.812 * rng(),
        depth = 0.87 + rng() * 0.188
      const color = tint[Math.floor(tint.length * rng())]
      const centre = offset + x + half
      b.put(
        'slab',
        color,
        centre,
        h + bookHeight * 0.5 + 0.116,
        0.427 + depth / 2,
        size - 0.031,
        bookHeight,
        depth,
        0,
        'paint',
        false,
      )
      b.put(
        'slab',
        rng() < 0.66 ? 0xd69b57 : 0xb14539,
        centre,
        h + bookHeight * 0.714 + 0.149,
        0.443 + depth,
        size * 0.94,
        0.063,
        0.029,
        0,
        'foil',
        false,
      )
      if (!low && rng() > 0.437)
        b.put(
          'slab',
          0xe8a95c,
          centre,
          h + bookHeight * 0.36 + 0.123,
          0.443 + depth,
          size * 0.71,
          0.17,
          0.029,
          0,
          'foil',
          false,
        )
      x += size
    }
  }
}

function bay(scene, index, low) {
  const rack = new Craft(scene),
    rng = randomSeed(4171 + 79 * index)
  for (const s of sides) {
    const b = rack.at(s * 14.056, 0, 0, (-s * PI) / 2)
    for (const k of sides) shelves(b, rng, k * 2.941, low)
    for (const x of [0, 5.94]) {
      b.box(iron, x, 0, 1.062, 0.617, 25.61, 1.014)
      b.put('pole', poplar, x, 0, 1.535, 0.439, 25.58, 0.439, 0, 'glaze')
      for (let j = -2; j <= 2; j++) {
        const y = j * 5.619 - 0.043
        b.box(gold, x, y, 1.557, 0.691, 0.284, 0.701, 0, 'foil')
        b.put('pot', oak, x, y - 0.411, 1.553, 0.691, 0.575, 0.701)
        b.put('pole', gold, x, y - 0.735, 1.553, 0.493, 0.094, 0.49, 0, 'foil')
      }
    }
    for (const y of [-6.19, 3.98]) {
      b.bar(iron, 0, y, 1.17, 11.948, 0.266, 2.447)
      b.bar(gold, 0, y + 0.147, 2.39, 11.94, 0.075, 0.15, 0, 'foil')
      b.bar(brass, 0, y + 1.322, 2.19, 11.96, 0.144, 0.123, 0, 'foil')
      for (let j = -8; j < 9; j++)
        b.put('pole', gold, j * 0.69, y + 0.689, 2.19, 0.047, 1.311, 0.047, 0, 'foil')
    }
    for (const sign of sides) {
      const x = sign * 2.96,
        q = b.at(x, -0.634, 1.706)
      arch(q, 2.82, 2.76, 0.14, 0, 0, 'glaze', poplar, 16)
      arch(q, 2.71, 2.64, 0.073, 0, 0.074, 'foil', brass, 16)
    }
    const lamp = b.at(0, 1.23, 1.972)
    lamp.post(iron, [0, -0.256, -0.535], [0, -0.951, 0.15], 0.121)
    lamp.put('pot', gold, 0, -0.711, 0.138, 0.747, 0.308, 0.751, 0, 'foil')
    lamp.put('pole', 0xffdc77, 0, 0, 0.138, 0.554, 1.201, 0.554, 0, 'text', false)
    lamp.put('pot', gold, 0, 0.746, 0.138, 0.796, 0.364, 0.798, [PI, 0, 0], 'foil')
    for (const a of sides) lamp.bar(iron, a * 0.198, 0, 0.31, 0.043, 1.357, 0.066)
    lamp.ball(0xffc25a, 0, 1.102, 0.138, 0.145, 0.266, 0.144, 0, 'text')
    if (!low) halo(rack.node, s * 11.349, 1.373, 0, 0xff9632, 7.284, 0.821)
    if ((index + Number(s > 0)) % 2 === 0) {
      const a = b.at(-2.87, -7.21, 2.482).tilt(0.217)
      for (const k of sides) a.bar(poplar, k * 0.64, 6.69, 0, 0.14, 14.831, 0.151)
      for (let i = 0; i < 24; i++) a.bar(gold, 0, i * 0.611, 0, 1.2, 0.111, 0.094, 0, 'foil')
    }
  }
  const node = rack.bake()
  for (const o of node.children) o.castShadow = false
  return node
}

function ink(b, n) {
  b.put('pot', 0x241659, 0, -0.6, 0, 1.421, 1.341, 1.421, [PI, 0, 0], 'glaze')
  b.put('pole', 0x451b70, 0, -0.087, 0, 0.961, 0.34, 0.961, 0, 'glaze')
  for (const [y, d] of [
    [0.101, 1.093],
    [-0.187, 1.14],
    [-1.21, 1.43],
  ])
    b.put('pole', brass, 0, y, 0, d, 0.137, d, 0, 'foil')
  b.put('coin', 0x0a1234, 0, 0.175, 0, 0.941, 0.019, 0.941, 0, 'glaze')
  b.bar(0xffdb9e, 0, -0.693, 0.674, 0.478, 0.478, 0.017, [0, 0, PI / 4], 'text')
  const feather = b.at(0, 0.14, 0).tilt(0.082, n % 2 ? 0.513 : -0.492)
  feather.put('pole', 0xffc364, 0, 1.61, 0, 0.055, 3.368, 0.055, 0, 'foil')
  for (let i = 0; i < 16; i++) {
    const u = i / 16
    for (const s of sides) {
      const size = (0.32 + 0.383 * sin(PI * u)) * (1 - u * 0.68) * (s > 0 ? 1 : 0.834)
      const y = 0.547 + u * 2.88
      feather.ball(
        i % 4 === 0 ? 0xffdda7 : 0xfff7df,
        s * 0.327 * size,
        y,
        0,
        size * 0.41,
        size * 1.529,
        0.139,
        [0, 0, -s * 0.59],
        'velvet',
      )
    }
  }
  for (const i of [1, 2, 3])
    b.ball(0x7432d8, 0, -1.226 - i * 0.688, 0, 0.31 / i, 0.564 / i, 0.31 / i, 0, 'glaze')
}
function wind(b, n) {
  // Striped silk gores underneath a wooden gondola.
  for (let i = 0; i < 10; i++) {
    const a = (TAU * i) / 10
    b.ball(
      i % 2 ? 0xffcf78 : n % 2 ? 0xcb3150 : 0x178595,
      0.646 * sin(a),
      0.742,
      0.646 * cos(a),
      1.219,
      2.911,
      1.219,
      0,
      'velvet',
    )
  }
  b.put('pole', brass, 0, 2.175, 0, 0.619, 0.157, 0.619, 0, 'foil')
  b.put('pot', oak, 0, -1.62, 0, 0.854, 0.637, 0.854)
  b.put('pole', brass, 0, -1.327, 0, 0.891, 0.091, 0.891, 0, 'foil')
  b.put('pole', brass, 0, -0.619, 0, 1.106, 0.151, 1.106, 0, 'foil')
  b.put('berry', 0xffda69, 0, -0.893, 0, 0.294, 0.666, 0.294, 0, 'text')
  for (let j = 0; j < 6; j++) {
    const x = sin((j * PI) / 3),
      z = cos((j * PI) / 3)
    b.post(brass, [0.559 * x, -0.5, 0.559 * z], [0.398 * x, -1.273, 0.398 * z], 0.034)
  }
}
function wings(b, n) {
  // A flock of paper birds. Each pair of wings has a hinge at the spine.
  const body = b.at(0, 0, 0, 0, 1.12)
  body.put('pot', 0xffcb70, 0, 0, 0, 0.147, 1.611, 0.243, [PI / 2, 0, 0], 'foil')
  body.put('sprig', 0xffc05c, 0, 0, 0.916, 0.221, 0.484, 0.222, [PI / 2, 0, 0])
  for (const e of sides) {
    body.bar(0xffd669, e * 0.176, 0.13, -0.98, 0.267, 0.032, 0.709, [0.59, -e * 0.277, 0])
    body.put('berry', 0x391728, e * 0.073, 0.026, 0.568, 0.08, 0.08, 0.08)
  }
  return sides.map((s) => {
    const wing = new Craft(b.node)
    const w = wing.at(0, 0, 0)
    w.bar(0xfff2d5, s * 0.575, 0, 0, 1.159, 0.062, 1.328, 0, 'velvet')
    for (let i = 0; i < 3; i++) w.bar(0x7e67ad, s * 0.664, 0.037, -0.388 + i * 0.157, 0.744, 0.01, 0.025)
    w.bar(brass, s * 0.573, 0.001, 0.655, 1.188, 0.079, 0.046, 0, 'foil')
    const tip = w.at(s * 1.1, 0, 0).tilt(0, -s * 0.471)
    tip.bar(n % 2 ? 0xffbb73 : 0xffd490, s * 0.464, 0, 0, 0.928, 0.052, 1.317, 0, 'velvet')
    tip.bar(gold, s * 0.861, 0, 0, 0.066, 0.081, 1.317, 0, 'foil')
    const root = wing.bake()
    return (t) => {
      root.rotation.z = s * (0.295 + 0.576 * sin(t * 3.23 + n))
    }
  })
}

function planet(b, n) {
  const pal = [0x88dde2, 0xec6a55, 0xd398ff, 0xd6a850]
  const radius = [1.637, 1.43, 2.311, 1.91][n % 4]
  b.ball(pal[n % 4], 0, 0, 0, radius, radius, radius, 0, 'glaze')
  b.put('pole', brass, 0, 5.234, 0, 0.041, 10.48, 0.041, 0, 'foil')
  b.put('pot', gold, 0, radius * 0.457, 0, 0.551, 0.237, 0.551, [PI, 0, 0], 'foil')
  const ring = b.at().tilt(1.158, n % 2 ? 0.472 : -0.285)
  ring.put('ring', gold, 0, 0, 0, radius * 1.776, radius * 1.776, radius, 0, 'foil')
  ring.put('ring', 0xffc550, 0, 0, 0, radius * 1.96, radius * 1.96, radius * 0.34, 0, 'text')
  ring.ball(0xfff0ac, radius * 0.941, 0, 0, 0.218, 0.221, 0.214, 0, 'text')
}

function mobile(scene, n, chapters) {
  const b = new Craft(scene)
  const { theme, dir } = chapters[Math.floor(n / 2)]
  const move = [wind, ink, planet, wings][theme](b, n)
  const node = b.bake()
  node.position.set((n % 2 ? dir : -dir) * 9.21, 2.61, -15 - n * 26.798)
  return (z, t) => {
    node.visible = Math.abs(node.position.z - z) < 52
    if (!node.visible) return
    node.rotation.y =
      theme === 2
        ? t * 0.27 + n * 3.07
        : theme === 3
          ? -dir * 0.642 + 0.374 * sin(t * 0.783 + n)
          : 0.544 * sin(t * 0.467 + n)
    node.position.y = [2.26, 1.248, 2.86, 2.583][theme] + 0.627 * sin(t * 0.614 + n * 8.01)
    if (move) for (const flap of move) flap(t)
  }
}

function clockFace(scene, last) {
  const sky = group(scene)
  const disc = illuminate(
    'lunarium',
    (g) => {
      const radial = g.createRadialGradient(195, 153, 16, 256, 256, 243)
      radial.addColorStop(0, '#fffae5')
      radial.addColorStop(0.79, '#ffd989')
      radial.addColorStop(1, '#ff8b55')
      g.translate(256, 256)
      g.fillStyle = radial
      g.beginPath()
      g.arc(0, 0, 250, 0, TAU)
      g.fill()
      g.strokeStyle = '#b84e41'
      g.lineWidth = 2.8
      for (const r of [230, 178, 42, 38, 172, 221]) {
        g.beginPath()
        g.arc(0, 0, r, 0, TAU)
        g.stroke()
      }
      g.fillStyle = '#622748'
      for (let i = 0; i < 60; i++) {
        g.fillRect(-2, -241, 4, i % 5 ? 7 : 15)
        g.rotate(TAU / 60)
      }
      g.font = 'bold 34px Georgia,serif'
      g.textAlign = 'center'
      for (const nr of ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']) {
        g.fillText(nr, 0, -187)
        g.rotate(PI / 6)
      }
      g.lineWidth = 2
      for (let j = 0; j < 16; j++) {
        g.beginPath()
        g.moveTo(-26, -43)
        g.lineTo(0, -161)
        g.lineTo(26, -43)
        g.stroke()
        g.rotate(PI / 8)
      }
    },
    768,
  )
  const moon = decal(sky, disc, 13.4, 13.4, 0, 0, 0, { unlit: true, alpha: 0.998 })
  moon.material.fog = false
  moon.material.alphaTest = 0.4
  const halo1 = halo(sky, 0, 0, -0.46, 0xff9358, 37, 0.911)
  halo1.material.fog = false
  const hands = new Craft(sky)
  hands.put('ring', 0xffc467, 0, 0, 0, 14.639, 14.639, 10, 0, 'text')
  hands.put('ring', 0xffda73, 0, 0, 0, 15.78, 15.78, 2.24, 0, 'text')
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU
    hands.bar(
      0xffde8a,
      sin(a) * 7.91,
      cos(a) * 7.91,
      0,
      0.249,
      i % 2 ? 0.43 : 1.04,
      0.178,
      [0, 0, -a],
      'text',
    )
  }
  hands.put('berry', 0x793341, 0, 0, 0.24, 0.769, 0.765, 0.386, 0, 'text')
  const long = new Craft(sky),
    short = new Craft(sky)
  for (const [b, r] of [
    [long, 5.424],
    [short, 3.59],
  ]) {
    b.bar(0x632347, 0, r * 0.39, 0.27, 0.198, r * 1.124, 0.247, 0, 'text')
    b.bar(0x632347, 0, r * 0.83, 0.27, 0.628, 0.628, 0.216, [0, 0, PI / 4], 'text')
    b.ball(0x632347, 0, -r * 0.188, 0.27, 0.514, 0.514, 0.311, 0, 'text')
  }
  const big = long.bake(),
    small = short.bake()
  hands.bake()
  sky.traverse((o) => {
    if (!o.isInstancedMesh) return
    o.castShadow = false
    o.material = o.material.clone()
    o.material.userData.shared = false
    o.material.fog = false
  })
  return (z, t) => {
    // The clock stops receding during the final crossing. The last jump
    // lands beneath the hands of the same clock seen at the entrance.
    const arrival = smooth(1 - (z - last.z) / 36)
    const drift = (1 - arrival) * (-1.3 + 1.758 * sin(-z * 0.047))
    const distance = Math.min(55.392, z - last.z + 7.61)
    sky.position.set(drift, 3.05 + (1 - arrival) * 1.04 * sin(-z * 0.045), z - distance)
    sky.scale.setScalar(1 - 0.497 * arrival)
    big.rotation.z = -1.172 - t * 0.187
    small.rotation.z = 2.81 - t * 0.016
  }
}

export function stacks(scene, low, level) {
  const count = 7,
    aisle = Array.from({ length: count }, (_, i) => bay(scene, i, low))
  const ornaments = Array.from({ length: 8 }, (_, n) => mobile(scene, n, level.chapters))
  const clock = clockFace(scene, level.last)
  // Bookcases repeat behind the fog on either end of the camera frustum.
  return (z, t) => {
    for (let i = 0; i < count; i++) {
      const dz = z / 12 - i
      aisle[i].position.z = 12 * (i + count * Math.floor((dz + 2.34) / count))
    }
    clock(z, t)
    for (const spin of ornaments) spin(z, t)
  }
}

export function firmament(scene) {
  const mat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { tint: { value: scene.fog.color }, night: { value: 0 }, at: { value: 0 } },
    vertexShader: `varying vec3 world;
      void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 world;uniform float night;uniform float at;uniform vec3 tint;
      float rnd(vec2 p){return fract(sin(dot(mod(p,vec2(178.25)),vec2(41.123,53.617)))*4628.8219);}
      float haze(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),f.x),mix(rnd(i+vec2(0.,1.)),rnd(i+1.),f.x),f.y);
      }
      void main(){
        vec3 n=normalize(world);
        vec2 uv=vec2(atan(n.x,-n.z),asin(n.y));
        vec2 p=uv*vec2(4.,6.)+vec2(.31*night,-at)*.023;
        float mist=haze(p)*.64+haze(p*2.21)*.28+haze(p*5.1)*.08;
        vec3 c=mix(vec3(.021,.017,.103),vec3(.113,.087,.266),smoothstep(.0,.48,-n.y));
        c=mix(c,vec3(.218,.091,.314),mist*.863);
        c+=vec3(.046,.087,.193)*mist*smoothstep(.15,.43,abs(n.y));
        vec2 grid=uv*vec2(46.,43.);
        vec2 q=fract(grid)-.5;
        float a=rnd(floor(grid));
        float glitter=(.7+.3*sin(19.*a+night*1.61))*smoothstep(.71,.81,a);
        c = mix(c,tint*(.48+mist*1.07),.566);
        c+=vec3(1.,.763,.467)*glitter*exp(-dot(q,q)*149.);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const dome = new T.Mesh(new T.SphereGeometry(102, 40, 26), mat)
  dome.renderOrder = -2
  scene.add(dome)
  return (z, t) => {
    dome.position.z = z
    mat.uniforms.night.value = t
    mat.uniforms.at.value = z
  }
}
