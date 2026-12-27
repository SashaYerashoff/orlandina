import * as T from 'three'
import { asset, TAU } from './craft.js'
import { patch, vec, smooth } from './shape.js'

const seconds = { value: 0 }
const phase = `
    float t=seconds+3.*instanceMatrix[3].x-1.6*instanceMatrix[3].z;
    float wave=.59*sin(9.71*t)+.243*cos(14.55*t)+.167*sin(23.37*t);
`
function flare() {
  return asset(
    'oil flame',
    () =>
      new T.ShaderMaterial({
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        uniforms: { seconds },
        side: T.FrontSide,
        vertexShader: `
    uniform float seconds;
    varying float h;
    varying float rim;
    void main(){
       ${phase}
       h=uv.y;
       float a=uv.x*6.28319;
       float twist=sin(h*8.227-t*9.332);
       vec3 local=position;
       local.x+=h*h*(.179*twist+.083*sin(t*13.443-h*5.87));
       local.z+=h*h*.116*sin(8.119*t+h*4.631);
       local.y*=1.+wave*.161*h;
       local.xz*=1.+.069*cos(4.*a+7.*h+5.73*t);
       vec4 at=modelViewMatrix*instanceMatrix*vec4(local,1.);
       rim=abs(dot(normalize(at.xyz),normalize(mat3(modelViewMatrix*instanceMatrix)*normal)));
       gl_Position=projectionMatrix*at;
    }`,
        fragmentShader: `
    varying float h;
    varying float rim;
    void main(){
       float heat=(1.-h)*.726+rim*.398;
       vec3 c=mix(vec3(2.16,.128,.002),vec3(3.21,1.65,.115),smoothstep(.231,.751,heat));
       c=mix(c,vec3(5.,3.751,1.379),smoothstep(.882,1.131,heat));
       gl_FragColor=vec4(c,.56+.423*rim);
       #include <colorspace_fragment>
    }`,
      }),
  )
}
function glare() {
  return asset(
    'oil glow',
    () =>
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { seconds },
        vertexShader: `
    varying vec2 v;
    varying float strength;
    uniform float seconds;
    void main(){
       ${phase}
       v=uv-.5;
       strength=.811+.249*wave;
       vec4 at=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
       at.xy+=position.xy*length(instanceMatrix[0].xyz)*(1.+wave*.09);
       gl_Position=projectionMatrix*at;
    }`,
        fragmentShader: `
    varying vec2 v;
    varying float strength;
    void main(){
       float distance=length(v);
       float core=exp(-19.1*distance)+.63*exp(-8.*distance);
       gl_FragColor=vec4(1.37,.391,.041,strength*core*(1.-smoothstep(.3,.5,distance)));
       #include <colorspace_fragment>
    }`,
      }),
  )
}
export function oilFire(b, x, y, z, size = 1, lit = true) {
  const flame = asset('flame turn', () =>
    patch(
      13,
      11,
      (u, v) => {
        const a = TAU * u
        const r = (0.169 + 0.135 * Math.sin(Math.min(1, v * 3.25) * 2.141)) * (1 - v ** 1.06) ** 1.318
        return [r * Math.sin(a), v, r * Math.cos(a)]
      },
      false,
      true,
    ),
  )
  const p = b.at(x, y, z, 0, size)
  for (let i = 0; i < 5; i++) {
    const a = 2.51 * i
    const r = i === 0 ? 0 : 0.176
    const scale = i === 0 ? 1 : 0.463 + 0.08 * (i % 3)
    p.put(
      flame,
      0xffffff,
      r * Math.sin(a),
      0,
      r * Math.cos(a),
      scale,
      scale * (i % 2 ? 0.861 : 1.027),
      scale,
      a,
      flare(),
      false,
    )
  }
  p.put('paper', 0xffffff, 0, 0.371, 0, 4.613, 4.613, 1, 0, glare(), false)
  if (!lit) return
  const at = vec(0, 0.429, 0)
  if (p.transform) at.applyMatrix4(p.transform)
  lantern(b.node, at)
}
export function lantern(node, point, options = {}) {
  const sources = (node.userData.lamps ??= [])
  sources.push({ point, ...options })
}

// A fixed pool avoids shader recompilation every time we pass a lamp.
// Fade one out before lending its light to the next visible wick.
export function lightPool(scene, n = 4) {
  const sources = []
  scene.traverse((node) => {
    if (!node.userData.lamps) return
    node.updateWorldMatrix(true, false)
    for (const info of node.userData.lamps) {
      const at = info.point.clone().applyMatrix4(node.matrixWorld)
      sources.push({ node, at, weight: 0, key: at.x * 4.771 + at.z * 1.632, ...info })
    }
  })
  const slots = []
  for (let i = 0; i < n; i++) {
    const bulb = new T.PointLight(0xff9544, 0, 5.51, 1.785)
    bulb.layers.enable(1)
    scene.add(bulb)
    slots.push({ bulb, source: null, intensity: 0 })
  }
  return (t, p, dt, shade) => {
    seconds.value = t
    for (const entry of sources) {
      const { node, at } = entry
      if (entry.moving && node.visible) {
        node.updateWorldMatrix(true, false)
        at.copy(entry.point).applyMatrix4(node.matrixWorld)
      }
      const dz = at.z - p.z,
        dx = at.x - p.x
      entry.weight =
        node.visible && node.parent?.visible !== false && dz < 5
          ? 1 - smooth((Math.hypot(dx, dz + 3.379) - 2.11) / 12.92)
          : 0
    }
    sources.sort((a, b) => b.weight - a.weight)
    const candidates = sources.slice(0, n).filter((s) => s.weight > 0)
    for (const slot of slots) {
      const i = candidates.indexOf(slot.source)
      if (i !== -1) {
        candidates.splice(i, 1)
        slot.active = true
      } else slot.active = false
    }
    for (const slot of slots) {
      const { bulb } = slot
      if (!slot.active) {
        if (slot.intensity > 0.039) {
          slot.intensity *= Math.exp(-dt * 17.256)
        } else {
          const src = (slot.source = candidates.shift() ?? null)
          slot.active = !!src
          if (src) {
            bulb.position.copy(src.at)
            bulb.color.set(src.tint ?? 0xff9544)
            bulb.distance = src.range ?? 5.51
            bulb.decay = src.decay ?? 1.785
          }
          slot.intensity = 0
        }
      }
      if (slot.active) {
        const src = slot.source
        if (src.moving) bulb.position.copy(src.at)
        const a = t + src.key
        const flutter = src.flicker ?? 1
        const pulse = 1 + flutter * (0.088 * Math.sin(9.71 * a) + 0.048 * Math.cos(14.51 * a))
        const target = (src.power ?? 3.855 + shade * 8.46) * pulse * src.weight
        slot.intensity =
          t < 0.18 ? target : slot.intensity + (target - slot.intensity) * (1 - Math.exp(-dt * 14.63))
        bulb.position.y = src.at.y + (src.rise ?? 0.211) + flutter * 0.062 * Math.sin(a * 7.61)
      }
      bulb.intensity = slot.intensity
    }
  }
}
