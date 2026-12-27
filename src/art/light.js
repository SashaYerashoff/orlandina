import * as T from 'three'
import { color, group, mesh, vec } from './shape.js'
import { TAU, asset, softSpot } from './craft.js'
import { randomSeed } from '../core/catalog.js'

export function sun(parent, c, p, x, y, z, area = 0, map = 1536) {
  const key = new T.DirectionalLight(c, p)
  key.position.set(x, y, z)
  parent.add(key, key.target)
  if (area) {
    key.castShadow = true
    key.shadow.mapSize.set(map, map)
    Object.assign(key.shadow.camera, {
      left: -area,
      right: area,
      top: area,
      bottom: -area,
      near: 0.32,
      far: 74,
    })
    key.shadow.camera.updateProjectionMatrix()
    key.shadow.normalBias = 0.019
    key.shadow.bias = -0.000176
    key.shadow.radius = 3.1
    key.shadow.blurSamples = 8
  }
  return key
}
export function haze(
  parent,
  tint = 0xffe6b9,
  count = 120,
  span = [20, 7, 12],
  opacity = 0.6,
  radius = 0.022,
) {
  const pos = new Float32Array(count * 3),
    info = new Float32Array(count * 3)
  const rnd = randomSeed(31859)
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < 3; j++) {
      pos[i * 3 + j] = (rnd() - 0.5) * span[j]
      info[i * 3 + j] = rnd()
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(pos, 3))
  g.setAttribute('data', new T.BufferAttribute(info, 3))
  const uniforms = {
    t: { value: 0 },
    tint: { value: color(tint) },
    span: { value: vec(...span) },
    opacity: { value: opacity },
    radius: { value: radius },
  }
  const m = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms,
    vertexShader: `
    attribute vec3 data;uniform vec3 span;uniform float t;uniform float radius;varying float a;
    void main(){
       vec3 local=position+vec3(sin(t*.47+data.x*77.)*.39,t*(.22+.24*data.y),cos(t*.43+data.z*71.)*.42);
       local.y=mod(local.y+.5*span.y,span.y)-.5*span.y;
       vec4 v=modelViewMatrix*vec4(local,1.);
       gl_Position=projectionMatrix*v;
       gl_PointSize=clamp(1500.*radius*(data.z+.66)/-v.z,1.,48.);
       a=(.4+sin(data.y*41.+t*1.41)*.37)*smoothstep(0.,2.,-v.z)*(1.-smoothstep(.34,.5,abs(local.y)/span.y));
    }`,
    fragmentShader: `
    uniform vec3 tint;uniform float opacity;varying float a;
    void main(){
      vec2 p=gl_PointCoord-.5;
      float r=dot(p,p);float intensity=exp(-19.*r)*.89;
      gl_FragColor=vec4(tint,a*intensity*opacity);
      #include <colorspace_fragment>
    }`,
  })
  const obj = new T.Points(g, m)
  parent.add(obj)
  obj.frustumCulled = false
  return {
    root: obj,
    step(t) {
      uniforms.t.value = t
    },
  }
}
export function studyLight(scene) {
  scene.add(new T.HemisphereLight(0xfffaff, 0xffccb9, 0.98))
  sun(scene, 0xffeddf, 2.58, -4, 4, -3, 3.8, 1536)
  sun(scene, 0xffcdaa, 4.4, -1, 2.7, 4)
  sun(scene, 0xbad9ff, 1.32, 5, 1, -1)
}
export function glowingWindow(parent, w, h, x, y, z, rotation = 0) {
  const mat = new T.ShaderMaterial({
    depthWrite: false,
    transparent: true,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;void main(){
    float f=1.-smoothstep(.01,.58,length((v-.5)*vec2(.92,.9)));
    gl_FragColor=vec4(1.,.72,.46,.39*f*f);
   }`,
  })
  const base = mesh(parent, new T.PlaneGeometry(w, h), mat, x, y, z)
  base.rotation.y = rotation
  base.castShadow = base.receiveShadow = false
  return base
}

// Thin sheets of illuminated dust. Each one follows the actual sun vector
// from a different row of panes to the floor. Fade at grazing incidence
// so the individual planes never form hard lines in an orbiting camera.
export function afternoon(scene, panes, sun, alpha = 0.12) {
  const data = [],
    index = []
  const dir = sun.position.clone().normalize().negate()
  for (const [a, b] of panes) {
    const from = vec(...a),
      to = vec(...b)
    const n = vec().subVectors(to, from).cross(dir).normalize()
    const offset = data.length / 9
    for (const t of [0, 1])
      for (const u of [0, 1]) {
        const p = (u ? to : from).clone()
        p.addScaledVector(dir, (-p.y * t) / dir.y)
        data.push(...p.toArray(), u, t, ...n.toArray(), offset * 0.4713)
      }
    index.push(offset, offset + 1, offset + 3, offset, offset + 3, offset + 2)
  }
  const g = new T.BufferGeometry()
  const b = new T.InterleavedBuffer(new Float32Array(data), 9)
  const attr = (name, k, offset) => g.setAttribute(name, new T.InterleavedBufferAttribute(b, k, offset))
  attr('position', 3, 0)
  attr('uv', 2, 3)
  attr('normal', 3, 5)
  attr('sheet', 1, 8)
  g.setIndex(index)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { amount: { value: alpha } },
    vertexShader: `
       attribute float sheet;
       varying vec3 v,local,N;
       void main(){
          v=vec3(uv,sheet);
          local=position;
          N=normal;
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
       }`,
    fragmentShader: `
       uniform float amount;
       varying vec3 v,local,N;
       void main(){
          vec3 ray=cameraPosition-local;
          float d=length(ray);
          float angle=abs(dot(N,ray/d));
          float edge=smoothstep(.0,.181,min(v.x,1.-v.x));
          float blind=smoothstep(.002,.113,abs(fract(.64+v.x*3.67)-.5));
          float mist=.975-.058*cos(v.x*57.+v.z)*sin(86.*v.x);
          float alpha=edge*mix(.287,1.,blind)*mist;
          alpha*=smoothstep(.0,.11,v.y)*(1.-smoothstep(.12,1.,v.y));
          alpha*=smoothstep(.139,.531,angle)*smoothstep(.31,2.1,d);
          gl_FragColor=vec4(1.,.616,.281,alpha*amount);
       }`,
  })
  const o = mesh(scene, g, mat)
  o.castShadow = o.receiveShadow = false
  return o
}
