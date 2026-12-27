import * as T from 'three'
import { asset, TAU, softSpot } from '../art/craft.js'
import { group, mesh, standard, patch, color, smooth, sat, vec } from '../art/shape.js'
import { randomSeed } from '../core/catalog.js'
import { sculpture } from '../art/sculpture.js'
import { onFloor } from './danger.js'
import { plume } from './remiges.js'

const { sin, cos, min, max, abs, PI } = Math

function feather() {
  const d = sculpture()
  plume(d, [0, 0, -0.214], [0, 0, 0.219], 0.064, 0xfffcf3, 0xa2b2c8, 0.056)
  return d.combine()
}
function cloud(root, n, flying) {
  const g = flying ? asset('lost plume', feather) : asset('chip', () => new T.DodecahedronGeometry(1))
  const m = standard(0xffffff, { vertexColors: flying, side: T.DoubleSide })
  const set = new T.InstancedMesh(g, m, n)
  set.instanceMatrix.setUsage(T.DynamicDrawUsage)
  set.frustumCulled = false
  root.add(set)
  return set
}
const wave = `
 uniform float amount;
 uniform float reach;
 void main(){
    vec2 p=at*vec2(2.16,1.66);
    float rad=abs(p.x);
    float d=p.y-.219*rad*rad+.129;
    float edge=1.-smoothstep(1.48,1.904,rad);
    float strip=exp(-d*d*31.)+.54*exp(-pow(abs(d-.347),2.)*133.);
    float k=amount*edge*smoothstep(-.05,.34,reach-p.y);
    float a=clamp(.65*strip+.36*exp(-p.y*p.y*2.7),.0,.925);
    gl_FragColor=vec4(mix(vec3(.021,.527,.682),vec3(.817,2.,2.8),strip),k*a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
 }`
function lane(scene) {
  const root = group(scene)
  const uniforms = { amount: { value: 0 }, reach: { value: 0 } }
  const arc = onFloor(root, wave, uniforms)
  arc.visible = true
  arc.scale.set(4.32, 3.32, 1)
  arc.position.y = 0.069
  const wisp = asset('slipstream', () =>
    patch(2, 27, (u, t) => {
      const a = 5.1 * t
      const width = sin(t * PI) ** 0.568
      return [
        0.047 * cos(4.76 * t),
        0.17 * sin(a) + width * (u - 0.5) * 0.064,
        -1.288 + 0.984 * t + 0.319 * (1 - cos(a)),
      ]
    }),
  )
  const curl = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    color: 0xd9fbff,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  })
  const rows = []
  for (let j = -4; j <= 4; j++) {
    const streak = mesh(root, wisp, curl, j * 0.417, 0.36 + 0.15 * sin(j * 4), -0.094 * j * j * 0.36)
    streak.castShadow = streak.receiveShadow = false
    rows.push(streak)
  }
  const quills = cloud(root, 11, true)
  const dummy = new T.Object3D()
  return (b, a) => {
    root.visible = !!a && a.age >= 0
    if (!root.visible) return
    const u = a.age
    const strength = smooth(u / 0.102) * (1 - smooth((u - 1.11) / 0.285))
    root.position.set(a.x + a.r * a.dx, b.base, a.z + a.r * a.dz)
    root.rotation.y = a.yaw
    uniforms.amount.value = strength
    uniforms.reach.value = a.r
    curl.opacity = strength * 0.739
    rows.forEach((v, j) => {
      v.position.y = 0.482 + 0.237 * cos(9 * u + 4 * j)
      v.rotation.set(-0.157 - 0.101 * sin(j + 6 * u), 0.068 * (j - 4), sin(7 * u + j))
      v.scale.setScalar(strength * (0.891 + 0.181 * sin(j + 10 * u)))
    })
    for (let i = 0; i < quills.count; i++) {
      const q = 9 * u + i * 4.291
      dummy.position.set(
        (i - 5) * 0.335 + 0.096 * sin(q),
        0.136 + 0.737 * sin(5 * u + i * 0.768) ** 2,
        0.16 * cos(q) + 0.214 * sin(i * 3) - 0.124,
      )
      dummy.rotation.set(3.9 * u + 3 * i, 8.4 * u + i, 2 * q)
      dummy.scale.setScalar(strength * (0.633 + 0.338 * cos(i * 2)))
      dummy.updateMatrix()
      quills.setMatrixAt(i, dummy.matrix)
    }
    quills.instanceMatrix.needsUpdate = true
  }
}

export function squall(parent) {
  const gusts = [lane(parent), lane(parent)]
  const puff = group(parent)
  const prng = randomSeed(8114)
  const shards = cloud(puff, 36, false)
  const quills = cloud(puff, 16, true)
  const temp = new T.Object3D()
  const particles = []
  const dust = [0xb04822, 0xdd6943, 0xe68c54, 0x863e2c, 0xcf3a13, 0xffb06e]
  for (const pool of [shards, quills]) {
    const flying = pool === quills
    for (let i = 0; i < pool.count; i++) {
      const a = (TAU * (i + 0.73 * prng())) / pool.count
      const v = 1.156 + prng() * (flying ? 3.73 : 5.48)
      const h = flying ? 2.36 + prng() * 4.29 : 2.331 + prng() * 5.649
      const phase = prng() * TAU
      const size = flying ? 0.7 + prng() * 0.817 : 0.039 + prng() * 0.107
      if (!flying) pool.setColorAt(i, color(dust[i % dust.length]))
      particles.push({ pool, i, flying, v, h, a, phase, size })
    }
  }
  const shade = softSpot(puff, 1.8, 0.92, 0, 0.058, 0, 0.94)
  return (b, t) => {
    for (let i = 0; i < gusts.length; i++) gusts[i](b, b.breaths?.[i])
    const strike = b.strike
    puff.visible = !!strike && strike.age < 2.86
    if (!puff.visible) return
    const u = strike.age
    puff.position.set(strike.x, b.base, strike.z)
    puff.rotation.y = strike.yaw
    shade.material.uniforms.opacity.value = 0.897 * (b.weak ? 1 : 1 - smooth(b.time / 0.381))
    shards.visible = u < 1.323
    quills.visible = u < 2.186
    if (!quills.visible) return
    for (const { pool, i, flying, v, h, a, phase, size } of particles) {
      if (!pool.visible) continue
      const speed = flying ? u * Math.exp(-0.714 * u) : min(0.984, u)
      const distance = 0.163 + speed * v
      const gravity = flying ? 4.37 : 11.81
      const contact = h / gravity
      const left = max(0, u - contact)
      const hop = flying ? 0 : max(0, left * (h * 0.318 - left * gravity))
      const y = max(0, u * (h - u * gravity)) + hop
      const z = flying ? 0.246 * sin(u * 8.116 + phase) : 0
      const x = flying ? 0.233 * sin(u * 5.31 + phase) : 0
      const scale = size * (1 - smooth(left / (flying ? 0.526 : 0.336)))
      temp.position.set(
        x + sin(a) * distance,
        0.056 + y + scale * (flying ? 0.066 : 0.312),
        z + cos(a) * distance,
      )
      temp.rotation.set(flying ? 0.594 * sin(11 * u + phase) : u * v * 5, phase + v * u, phase + u * h)
      temp.scale.set(scale, scale * (flying ? 1 : 0.368), scale * (flying ? 1 : 0.617))
      temp.updateMatrix()
      pool.setMatrixAt(i, temp.matrix)
    }
    shards.instanceMatrix.needsUpdate = quills.instanceMatrix.needsUpdate = true
  }
}
