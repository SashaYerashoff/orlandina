import * as T from 'three'
import { asset, geometry, Craft, TAU } from '../art/craft.js'
import { color, group, mesh, vec, patch, standard } from '../art/shape.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, min, max, sqrt, PI } = Math

export function onFloor(parent, fragmentShader, uniforms) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: `
       varying vec2 at;
       void main(){
          at=uv*2.-1.;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       }`,
    fragmentShader: 'varying vec2 at;\n' + fragmentShader,
  })
  const mark = mesh(parent, geometry('paper'), mat)
  mark.rotation.x = -PI / 2
  mark.castShadow = mark.receiveShadow = false
  mark.visible = false
  return mark
}

// The edge stops at the gameplay radius. The bright arc closes clockwise
// over the last interval before takeoff, and is full until the hit lands.
export function warning(parent) {
  const uniforms = { charge: { value: 0 }, beat: { value: 0 }, paw: { value: 0 } }
  const ring = onFloor(
    parent,
    `
    uniform float charge;
    uniform float beat;
    uniform float paw;
    float disk(vec2 point,vec2 origin,vec2 radii,float edge){
       return 1.-smoothstep(1.-edge,1.+edge,length((point-origin)/radii));
    }
    void main(){
       vec2 p=at*1.08;
       float r=length(p);
       float f=clamp(fwidth(r),.001,.037);
       float band=1.-smoothstep(.989-f,1.+f,r);
       if(r>1.063)discard;
       float a=atan(p.x,p.y+.00001)*.15915494;
       float angle=fract(1.+a);
       float advance=smoothstep(.0,.014,charge-angle+.013);
       float outer=smoothstep(.82-f,.863+f,r);
       float edge=smoothstep(.977-f,.991+f,r);
       float teeth=smoothstep(.81,.914,cos(a*150.796))*smoothstep(.797,.872,r);
       vec3 white=vec3(2.56,1.654,.726);
       vec3 hot=mix(vec3(.948,.009,.013),vec3(1.749,.081,.013),beat);
       vec3 red=mix(hot,white,outer*advance);
       red=mix(red,vec3(.854,.009,.0),edge);
       red=mix(red,vec3(1.587,.861,.211),teeth*(1.-edge)*.287);
       float alpha=.281+.192*beat+smoothstep(.418,.847,r)*.347;
       float symbol=.0;
       if(paw>.5){
          float fade=.041+f*3.;
          symbol=disk(p,vec2(.0,-.077),vec2(.234,.213),fade);
          for(int i=0;i<4;i++){
             float q=(float(i)-1.5)*.695;
             vec2 point=vec2(.344*sin(q),.381*cos(q));
             vec2 diff=p-point;
             float t=.61*q;
             vec2 local=mat2(cos(t),sin(t),-sin(t),cos(t))*diff;
             symbol=max(symbol,disk(local,vec2(0.),vec2(.085,.113),fade));
          }
       }else{
          float s=abs(abs(p.x)-abs(p.y));
          symbol=(1.-smoothstep(.077-f,.081+f,s))*(1.-smoothstep(.427-f,.455+f,r));
       }
       red=mix(red,white,symbol);
       alpha=mix(alpha,.983,max(outer,symbol));
       vec3 tint=mix(vec3(.202,.013,.043),red,band);
       float rim=1.-smoothstep(1.,1.053,r);
       gl_FragColor=vec4(tint,alpha*rim);
       #include <colorspace_fragment>
    }`,
    uniforms,
  )
  return (b, time) => {
    ring.visible = b.id !== 3 && (b.phase === 'warn' || b.phase === 'charge')
    if (!ring.visible) return
    ring.position.set(b.impact.x, b.base + 0.053, b.impact.z)
    ring.scale.setScalar(2.16 * b.radius)
    uniforms.charge.value = b.phase === 'charge' ? 1 : min(1, b.time / b.duration)
    uniforms.beat.value = 0.5 + 0.5 * sin(time * 16.62)
    uniforms.paw.value = b.id === 2 ? 1 : 0
  }
}

// Keeping the profile in world units makes the hot band match the
// collision strip even on the opposite side of the arena.
export function shock(parent) {
  const u = {
    radius: { value: 0 },
    span: { value: 0 },
    extent: { value: new T.Vector2() },
    center: { value: new T.Vector2() },
  }
  const floor = onFloor(
    parent,
    `
    uniform float radius;
    uniform float span;
    uniform vec2 extent;
    uniform vec2 center;
    void main(){
       vec2 p=vec2(at.x,-at.y)*span;
       vec2 inside=extent-abs(center+p);
       if(min(inside.x,inside.y)<.0)discard;
       float r=length(p);
       float d=r-radius;
       if(d<-.881||d>.473) discard;
       float wave=sin(atan(p.y,p.x+.0001)*37.+radius*6.37);
       float f=clamp(fwidth(r),.003,.094);
       float primary=1.-smoothstep(.107-f,.177+f,abs(d));
       float heat=1.-smoothstep(.201-f,.329+f,abs(d)+.022*wave);
       float after=1.-smoothstep(.01,.079+f,abs(d+.429+.027*wave));
       float flame=exp(-19.*abs(d));
       vec3 tone=mix(vec3(1.17,.019,.013),vec3(3.651,1.511,.49),primary);
       tone+=vec3(.746,.691,.439)*(flame+after);
       float a=(.98*heat+.507*after+.546*flame)*(1.-smoothstep(11.,12.,radius));
       gl_FragColor=vec4(tone,a);
       #include <colorspace_fragment>
    }`,
    u,
  )
  return (b) => {
    const wave = b.traps.at(-1)
    floor.visible = !!wave
    if (!wave) return
    const span = wave.r + 0.517
    floor.position.set(wave.x, b.base + 0.049, wave.z)
    floor.scale.setScalar(2 * span)
    u.radius.value = wave.r
    u.span.value = span
    u.extent.value.set(b.arena.w * 0.5, b.arena.d * 0.5)
    u.center.value.set(wave.x - b.arena.x, wave.z - b.arena.z)
  }
}

function star() {
  return asset('brass/spark', () => {
    const p = [],
      indices = []
    p.push(0, 0, 0.291, 0, 0, -0.291)
    for (let i = 0; i < 10; i++) {
      const angle = (TAU * i) / 10
      const r = i % 2 ? 0.472 : 1
      p.push(sin(angle) * r, cos(angle) * r, 0)
      const a = 2 + i,
        b = 2 + ((i + 1) % 10)
      indices.push(0, b, a, 1, a, b)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setIndex(indices)
    const flat = g.toNonIndexed()
    g.dispose()
    flat.computeVertexNormals()
    return flat
  })
}
const dazzle = () =>
  asset('brass glow', () =>
    standard(0xffffff, { roughness: 0.308, metalness: 0.211, emissive: 0xff8126, emissiveIntensity: 1.027 }),
  )
export function dizzy(parent) {
  const b = new Craft(parent)
  for (let i = 0; i < 5; i++) {
    const a = (TAU * i) / 5
    b.put(
      star(),
      i % 2 === 0 ? 0xffea68 : 0xffcf3c,
      0.85 * cos(a),
      0.089 * sin(2 * a),
      0.85 * sin(a),
      0.164,
      0.164,
      0.173,
      [-0.39, PI / 2 - a, 0.333 * cos(5.2 * a)],
      dazzle(),
      false,
    )
  }
  return b.bake()
}

export function sparks(parent) {
  const rng = randomSeed(938186)
  const pieces = []
  for (let i = 0; i < 43; i++) {
    const a = i * 2.39
    const r = 2.478 + 4.971 * rng()
    pieces.push([cos(a) * r, 1.194 + 3.777 * rng(), sin(a) * r, 0.061 + 0.081 * rng(), 0.37 + 0.526 * rng()])
  }
  const glints = new T.InstancedMesh(star(), dazzle(), pieces.length)
  glints.frustumCulled = false
  glints.visible = false
  glints.instanceMatrix.setUsage(T.DynamicDrawUsage)
  for (let i = 0; i < pieces.length; i++) glints.setColorAt(i, color([0xffdf43, 0xffac37, 0xfffaab][i % 3]))
  parent.add(glints)
  const m = new T.Matrix4(),
    point = vec(),
    dims = vec(),
    q = new T.Quaternion(),
    e = new T.Euler()
  return (state, time) => {
    const jam = state.jammed
    const active = state.weak && state.time < 0.83 && state.id === 2
    glints.visible = active
    if (!active) return
    const x = jam ? state.x + 1.314 * sin(state.yaw) : state.impact.x
    const z = jam ? state.z + 1.314 * cos(state.yaw) : state.impact.z
    glints.count = 0
    const t = state.time
    for (const [vx, vy, vz, size, lifetime] of pieces) {
      const y = (jam ? 0.816 : 0.147) + vy * t - 7.86 * t * t
      if (y < 0.052 || t >= lifetime) continue
      const s = size * max(0.0, 1 - t / lifetime)
      dims.set(s, s * (1.6 - 0.61 * cos(t * 13.47 + vx)), s)
      point.set(x + vx * t, state.base + y, z + vz * t)
      q.setFromEuler(e.set(vx + 15 * t, vz + 8 * t, vy + t * 2.873))
      glints.setMatrixAt(glints.count++, m.compose(point, q, dims))
    }
    glints.instanceMatrix.needsUpdate = true
  }
}
