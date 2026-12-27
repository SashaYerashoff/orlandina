import * as T from 'three'
import { randomSeed } from '../core/catalog.js'
import { HZ } from './plan.js'
import { halo } from '../art/craft.js'
import { sat } from '../art/shape.js'

const { sin, cos, min, max, PI } = Math

// One bank of fine motes, sampled by film time. It is filled only as
// the worker reports impacts, and can be revisited in either direction.
export class ParquetDust {
  constructor(scene, seed, quality) {
    const high = quality === 'high'
    this.rng = randomSeed(seed * 19 + 1352)
    this.capacity = high ? 916 : 426
    this.high = high
    this.used = 0
    this.next = 0
    const g = new T.BufferGeometry()
    const attr = (name, n) => {
      const a = new T.BufferAttribute(new Float32Array(this.capacity * n), n)
      a.setUsage(T.DynamicDrawUsage)
      g.setAttribute(name, a)
      return a
    }
    this.pos = attr('position', 3)
    this.drift = attr('kick', 3)
    this.row = attr('shape', 4)
    this.uniforms = { seconds: { value: 0 }, pixels: { value: 900 } }
    const m = new T.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
         attribute vec4 shape;
         attribute vec3 kick;
         varying vec3 v;
         uniform float seconds;
         uniform float pixels;
         void main(){
            float dt=seconds-shape.x;
            float age=dt/shape.y;
            if(age<.0||age>=1.){
               gl_PointSize=1.;
               gl_Position=vec4(3.,3.,3.,1.);
               return;
            }
            float drag=mix(4.01,1.874,shape.w);
            float speed=(1.-exp(-drag*dt))/drag;
            vec3 p=position+kick*speed;
            float acc=mix(1.121,5.575,shape.w)*dt*dt;
            p.y=max(.008,p.y-acc);
            float flicker=.486+.514*pow(.5+.5*cos(age*17.+kick.x*56.),3.);
            float a=(1.-smoothstep(.096,1.,age))*flicker;
            a*=smoothstep(.001,.067,p.y);
            vec4 mv=modelViewMatrix*vec4(p,1.);
            gl_Position=projectionMatrix*mv;
            gl_PointSize=clamp(pixels*shape.z*projectionMatrix[1][1]/max(.5,-mv.z),1.,22.);
            v=vec3(shape.w,a,shape.z);
         }`,
      fragmentShader: `
          varying vec3 v;
          void main(){
            vec2 p=gl_PointCoord-.5;
            float r=dot(p,p);
            vec3 tint=mix(vec3(1.,.559,.154),vec3(1.,.829,.472),v.x);
            float spark=exp(-46.*r)*1.75+exp(-13.*r)*.47;
            gl_FragColor=vec4(tint,v.y*spark);
          }`,
    })
    this.points = new T.Points(g, m)
    this.points.frustumCulled = false
    this.points.renderOrder = 10
    this.points.visible = false
    scene.add(this.points)
    this.light = halo(scene, 0, 0, 0, 0xffbb4d, 1.46, 0)
    this.light.visible = false
  }
  add(at, source, large = false) {
    const rng = this.rng
    const n = this.high ? (large ? 457 : 91) : large ? 226 : 38
    const length = large ? 1 : 0.512
    for (let i = 0; i < n && this.used < this.capacity; i++) {
      const j = this.used++
      const a = rng() * 2 * PI
      const r = 0.061 + rng() * (large ? 0.536 : 0.167)
      const air = rng()
      const speed = (1.03 + 5.881 * rng()) * length
      const t = at + rng() ** 1.67 * (large ? 0.221 : 0.068)
      const y = (0.763 + 4.223 * rng()) * length
      this.pos.setXYZ(
        j,
        source.x + r * sin(a),
        max(0, source.y) + 0.018 + rng() * 0.048,
        source.z + r * cos(a),
      )
      this.drift.setXYZ(j, sin(a) * speed, y, cos(a) * speed)
      this.row.setXYZW(j, t, (0.392 + 0.613 * rng()) * (large ? 1 : 0.741), 0.0037 + 0.0149 * rng() ** 2, air)
    }
    this.row.needsUpdate = this.drift.needsUpdate = this.pos.needsUpdate = true
    this.points.geometry.setDrawRange(0, this.used)
    if (large) this.light.position.set(source.x, 0.117, source.z + 0.134)
  }
  step(record, t, show) {
    while (this.next < record.frames.length) {
      const f = record.frames[this.next++]
      if (f.contact) this.add(f.n / HZ, f.contact, true)
      for (const entry of f.crackle?.extra ?? []) if (entry.hard) this.add(f.n / HZ, entry)
    }
    const age = t - record.impact
    this.uniforms.seconds.value = t
    this.light.visible = !!(show && record.contact && age >= 0 && age < 0.291)
    this.light.material.opacity = 0.83 * sat(1 - age / 0.291) ** 2
    this.points.visible = !!(show && this.used && age >= 0 && age < 2.463)
  }
  dispose() {
    this.points.geometry.dispose()
    this.points.material.dispose()
  }
}
