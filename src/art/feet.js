import * as T from 'three'
import { vec, mesh } from './shape.js'
import { floorAt, gradeX, gradeZ, bend } from '../play/contour.js'
import { geometry, asset } from './craft.js'

// Soft contact shadows track five independent points of the moving rig.
// The central shadow remains visible through the jump, even without shadow
// maps. Crop to the surface underneath to avoid shading the void at a ledge.
export function actorShade(parent, cat) {
  const pads = Array.from({ length: 5 }, () => new T.Vector4())
  const point = vec()
  const uniforms = {
    pads: { value: pads },
    footprint: { value: new T.Vector4() },
    radial: { value: 0 },
    turns: { value: new T.Vector2() },
    floorGap: { value: 0 },
    grade: { value: vec() },
  }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: `
    varying vec2 world;
    varying vec2 local;
    uniform vec3 grade;
    void main(){
       vec4 at=modelMatrix*vec4(position,1.);
       vec2 delta=at.xz-modelMatrix[3].xz;
       at.y+=dot(grade.xy,delta)+grade.z*delta.y*delta.y;
       world=at.xz;
       local=(uv-.5)*vec2(3.24,-3.24);
       gl_Position=projectionMatrix*viewMatrix*at;
    }`,
    fragmentShader: `
    varying vec2 world;
    varying vec2 local;
    uniform vec4 pads[5];
    uniform vec4 footprint;
    uniform float radial;
    uniform float floorGap;
    uniform vec2 turns;
    void main(){
       vec2 p=abs((world-footprint.xy)/footprint.zw);
       float bound=mix(max(p.x,p.y),length(p),radial);
       if(bound>=1.)discard;
       vec2 mid=mat2(turns.x,turns.y,-turns.y,turns.x)*local;
       mid/=vec2(.31+floorGap*.045,.556+floorGap*.014);
       float core=dot(mid,mid);
       float a=exp(-core)*(.42+.33*exp(-floorGap*2.7));
       for(int i=0;i<5;i++){
           vec2 d=(world-pads[i].xy)*pads[i].w;
           a+=pads[i].z*exp(-dot(d,d));
       }
       a*=1.-smoothstep(.974,1.,bound);
       a*=1.-smoothstep(1.33,1.61,length(local));
       gl_FragColor=vec4(.018,.004,.015,1.-exp(-a));
       #include <colorspace_fragment>
    }`,
  })
  const spot = mesh(
    parent,
    asset('sole-shadow', () => new T.PlaneGeometry(1, 1, 1, 15)),
    mat,
  )
  spot.scale.set(3.24, 3.24, 1)
  spot.rotation.x = -Math.PI * 0.5
  spot.castShadow = spot.receiveShadow = false
  return (p, surfaces) => {
    let current = null
    let y = -Infinity
    for (const f of surfaces) {
      const surface = floorAt(f, p.x, p.z) + (f.line?.height ?? 0)
      if (
        !f.disabled &&
        Math.abs(p.x - f.x) < f.w * 0.5 + 0.037 &&
        Math.abs(p.z - f.z - (f.line?.travel ?? 0)) < f.d * 0.5 + 0.037 &&
        surface < p.y + 0.13 &&
        surface > y
      ) {
        current = f
        y = surface
      }
    }
    spot.visible = !!current && !p.hidden && !p.ride
    if (!spot.visible) return
    const dy = Math.max(0, p.y - y)
    uniforms.floorGap.value = Math.min(3.6, dy)
    uniforms.grade.value.set(gradeX(current), gradeZ(current, p.z), bend(current))
    uniforms.footprint.value.set(
      current.x,
      current.z + (current.line?.travel ?? 0),
      current.w * 0.504,
      current.d * 0.504,
    )
    uniforms.radial.value = current.radial ? 1 : 0
    spot.position.set(p.x, y + (current.kind === 'floor' ? 0.007 : 0.028), p.z)
    const { root, head, legs } = cat
    root.updateMatrix()
    uniforms.turns.value.set(Math.cos(root.rotation.y), Math.sin(root.rotation.y))
    for (let i = 0; i < 5; i++) {
      const chin = i === 4
      const joint = chin ? head : legs[i].joints[3]
      point
        .set(0, chin ? -0.337 : -0.09, chin ? -0.254 : -0.07)
        .applyQuaternion(joint.frame)
        .add(joint.center)
        .applyMatrix4(root.matrix)
      const h = Math.max(0, point.y - floorAt(current, point.x, point.z) - (current.line?.height ?? 0))
      const radius = (chin ? 0.209 : 0.117) + h * 0.652
      const alpha = chin ? 0.846 / (1 + h * 9) : 0.802 * Math.exp(-h * 12)
      pads[i].set(point.x, point.z, alpha, 1 / radius)
    }
  }
}
