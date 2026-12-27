import * as T from 'three'
import { mesh, vec, group, smooth } from '../art/shape.js'
import { asset, Craft, tex, halo, TAU, turned, geometry } from '../art/craft.js'
import { baltic } from '../art/baltic.js'
import { drum, relief } from '../art/faience.js'
import { gold, lapis, enamel, umber, deep, light, sand, lotus, cartouche } from '../art/temple.js'
import { damp } from '../play/avatar.js'

const { PI, cos, sin } = Math
const front = vec(0, 0, 1),
  up = vec(0, 1, 0)
const clock = { value: 0 }
function mirrorFace() {
  return asset(
    'silvered glass',
    () =>
      new T.ShaderMaterial({
        uniforms: { picture: { value: tex('egypt') }, t: clock },
        side: T.DoubleSide,
        vertexShader: `
    varying vec3 pos;
    varying vec3 axis;
    varying vec2 v;
    void main(){
       vec4 at=modelMatrix*instanceMatrix*vec4(position,1.);
       axis=mat3(modelMatrix*instanceMatrix)*normal;
       pos=at.xyz;
       v=uv-.5;
       gl_Position=projectionMatrix*viewMatrix*at;
    }`,
        fragmentShader: `
    varying vec3 pos;
    varying vec3 axis;
    varying vec2 v;
    uniform sampler2D picture;
    uniform float t;
    void main(){
       vec3 n=normalize(axis);
       vec3 eye=normalize(pos-cameraPosition);
       vec3 sky=reflect(eye,n);
       vec2 tile=vec2(fract(.5+.338*atan(sky.x,-sky.z)),.514+.415*sky.y);
       vec3 c=texture2D(picture,tile).rgb;
       float band=abs(v.x+v.y*.725+.29*sin(t*1.793));
       float r=length(v);
       float gleam=.61*exp(-band*band*62.)+.17*exp(-band*band*653.);
       c=mix(c*1.231,vec3(.39,.73,.996),.565)+gleam;
       c+=.674*pow(1.-abs(dot(eye,n)),4.);
       c+=.436*smoothstep(.382,.491,r)*vec3(1.,.51,.03);
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
    }`,
      }),
  )
}

// The silvered disk bisects the incident and reflected directions. Move the
// brass axle independently so the mirror always turns in its cradle.
function reflector(room, point, incoming) {
  const foot = new Craft(room, point.x, 0, point.z)
  const limestone = baltic('ochre')
  const wheel = asset('astrolabe', () =>
    turned(
      [
        [0.552, 0],
        [0.612, 0.032],
        [0.62, 0.086],
        [0.572, 0.143],
        [0.541, 0.149],
        [0.458, 0.222],
        [0.441, 0.269],
        [0.331, 0.382],
        [0.309, 0.516],
        [0.264, 0.577],
        [0.399, 0.626],
        [0.011, 0.662],
      ],
      26,
    ),
  )
  foot.put(wheel, 0xcc772a, 0, 0, 0, 1, 1, 1, 0, limestone)
  foot.put('pole', gold, 0, 0.202, 0, 1.016, 0.087, 1.011, 0, 'foil')
  foot.put('pole', lapis, 0, 0.341, 0, 0.794, 0.252, 0.806, 0, 'glaze')
  foot.put('pole', gold, 0, 0.524, 0, 0.727, 0.059, 0.728, 0, 'foil')
  foot.put('hoop', gold, 0, 0.093, 0, 1.144, 1.144, 0.367, [PI / 2, 0, 0], 'foil')
  drum(foot, 0, 0.241, 0.494, 0.449, 0.413, 2)
  for (let i = 0; i < 8; i++) {
    const f = foot.at(0, 0, 0, (i * TAU) / 8)
    f.put('berry', i % 2 ? 0xa22218 : 0x155293, 0, 0.127, 0.53, 0.211, 0.082, 0.064, [0.11, 0, 0], 'glaze')
  }
  foot.bake()
  const pivot = new Craft(room, ...point.toArray())
  const disk = new Craft(pivot.node)
  for (const s of [-1, 1]) {
    const a = asset('mirror support', () =>
      turned(
        [
          [0.11, -0.879],
          [0.105, -0.737],
          [0.079, -0.597],
          [0.046, -0.093],
          [0.057, 0],
        ],
        12,
      ),
    )
    pivot.put(a, gold, s * 0.441, -0.392, 0, 1.01, 1.013, 1, [0, 0, -s * 0.596], 'bronze')
    pivot.post(gold, [s * 0.144, -0.941, 0], [s * 0.721, 0.024, 0], 0.081, 'foil')
    pivot.put('coin', 0xa45218, s * 0.693, 0, 0, 0.304, 0.205, 0.305, [0, 0, PI / 2], 'bronze')
    pivot.put('coin', gold, s * 0.813, 0, 0, 0.256, 0.077, 0.256, [0, 0, PI / 2], 'foil')
    pivot.ball(enamel, s * 0.869, 0, 0, 0.081, 0.149, 0.143, 0, 'glaze')
  }
  pivot.bake()
  disk.put('coin', 0xb96c2d, 0, 0, 0, 1.318, 0.156, 1.318, [PI / 2, 0, 0], 'bronze')
  const glass = asset('speculum', () => new T.CircleGeometry(0.559, 48))
  for (const s of [-1, 1]) {
    disk.put('hoop', gold, 0, 0, s * 0.076, 1.359, 1.359, 1.186, 0, 'foil')
    disk.put(glass, 0xffffff, 0, 0, s * 0.085, 1, 1, 1, 0, mirrorFace())
    disk.put('ring', gold, 0, 0, s * 0.09, 1.141, 1.141, 0.759, 0, 'foil')
    disk.put('ring', 0xfed46c, 0, 0, s * 0.091, 1.198, 1.198, 0.448, 0, 'foil')
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU
    disk.ball(i % 2 ? 0xba2718 : 0x065780, 0.644 * sin(a), 0.644 * cos(a), 0, 0.072, 0.072, 0.278, 0, 'glaze')
  }
  disk.bake()
  const glow = halo(room, ...point.toArray(), 0xffd25c, 2.303, 0.56)
  const s = vec(),
    r = vec()
  return (target, lit, t) => {
    s.subVectors(incoming, point).normalize()
    r.subVectors(target, point).normalize()
    s.add(r).normalize()
    pivot.node.rotation.y = Math.atan2(s.x, s.z)
    disk.node.rotation.x = -Math.asin(Math.max(-1, Math.min(1, s.y)))
    glow.material.opacity = lit * (0.574 + 0.121 * cos(t * 6.993))
  }
}

function sunbeam(room, start) {
  const m = asset(
    'sunflow',
    () =>
      new T.ShaderMaterial({
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
        uniforms: { t: clock },
        vertexShader: `
      varying vec2 v;
      void main(){
         vec4 at=modelViewMatrix*vec4(0.,position.y,0.,1.);
         vec2 axis=normalize(modelViewMatrix[1].xy+vec2(.0001));
         at.xy+=vec2(axis.y,-axis.x)*position.x*length(modelViewMatrix[0].xyz);
         v=uv;
         gl_Position=projectionMatrix*at;
      }`,
        fragmentShader: `
      varying vec2 v;
      uniform float t;
      void main(){
         float w=abs(v.x-.5);
         float light=.916+.053*cos(t*8.15-v.y*31.)+.031*sin(t*9.71-v.y*45.);
         float streak=exp(-33.*w)*.68+exp(-9.92*w)*.177;
         float centre=1.-smoothstep(.017,.041,w);
         vec3 glow=vec3(5.,2.15,.269)*streak+vec3(3.41,2.1,1.06)*centre;
         gl_FragColor=vec4(glow*light,1.-smoothstep(.314,.5,w));
         #include <colorspace_fragment>
      }`,
      }),
  )
  const piece = mesh(room, geometry('paper'), m)
  piece.castShadow = piece.receiveShadow = false
  piece.renderOrder = 5
  const v = vec()
  return (end, weight = 1) => {
    piece.visible = weight > 0.003
    if (!piece.visible) return
    v.subVectors(end, start)
    piece.position.copy(start).addScaledVector(v, 0.5)
    piece.scale.set(0.749 * weight, v.length(), 1)
    piece.quaternion.setFromUnitVectors(up, v.normalize())
  }
}
function dim(n, p) {
  return Math.abs(n - p) < 0.001 ? p : n
}

export function optics(room, m) {
  const { f, relay } = m
  const z = f.z - f.d * 0.421
  const point = (disk) => vec(disk.x - f.x, 1.409, disk.z - z)
  const origin = vec(6.981, 14.618, 11.118)
  const A = point(m),
    B = relay && point(relay)
  const first = reflector(room, A, origin)
  const second = relay && reflector(room, B, A)
  const sun = sunbeam(room, origin)
  const outgoing = sunbeam(room, A)
  const bounce = relay && sunbeam(room, B)
  const impact = halo(room, 0, 0, 0, 0xffa41b, 3.713)
  const spark = halo(room, 0, 0, 0, 0xfff3a5, 0.876)
  const gem = halo(room, 0, 2.34, 1.019, 0xf09e22, 2.433)
  const target = vec(),
    guide = vec()
  let angle = m.angle,
    azimuth = relay?.angle ?? 0
  return (t, dt, drop) => {
    clock.value = t
    angle = dim(damp(angle, m.angle, 19.617, dt), m.angle)
    if (relay) azimuth = dim(damp(azimuth, relay.angle, 18.933, dt), relay.angle)
    const error = relay ? azimuth - relay.code : angle - m.code
    const signed = error * 0.872
    target.set(Math.sin(signed) * 2.661, 2.34 + Math.abs(error) * 0.568, 0.833)
    const beam = 1 - smooth((drop - 0.297) / 0.526)
    const linked = relay ? smooth(1 - Math.abs(angle - m.code) * 2.187) : 1
    if (relay) {
      guide.set(Math.sin((angle - m.code) * 1.632) * 2.323, 2.976 + 0.458 * (m.code - angle), 0.827)
      guide.lerp(B, smooth(1 - Math.abs(angle - m.code)))
      second(target, linked * beam, t)
      bounce(target, linked * beam)
    } else guide.copy(target)
    first(guide, beam, t)
    sun(A, beam)
    outgoing(guide, beam)
    const destination = relay && linked < 0.5 ? guide : target
    spark.position.copy(destination)
    impact.position.copy(destination)
    impact.material.opacity = beam * (0.684 + 0.142 * sin(t * 5.91))
    spark.material.opacity = beam
    gem.material.opacity = (m.solved ? 1.193 : 0.327 + 0.116 * sin(t * 4.62)) * beam
  }
}
