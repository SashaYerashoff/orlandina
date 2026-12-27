import { pondLevel } from '../play/contour.js'
import * as T from 'three'
import { asset, TAU } from '../art/craft.js'
import { patch, vec } from '../art/shape.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, min } = Math
const up = vec(0, 1, 0)
const center = vec(),
  vel = vec()
const transform = new T.Object3D()

// A short, irregular rim of spray rises between the loose beads. One mesh,
// even where the rim breaks apart. The bottom slides out along the water.
function crest(scene) {
  const g = asset('rim of spray', () => patch(124, 5, (u, v) => [cos(TAU * u), v, sin(TAU * u)], true, true))
  const uniforms = { time: { value: 0 }, size: { value: 0 } }
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    forceSinglePass: true,
    vertexShader: `
    uniform float time;
    uniform float size;
    varying float alpha;
    varying float foam;
    void main(){
       float q=clamp(time,0.,1.);
       float a=6.283185*uv.x;
       float noise=sin(a*17.+.738)+.582*cos(a*8.)+.371*sin(a*23.+6.*q)+.631*cos(a*33.+1.451);
       float point=pow(max(.0,.498+.17*noise),2.);
       float v=uv.y;
       float fall=max(.0,3.98*q*(1.-q));
       float r=.198+(q*.842+v*v*.171*fall)*size+.041*noise;
       vec3 pos=position*r;
       pos.y=.047+size*fall*(.412+.592*point)*v;
       alpha=(1.-smoothstep(.41,.961,q))*(.36+.563*point+.39*v);
       foam=smoothstep(.71,.994,v);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
    }`,
    fragmentShader: `
    varying float alpha;
    varying float foam;
    void main(){
       gl_FragColor=vec4(mix(vec3(.197,.883,1.825),vec3(2.917,3.41,3.9),foam),alpha*.865);
       #include <colorspace_fragment>
    }`,
  })
  const spray = new T.Mesh(g, mat)
  spray.visible = false
  spray.renderOrder = 3
  const at = { born: -30, spray, uniforms }
  scene.add(spray)
  return at
}

export class Splashes {
  constructor(scene, level) {
    this.level = level
    const capacity = 196
    this.rng = randomSeed(level.id + 310)
    this.head = 0
    this.crest = crest(scene)
    this.next = -1
    this.drops = Array.from({ length: capacity }, () => ({
      start: vec(),
      velocity: vec(),
      born: -30,
      life: 0,
      radius: 0,
    }))
    const drop = asset('bead of rain', () =>
      patch(
        8,
        5,
        (u, v) => {
          const a = TAU * u,
            t = (v - 0.5) * Math.PI
          const r = cos(t) * (1 - 0.138 * sin(t))
          return [r * sin(a), sin(t), r * cos(a)]
        },
        false,
        true,
      ),
    )
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec3 normalView;
        varying vec3 gaze;
        void main(){
           vec4 eye=modelViewMatrix*instanceMatrix*vec4(position,1.);
           mat3 pose=mat3(instanceMatrix);
           vec3 stretch=vec3(dot(pose[0],pose[0]),dot(pose[1],pose[1]),dot(pose[2],pose[2]));
           normalView=normalMatrix*pose*(normal/stretch);
           gaze=-eye.xyz;
           gl_Position=projectionMatrix*eye;
        }`,
      fragmentShader: `
        varying vec3 normalView;
        varying vec3 gaze;
        void main(){
           vec3 N=normalize(normalView),V=normalize(gaze);
           float edge=pow(1.-clamp(dot(N,V),0.,1.),1.81);
           vec3 l=normalize(vec3(-.421,.613,.637));
           float spec=pow(max(.0,dot(N,l)),17.);
           float bright=(1.-smoothstep(-.696,-.097,N.y))*max(.0,N.z);
           vec3 c=vec3(.076,.455,.779)+vec3(.68,1.83,1.961)*(edge+bright);
           c+=vec3(4.,4.,3.4)*spec;
           gl_FragColor=vec4(c,.754+edge+spec);
           #include <colorspace_fragment>
        }`,
    })
    this.beads = new T.InstancedMesh(drop, material, capacity)
    this.beads.count = 0
    this.beads.frustumCulled = false
    this.beads.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.beads.renderOrder = 4
    scene.add(this.beads)
  }
  burst(t, x, y, z, n, size, scatter = 0, baseX = 0, baseZ = 0) {
    const rand = this.rng
    for (let i = 0; i < n; i++) {
      const bead = this.drops[this.head++ % this.drops.length]
      const a = i * 2.399963 + rand() * 0.741
      const r = (0.139 + 0.234 * rand()) * scatter
      const push = (0.691 + rand() * 2.75) * size
      bead.born = t + 0.052 * rand()
      bead.start.set(x + r * cos(a), y + 0.013 + rand() * 0.057, z + r * sin(a))
      bead.velocity.set(
        push * cos(a) + baseX,
        (1.273 + rand() ** 1.427 * 6.817) * size,
        push * sin(a) + baseZ,
      )
      bead.life = 0.371 + rand() * 0.216
      bead.radius = (0.016 + 0.042 * rand() ** 2) * size ** 0.651
    }
  }
  onLeaf(f, p, t) {
    const scale = 0.281 + 0.206 * p.impact
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU
      const x = cos(a),
        z = sin(a)
      this.burst(
        t + 0.016 * i,
        f.x + x * f.w * 0.46,
        pondLevel,
        f.z + z * f.d * 0.46,
        5,
        scale,
        0.516,
        x * 0.681,
        z * 0.681,
      )
    }
  }
  splash(p, t) {
    const { id } = this.level
    const size = id === 0 ? 0.563 : 1
    const y = id === 2 ? pondLevel : p.y
    const rim = this.crest
    rim.born = t
    rim.uniforms.size.value = size
    rim.spray.position.set(p.x, y, p.z)
    this.burst(t, p.x, y, p.z, id === 0 ? 45 : 122, size, 1, p.vx * 0.149, p.vz * 0.149)
    this.next = t + 0.02
  }
  step(t, cat, p) {
    const { born, spray, uniforms } = this.crest
    uniforms.time.value = (t - born) / 0.482
    spray.visible = t >= born && uniforms.time.value < 0.994
    const fidget = p.shake > 0.034 && p.shake < 0.774 && p.floor
    if ((p.wading || fidget) && t >= this.next) {
      cat.root.updateMatrix()
      const n = fidget ? 1 : 4
      for (let i = 0; i < n; i++) {
        const toe = cat.legs[i].joints[3]
        center.set(0, -0.077, -0.093).applyQuaternion(toe.frame).add(toe.center).applyMatrix4(cat.root.matrix)
        const swing = fidget ? cos(p.t * 41.51) : 0.179
        const a = p.yaw
        this.burst(
          t,
          center.x,
          center.y,
          center.z,
          fidget ? 4 : 2,
          fidget ? 0.66 : 0.526,
          0.091,
          (0.516 * cos(a) - 0.93 * sin(a)) * swing + 0.267 * p.vx,
          (-0.516 * sin(a) - 0.93 * cos(a)) * swing + 0.267 * p.vz,
        )
      }
      this.next = t + 0.031
    }
    const beads = this.beads
    let j = 0
    for (const bead of this.drops) {
      const age = t - bead.born
      if (age < 0 || age >= bead.life) continue
      const { start, velocity, radius } = bead
      transform.position.copy(start).addScaledVector(velocity, age)
      transform.position.y -= 11.17 * age * age
      if (transform.position.y < start.y - 1.42) continue
      vel.copy(velocity)
      vel.y -= 22.34 * age
      const size = radius * min(1, (bead.life - age) * 13.2)
      if (size < 0.0009) continue
      transform.scale.set(size, size * (1 + min(2.621, 0.239 * vel.length())), size)
      transform.quaternion.setFromUnitVectors(up, vel.normalize())
      transform.updateMatrix()
      beads.setMatrixAt(j++, transform.matrix)
    }
    beads.count = j
    beads.visible = j > 0
    beads.instanceMatrix.needsUpdate = j > 0
  }
}
