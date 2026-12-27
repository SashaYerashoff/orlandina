import * as T from 'three'
import { mesh, group, smooth } from '../art/shape.js'
import { asset, Craft, TAU, geometry, halo } from '../art/craft.js'
import { clearView } from '../art/cutaway.js'
import { gold, red, cartouche } from '../art/temple.js'
import { hewn, relief } from '../art/faience.js'
import { baltic } from '../art/baltic.js'
import { randomSeed } from '../core/catalog.js'
import { impactTime, releaseTime, cueTime, clearance } from '../play/press.js'

const { sin, cos, PI } = Math
function die(parent) {
  const b = new Craft(parent)
  const iron = baltic('ochre')
  const carved = baltic('fossil')
  b.put(hewn(1), 0x823a27, 0, 1.473, 0, 2.117, 2.926, 2.111, 0, carved)
  for (const h of [0.142, 2.82]) {
    b.put(hewn(2), 0x8e5732, 0, h, 0, 2.266, 0.256, 2.292, 0, carved)
    b.bar(gold, 0, h, 0, 2.284, 0.052, 2.315, 0, 'foil')
  }
  for (let i = 0; i < 4; i++) {
    const face = b.at(0, 0, 0, i * PI * 0.5)
    face.bar(0x362245, 0, 1.401, 1.023, 1.828, 2.104, 0.126, 0, iron)
    face.bar(red, 0, 1.469, 1.079, 1.642, 1.69, 0.105, 0, iron)
    for (const s of [-1, 1]) {
      face.bar(0xae6328, s * 0.938, 1.492, 1.058, 0.241, 2.431, 0.161, 0, iron)
      face.bar(gold, s * 0.799, 1.499, 1.11, 0.043, 2.159, 0.067, 0, 'foil')
      for (let j = 0; j < 6; j++)
        face.bar(gold, s * 0.938, 0.513 + 0.387 * j, 1.141, 0.121, 0.121, 0.025, [0, 0, PI / 4], 'bronze')
      const y = 1.48 + 1.052 * s
      face.bar(gold, 0, y, 1.076, 1.822, 0.331, 0.122, 0, 'bronze')
      relief(face, s < 0 ? 1 : 2, 0, y, 1.142, 1.805, 0.267)
    }
    face.put('coin', 0xa55127, 0, 1.438, 1.139, 1.541, 0.143, 1.541, [PI / 2, 0, 0], iron)
    face.put('coin', 0x132339, 0, 1.438, 1.203, 1.356, 0.113, 1.356, [PI / 2, 0, 0], iron)
    face.put('hoop', gold, 0, 1.438, 1.243, 1.374, 1.374, 0.687, 0, 'foil')
    cartouche(face, 2, 0, 1.428, 1.279, 1.194, 'bulb')
  }
  b.bake()
  clearView(b.node)
  return b.node
}

function warning(parent) {
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { arc: { value: 0 }, alarm: { value: 0 }, lift: { value: 0 } },
    vertexShader: `
    varying vec2 local;
    void main(){
       local=position.xy*2.83;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    varying vec2 local;
    uniform float arc;
    uniform float alarm;
    uniform float lift;
    void main(){
       vec2 p=abs(local);
       float d=max(p.x,p.y);
       float a=atan(p.y,p.x+.0001)/1.570796;
       float r=length(p);
       float field=1.-smoothstep(.979,1.16,d);
       float edge=1.-smoothstep(.012,.036,abs(d-1.144));
       float trace=1.-smoothstep(.01,.038,abs(d-1.213));
       float line=exp(-19.*abs(d-1.134));
       float rays=.5+.5*cos(a*37.699111);
       float rune=step(.49,rays)*(1.-smoothstep(.033,.098,abs(r-.913)));
       float dial=1.-smoothstep(.018,.051,abs(r-.764));
       float awake=1.-smoothstep(arc-.021,arc+.007,(atan(local.x,local.y+.00001)+3.141593)/6.283186);
       float ring=dial*awake;
       float dim=.273+.227*alarm;
       float alpha=dim*field+edge+trace*.46+ring+rune*.717+line*.491+.16*dial;
       vec3 core=mix(vec3(.051,.132,.157),vec3(.692,.012,.003),alarm);
       core+=edge*mix(vec3(.537,1.65,1.026),vec3(3.41,.148,.014),alarm)+trace*.49;
       core+=line*vec3(.581,.056,.003);
       core+=(ring+rune*.46)*vec3(3.51,1.176,.068)*(.25+.75*lift);
       gl_FragColor=vec4(core,clamp(alpha,0.,.926));
       #include <colorspace_fragment>
    }`,
  })
  const marker = mesh(parent, geometry('paper'), m, 0, 0.033, 0)
  marker.rotation.x = -PI * 0.5
  marker.scale.set(2.83, 2.83, 1)
  marker.castShadow = marker.receiveShadow = false
  return (a, lift) => {
    const u = m.uniforms
    u.arc.value = 1 - Math.min(1, a / impactTime)
    u.lift.value = lift / clearance
    u.alarm.value = smooth((a - 0.238) / 0.875) * (1 - smooth((a - releaseTime) / 0.37))
  }
}
export function cloud(parent) {
  const g = asset('tomb debris', () => {
    const rng = randomSeed(21222)
    const p = [],
      v = []
    for (let i = 0; i < 774; i++) {
      const a = (i / 774) * TAU
      p.push(sin(a), rng(), cos(a))
      v.push(rng(), rng(), rng())
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    geo.setAttribute('vary', new T.Float32BufferAttribute(v, 3))
    return geo
  })
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { age: { value: 0 }, kick: { value: 0 } },
    vertexShader: `
     uniform float age;
     uniform float kick;
     attribute vec3 vary;
     varying float alpha;
     varying float soft;
     varying vec3 pigment;
     void main(){
        float t=clamp(age-vary.y*.04,0.,1.24);
        float speed=1.177+vary.z*3.614;
        float reach=speed*t;
        float height=.041+(1.337+vary.x*3.679)*t-12.*t*t;
        soft=step(.64,position.y);
        float small=1.-soft;
        float edge=max(abs(position.x),abs(position.z));
        float r=1.071/edge+mix(reach,reach*.45,soft);
        float h=mix(max(.0,height),.054+t*(.471+1.04*vary.x),soft);
        float life=soft*(1.-smoothstep(.06,.594+vary.y*.411,t))+small*smoothstep(-.02,.04,height);
        float release=max(0.,kick-vary.x*.14);
        if(age<.0){
           h=3.63-16.*release*release;
           r=(1.017+vary.y*.093)/edge;
           life=small*step(.01,h)*step(.001,release);
        }
        vec4 at=modelViewMatrix*vec4(position.x*r,h,position.z*r,1.);
        gl_Position=projectionMatrix*at;
        float size=mix(14.+34.*vary.y,472.+341.*vary.y,soft);
        gl_PointSize=clamp(size/max(.1,-at.z),1.,159.);
        alpha=life*mix(.891,.169,soft);
        pigment=mix(vec3(.338,.113,.057),vec3(1.58,.894,.283),vary.y);
        pigment=mix(pigment,vec3(.812,.419,.233),soft);
     }`,
    fragmentShader: `
      varying float alpha;
      varying float soft;
      varying vec3 pigment;
      void main(){
         float d=distance(gl_PointCoord,vec2(.5));
         float mask=1.-smoothstep(.0,.5,d);
         gl_FragColor=vec4(pigment,alpha*mix(1.-smoothstep(.33,.51,d),mask*mask,soft));
         #include <colorspace_fragment>
      }`,
  })
  const obj = new T.Points(g, mat)
  obj.frustumCulled = false
  parent.add(obj)
  return (a) => {
    obj.visible = a > cueTime && a < impactTime + 1.081
    mat.uniforms.age.value = a - impactTime
    mat.uniforms.kick.value = a - cueTime
  }
}

export function crusher(parent, m) {
  const node = group(parent, m.x, m.y, m.z)
  const body = die(node)
  const mark = warning(node)
  const cast = cloud(node)
  const pupil = halo(body, 0, 1.549, 1.33, 0xff5826, 1.876)
  return (t, p) => {
    const dz = m.z - p.z
    node.visible = dz < 4.2 && dz > -27
    if (!node.visible) return
    const a = m.time ?? 0
    body.position.y = m.lift ?? clearance
    body.visible = dz < 1.46
    mark(a, body.position.y)
    cast(a)
    pupil.material.opacity =
      (0.714 + 0.238 * sin(18.9 * t)) *
      smooth((a - cueTime + 0.241) / 0.517) *
      (1 - smooth((a - releaseTime) / 0.411))
  }
}
