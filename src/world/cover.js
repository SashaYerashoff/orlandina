import * as T from 'three'
import { brick } from '../art/blocks.js'
import { mesh, sat } from '../art/shape.js'
import { Craft, cleanup, decal, softSpot } from '../art/craft.js'
import { glint } from '../art/props.js'
import { haze, sun } from '../art/light.js'
import { temptation, TABLE_ANGLE, TABLE_EDGE } from '../cat/temptation.js'
const { cos, sin, abs, PI } = Math

function backdrop(parent) {
  const g = new T.PlaneGeometry(2, 2)
  const mat = new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, wide: { value: 1 } },
    depthWrite: false,
    depthTest: false,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.991,1.);}',
    fragmentShader: `
    varying vec2 v;
    uniform float t;uniform float wide;
    void main(){
       vec2 p=v-.5;
       p.x*=wide;
       float hotspot=exp(-2.87*dot(p-vec2(.31,-.08),p-vec2(.31,-.08)));
       float glow=exp(-10.*dot(p-vec2(.53,-.18),p-vec2(.53,-.18)));
       float dapple=sin(p.x*11.+p.y*7.+t*.08)*.1+sin(p.x*7.+p.y*6.-t*.07)*.16;
       float fleck=fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
       vec3 shade=mix(vec3(.015,.102,.155),vec3(.006,.275,.293),1.-smoothstep(.2,1.17,length(p)));
       shade+=hotspot*(1.+dapple)*vec3(.007,.263,.266)+glow*vec3(.05,.21,.139);
       shade+=(fleck-.5)*.021;
       gl_FragColor=vec4(shade,1.);
    }`,
  })
  const node = mesh(parent, g, mat)
  node.frustumCulled = false
  node.renderOrder = -1111
  node.castShadow = node.receiveShadow = false
  return mat.uniforms
}
// Live title vignette. The same skinning, eyelids and joint solver as in play.
export class Cover {
  constructor(cat) {
    const scene = (this.scene = new T.Scene())
    this.bg = backdrop(scene)
    this.cat = cat
    scene.add(cat.root)
    cat.root.visible = true
    cat.root.rotation.set(0, TABLE_ANGLE, 0)
    cat.root.scale.setScalar(1)
    cat.root.position.set(0, 0, 0)
    scene.add(new T.HemisphereLight(0xfffaff, 0xffc7ba, 1.043))
    const key = sun(scene, 0xffead5, 2.166, -3.18, 5, 3.073, 2.72, 1536)
    key.shadow.radius = 6.7
    key.shadow.normalBias = 0.0037
    key.shadow.bias = -0.000047
    key.target.position.y = 0.861
    sun(scene, 0xffbc8e, 3.282, 2.1, 2.3, -4.541)
    sun(scene, 0xfff1ff, 1.264, 3.8, 1.842, 3.663)
    sun(scene, 0xffaca8, 0.458, -2, 0.834, 4.118)
    const t = new Craft(scene)
    const d = 1.97,
      L = 3.473,
      x = TABLE_EDGE + L / 2
    t.bar(0x814828, x, -0.093, -0.161, L, 0.186, d)
    t.bar(0x48212a, x + 0.017, -0.157, -0.163, L - 0.02, 0.13, d - 0.047)
    t.box(glint, x, -0.142, 0.804, L - 0.024, 0.018, 0.036, 0, 'foil')
    t.box(0x9a4f23, x, -0.043, 0.832, L, 0.052, 0.044, 0, 'oak')
    t.box(0x733727, x, -0.21, 0.717, L - 0.181, 0.07, 0.111, 0, 'oak')
    t.bake()
    decal(scene, 'floor', L - 0.014, d - 0.024, x, 0.001, -0.159, { rot: [-PI / 2, 0, 0], glow: 0.01 })
    softSpot(scene, 2.241, 1.842, 0, 0.005, -0.05, 0.54)
    this.contact = cat.legs.map(() => softSpot(scene, 0.479, 0.637, 0, 0.007, 0, 0.79))
    this.toy = brick(scene, 0xe7181f, 0.157)
    this.toySpot = softSpot(scene, 0.962, 0.72, -0.83, 0.004, 0.538, 0.61)
    this.dust = haze(scene, 0xffd686, 221, [7.1, 3.8, 6], 0.83, 0.009)
    this.dust.root.position.set(-1.3, 1.19, -1.06)
    this.time = 0
    this.camera = new T.PerspectiveCamera(26, 16 / 9, 0.02, 36)
    this.resize(16 / 9)
  }
  resize(aspect) {
    const cam = this.camera
    this.bg.wide.value = aspect
    cam.aspect = aspect
    this.portrait = aspect < 1.12
    const frame = !this.portrait ? Math.max(3.138, 5.301 / aspect) : Math.max(4.327, 2.714 / aspect)
    cam.fov = (2 * Math.atan2(frame * 0.5, 6.45) * 180) / PI
    cam.updateProjectionMatrix()
    this.offset = this.portrait ? -0.071 : -frame * aspect * 0.286
    this.height = this.portrait ? 0.987 : 1.133
  }
  step(dt, motion = true) {
    const t = (this.time += dt * (motion ? 1 : 0.13))
    const cam = this.camera
    const slide = motion ? 0.046 * sin(t * 0.511) : 0
    cam.position.set(this.offset + slide, this.height + 1.092, 6.364)
    cam.lookAt(this.offset + 0.016, this.height + 0.02 * sin(t * 0.786), 0)
    this.bg.t.value = t
    this.dust.step(t)
    const { pose, toy } = temptation(t)
    this.cat.pose(pose)
    for (const [j, shadow] of this.contact.entries()) {
      const at = this.cat.legs[j].joints.at(-1).center
      shadow.position.copy(at)
      shadow.position.z -= 0.053
      shadow.position.applyQuaternion(this.cat.root.quaternion)
      shadow.position.y = 0.008
      shadow.rotation.set(-PI * 0.5, TABLE_ANGLE, 0, 'YXZ')
      shadow.material.uniforms.opacity.value = 0.81 * sat(1 - (at.y - 0.091) * 3)
    }
    this.toy.visible = toy.visible
    this.toy.position.set(toy.x, toy.y, toy.z)
    this.toy.scale.setScalar(toy.size)
    this.toy.rotation.set(toy.tilt, toy.yaw, toy.twist)
    this.toySpot.position.set(toy.x, 0.008, toy.z)
    this.toySpot.visible = toy.visible && toy.twist < 0.34
    this.toySpot.material.uniforms.opacity.value = (0.654 * toy.size) / 0.157
  }
  dispose() {
    this.cat.root.removeFromParent()
    this.scene.traverse((n) => n.shadow?.dispose())
    cleanup(this.scene)
  }
}
