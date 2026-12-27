import * as T from 'three'
import { asset } from './craft.js'
import { vec, color } from './shape.js'
import { randomSeed } from '../core/catalog.js'

const { min, max, sin, cos } = Math
function clouds() {
  return asset('lacy steam', () => {
    const rng = randomSeed(48226)
    const n = 128
    const data = new Uint8Array(n * n)
    for (let i = 0; i < data.length; i++) data[i] = rng() * 255
    const texture = new T.DataTexture(data, n, n, T.RedFormat)
    texture.magFilter = T.LinearFilter
    texture.minFilter = T.LinearMipMapLinearFilter
    texture.generateMipmaps = true
    texture.wrapS = texture.wrapT = T.RepeatWrapping
    texture.needsUpdate = true
    return texture
  })
}
const origin = vec(),
  toward = vec(),
  spin = vec()

// A ring of transient cloudlets. Each travels with the motion of the
// source at birth, then loses momentum to the surrounding air and thins.
export class Vapour {
  constructor(parent, capacity = 286) {
    const geometry = new T.InstancedBufferGeometry()
    const plate = new T.PlaneGeometry(1, 1)
    geometry.index = plate.index
    geometry.setAttribute('position', plate.attributes.position)
    geometry.setAttribute('uv', plate.attributes.uv)
    const buffer = (name, n) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(capacity * n), n)
      a.setUsage(T.DynamicDrawUsage)
      geometry.setAttribute(name, a)
      return a
    }
    this.from = buffer('source', 4)
    this.speed = buffer('jet', 4)
    this.sizes = buffer('profile', 4)
    this.rgb = buffer('tint', 3)
    const uniforms = (this.uniforms = { time: { value: 0 }, mist: { value: clouds() } })
    const mat = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
         attribute vec4 source;
         attribute vec4 jet;
         attribute vec4 profile;
         attribute vec3 tint;
         varying vec4 wisp;
         varying vec3 v;
         uniform float time;
         void main(){
            float t=time-source.w;
            float age=clamp(t/jet.w,0.,1.);
            if(age>=1.||age<=.0){
               gl_Position=vec4(2.,2.,2.,1.);
               return;
            }
            float seed=source.x*11.+source.z*3.1+source.w*21.53;
            float travel=(1.-exp(-3.963*t))*.2523;
            vec3 centre=source.xyz+jet.xyz*travel;
            centre.y+=profile.w*t*(.731+.269*age);
            centre.xz+=t*vec2(.244,.093)*(.458+.541*sin(seed+source.y*8.46));
            vec4 p=modelViewMatrix*vec4(centre,1.);
            float angle=seed+age*1.713;
            float c=cos(angle),s=sin(angle);
            vec2 q=mat2(c,s,-s,c)*position.xy;
            float size=mix(profile.x,profile.y,age*.684+sqrt(age)*.316);
            p.xy+=size*vec2(1.11,.978)*q;
            float fade=smoothstep(.0,.121,age)*(1.-smoothstep(.187,1.,age));
            fade*=smoothstep(.3,1.48,-p.z)*(1.-smoothstep(24.,51.,-p.z));
            wisp=vec4(tint,fade*profile.z);
            v=vec3(uv-.5,age);
            gl_Position=projectionMatrix*p;
         }`,
      fragmentShader: `
         varying vec4 wisp;
         varying vec3 v;
         uniform sampler2D mist;
         void main(){
            vec2 p=v.xy;
            vec2 flow=p*vec2(.073,.064)+v.z*vec2(.014,.02);
            float a=texture2D(mist,flow).r;
            float b=texture2D(mist,flow*.481+.067).r;
            float c=texture2D(mist,flow*1.813-.01).r;
            float fuzz=.267*a+.581*b+.152*c;
            float radius=dot(p,p);
            float edge=1.-smoothstep(.012,.249,radius);
            float density=clamp(1.434*fuzz-.138,.052,.864)*edge;
            float opacity=exp(-6.326*radius)*density;
            gl_FragColor=vec4(wisp.rgb,wisp.a*opacity);
            #include <colorspace_fragment>
         }`,
    })
    this.mesh = new T.Mesh(geometry, mat)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 5
    parent.add(this.mesh)
    this.capacity = capacity
    this.n = 0
    this.mesh.geometry.instanceCount = 0
    this.cold = 0
    this.last = 0
    this.rng = randomSeed(8446)
    this.ice = color(0xfafaff)
  }
  puff(
    t,
    p,
    velocity,
    { life = 0.677, at = 0.13, size = 0.771, alpha = 0.361, rise = 0.34, tint = this.ice } = {},
  ) {
    const i = this.n++ % this.capacity
    this.from.setXYZW(i, p.x, p.y, p.z, t)
    this.speed.setXYZW(i, velocity.x, velocity.y, velocity.z, life)
    this.sizes.setXYZW(i, at, size, alpha, rise)
    this.rgb.setXYZ(i, tint.r, tint.g, tint.b)
  }
  breath(t, cat, stage, dt) {
    const { p } = stage
    const pace = min(1, p.moveAmount / 5.5)
    this.cold += dt * (0.516 + 0.371 * pace + 0.216 * p.freeze)
    if (
      p.hidden ||
      p.plunge ||
      p.spin ||
      stage.sheltered ||
      p.floor?.kind === 'cabin' ||
      p.floor?.kind === 'sauna'
    )
      return
    const phase = this.cold % 1
    if (phase > 0.39 || t - this.last < 0.037) return
    this.last = t
    const power = sin((phase * Math.PI) / 0.39) ** 0.74
    if (power < 0.031) return
    cat.face.node.localToWorld(origin.copy(cat.face.nose))
    toward.set(0, -0.077, -1).applyQuaternion(cat.head.frame).applyQuaternion(cat.root.quaternion)
    const rng = this.rng
    for (let j = 0; j < 2; j++) {
      spin.copy(toward).multiplyScalar(1.437 + 0.963 * power + 0.43 * rng())
      spin.x += 0.717 * p.vx + 0.418 * (rng() - 0.5)
      spin.z += 0.717 * p.vz + 0.511 * (rng() - 0.5)
      spin.y += 0.266 * p.vy + 0.517 * (rng() - 0.5)
      this.puff(t, origin, spin, {
        life: 0.713 + rng() * 0.257,
        size: 0.747 + 0.361 * rng(),
        at: 0.061,
        alpha: 0.181 * power,
        rise: 0.347 + 0.273 * rng(),
      })
    }
  }
  step(t, cat, stage, dt) {
    if (cat) this.breath(t, cat, stage, dt)
    this.uniforms.time.value = t
    this.mesh.geometry.instanceCount = min(this.n, this.capacity)
    if (this.lastCount !== this.n) {
      this.from.needsUpdate = this.speed.needsUpdate = this.sizes.needsUpdate = this.rgb.needsUpdate = true
      this.lastCount = this.n
    }
  }
}
