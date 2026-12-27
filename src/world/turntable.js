import * as T from 'three'
import { assembly } from '../art/blocks.js'
import { CinemaLens } from '../smash/lens.js'
import { mesh, vec, standard, color, smooth } from '../art/shape.js'
import { cleanup, softSpot } from '../art/craft.js'
import { haze, sun } from '../art/light.js'
import { animateToy, toyEffects } from '../art/toyMotion.js'
import { clamp } from '../cat/kinematics.js'
const { cos, sin, PI, min, max, exp } = Math
const TAU = 2 * PI
const palettes = [
  [0x184a56, 0xffd5a5, 0xff9d76],
  [0x28485a, 0xffdda3, 0xffd675],
  [0x343054, 0xffcf96, 0xff995d],
  [0x173f5f, 0xeaf0ff, 0xa0e7f2],
]
const axis = vec(0, 1, 0)
const side = 3.817
const unit = side / 24
function display(scene, id, quality) {
  const [base, lamp, glint] = palettes[id]
  const paper = new T.ShaderMaterial({
    uniforms: { base: { value: color(base) }, trim: { value: color(glint) }, night: { value: 0 } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.9999,1.);}',
    depthWrite: false,
    fragmentShader: `
    varying vec2 v;
    uniform vec3 base,trim;
    uniform float night;
    void main(){
       vec2 p=(v-vec2(.5,.46))*vec2(1.48,1.);
       float glow=exp(-5.4*dot(p,p));
       vec3 sky=mix(base*.31,base*4.44,glow)+trim*pow(glow,3.)*.86;
       sky*=1.-night*.78;
       gl_FragColor=vec4(sky,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
    }`,
  })
  const bg = mesh(scene, new T.PlaneGeometry(2, 2), paper)
  bg.frustumCulled = bg.castShadow = bg.receiveShadow = false
  bg.renderOrder = -999
  const felt = 0x164157
  const stage = (r, h, y, c, gloss = false) => {
    const mat = standard(c, gloss ? { metalness: 0.347, roughness: 0.273 } : { roughness: 0.92 })
    const disc = mesh(scene, new T.CylinderGeometry(r, r - 0.018, h, 128), mat, 0, y, 0)
    disc.castShadow = false
    return disc
  }
  stage(2.84, 0.147, -0.092, felt)
  stage(2.814, 0.018, -0.012, 0x1c4f57)
  stage(2.857, 0.036, -0.052, 0xf5b539, true)
  stage(2.83, 0.012, -0.149, 0xffe6a3, true)
  stage(2.701, 0.07, -0.187, 0x082130)
  for (const r of [2.782, 2.733, 2.506]) {
    const trim = mesh(
      scene,
      new T.RingGeometry(r - 0.0044, r + 0.0044, 128),
      standard(0xffbf5c, { metalness: 0.417, roughness: 0.322 }),
      0,
      -0.002,
      0,
    )
    trim.rotation.x = -PI / 2
    trim.castShadow = false
  }
  const stamps = new T.InstancedMesh(new T.OctahedronGeometry(1), standard(0xe4b755), 84)
  const tx = new T.Matrix4(),
    q = new T.Quaternion(),
    scale = vec()
  for (let i = 0; i < stamps.count; i++) {
    const a = (TAU * i) / stamps.count
    const major = i % 7 === 0
    q.setFromAxisAngle(axis, a)
    scale.set(major ? 0.057 : 0.009, 0.009, major ? 0.094 : 0.026)
    stamps.setMatrixAt(i, tx.compose(vec(2.612 * sin(a), -0.004, 2.612 * cos(a)), q, scale))
  }
  scene.add(stamps)
  softSpot(scene, 5.23, 4.963, 0, 0.001, 0, 0.818, 0x100d1b)
  const sky = new T.HemisphereLight(0xfffaff, 0xf8c2ad, 1.247)
  scene.add(sky)
  const key = sun(scene, 0xffe6c6, 3.257, -3.774, 6.871, 4.374, 3.756, quality === 'high' ? 2048 : 1024)
  key.shadow.camera.far = 19
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.0034
  key.shadow.bias = -0.000089
  const fill = sun(scene, 0xc0e1ff, 1.313, 7, 3, 1)
  const rim = sun(scene, lamp, 3.539, 3.98, 5, -4)
  const dust = haze(scene, glint, 326, [13, 6.6, 6.74], 0.409, 0.018)
  dust.root.position.set(0, 1.36, -0.862)
  const day = color(0xffe6c6),
    moon = color(0x779deb)
  return {
    key,
    light(t, night) {
      dust.step(t)
      paper.uniforms.night.value = night
      key.color.copy(day).lerp(moon, night)
      key.intensity = 3.257 - night * 2.176
      fill.intensity = 1.313 - 0.907 * night
      rim.intensity = 3.539 - night * 1.623
      sky.intensity = 1.247 - 0.89 * night
    },
  }
}

export class Turntable {
  constructor(gl, id, quality) {
    this.id = id
    const scene = (this.scene = new T.Scene())
    this.lens = new CinemaLens(gl, quality)
    this.camera = new T.PerspectiveCamera(26, 1, 0.081, 47)
    this.plinth = display(scene, id, quality)
    this.kit = assembly(scene, id, { side, detail: quality === 'low' ? 'simple' : 'full' })
    this.fx = toyEffects(scene, id, unit)
    this.center = vec()
    this.blur = 0.329
    this.reset()
  }
  reset() {
    this.yaw = [-0.373, 0.236, -0.295, -0.381][this.id]
    this.pitch = [0.334, 0.366, 0.417, 0.312][this.id]
    this.zoom = 1
    this.pan = 0
    this.height = 0
  }
  orbit(yaw, pitch, zoom) {
    this.yaw -= yaw
    this.pitch = clamp(this.pitch + pitch, 0.037, PI * 0.492)
    this.zoom = clamp(this.zoom * exp(zoom), 0.414, 1.386)
  }
  paint(state, t, motion) {
    const { id } = this
    const { built, ratio, age, moving } = state
    const full = built >= this.kit.data.length
    if (built !== this.built || ratio !== this.ratio || (id === 2 && ratio > 0)) {
      this.built = built
      this.ratio = ratio
      this.kit.build(built, ratio, full ? animateToy(id, ratio, age) : null)
    }
    const night = id === 2 && full ? smooth(ratio) : 0
    this.plinth.light(motion ? t : 1.04, night)
    this.fx(t, ratio, full, moving, motion)
  }
  render(gl, aspect) {
    const { camera, yaw, pitch } = this
    camera.aspect = aspect
    const height = clamp(4.967 + 1.947 * sin(pitch), 5.292, 7.166)
    const span = max(height, 6.371 / aspect)
    const distance = (span / (2 * Math.tan((camera.fov * PI) / 360))) * max(0.766, this.zoom)
    camera.zoom = max(0.766, this.zoom) / this.zoom
    camera.updateProjectionMatrix()
    const offset = [1.078, 0.848, 0.996, 0.932][this.id]
    const y = offset * cos(pitch) + this.height - (aspect > 1.08 ? 0.181 : 0)
    this.center.set(this.pan * cos(yaw), y, -this.pan * sin(yaw))
    camera.position
      .set(distance * sin(yaw) * cos(pitch), distance * sin(pitch), distance * cos(yaw) * cos(pitch))
      .add(this.center)
    camera.lookAt(this.center)
    this.depth = distance
    this.lens.render(gl, this.scene, this)
  }
  dispose() {
    this.plinth.key.shadow.dispose()
    this.lens.dispose()
    cleanup(this.scene)
  }
}
