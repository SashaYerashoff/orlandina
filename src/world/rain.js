import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { asset, tex, TAU } from '../art/craft.js'
import { patch, vec } from '../art/shape.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, hypot } = Math
const shader = {
  name: 'Rain left on Riga rooftops',
  uniforms: {
    color: { value: new T.Color() },
    textureMatrix: { value: new T.Matrix4() },
    tDiffuse: { value: null },
    time: { value: 0 },
    sky: { value: null },
    live: { value: 0 },
    splash: { value: vec(0, 0, -1) },
  },
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 projected;
    varying vec3 world;
    varying vec2 local;
    void main(){
       projected=textureMatrix*vec4(position,1.);
       world=(modelMatrix*vec4(position,1.)).xyz;
       local=position.xy;
       gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
  fragmentShader: `
    varying vec4 projected;
    varying vec3 world;
    varying vec2 local;
    uniform sampler2D sky;
    uniform sampler2D tDiffuse;
    uniform float time;
    uniform float live;
    uniform vec3 splash;
    float wave(float r,float age){
       float delta=r-age*2.15;
       return exp(-34.*delta*delta)*cos(delta*37.2)*smoothstep(.0,.13,age)*(1.-smoothstep(.46,1.08,age));
    }
    void main(){
       float a=atan(local.y,local.x);
       float r=length(local);
       float d=r*(1.+.037*cos(a*8.)-.023*sin(a*13.)+.015*sin(5.*a+.4)+.007*cos(a*32.));
       float aa=clamp(fwidth(d),.001,.031);
       float mask=1.-smoothstep(.987-aa,1.+aa,d);
       if(mask<.03)discard;
       vec2 p=world.xz;
       vec2 dir=local-vec2(.257,-.182);
       vec2 at=world.xz-splash.xy;
       float impact=wave(length(at),clamp(splash.z,0.,1.1));
       float ring=wave(length(dir),mod(time+.496,3.83));
       vec2 noise=vec2(sin(p.x*19.+p.y*7.+time),cos(p.y*33.+time*2.57));
       vec2 ripples=noise*.008;
       ripples+=(.022*ring)*normalize(dir+.0001);
       ripples+=.142*impact*normalize(at+.0001);
       vec3 N=normalize(vec3(ripples.x,1.,ripples.y));
       vec3 V=normalize(cameraPosition-world);
       float edge=pow(1.-clamp(dot(N,V),.0,1.),3.);
       vec3 ray=reflect(-V,N);
       vec2 uv=vec2(.47+atan(ray.x,-ray.z)*.397,.56+.42*ray.y);
       uv.x=1.-abs(mod(uv.x,2.)-1.);
       vec3 backdrop=texture2D(sky,uv).rgb;
       vec3 tint=mix(vec3(.042,.291,.396),vec3(.093,.419,.611),edge);
       vec3 reflection=backdrop;
       if(live>.001){
          vec2 coords=projected.xy/max(.001,projected.w)+.203*ripples;
          reflection=mix(reflection,texture2D(tDiffuse,clamp(coords,.006,.994)).rgb,live*.916);
       }
       vec3 water=mix(tint,reflection,.584+edge*.28);
       float meniscus=smoothstep(.911,.987,d);
       float rim=(1.-smoothstep(.004,.023,abs(d-.952)));
       float glow=pow(max(0.,dot(ray,normalize(vec3(.53,.32,-.699)))),25.);
       float highlights=pow(max(0.,dot(ray,normalize(vec3(.33,.31,-.86)))),453.);
       water*=1.-.361*meniscus;
       water+=vec3(.347,.576,.687)*(.221*rim+.25*pow(abs(ring),3.)+.66*abs(impact));
       water+=vec3(1.,.844,.616)*(.674*glow+highlights*5.2);
       water+=vec3(.8,1.,1.)*.189*rim*max(.0,sin(a*7.+.367)*.63+.42);
       gl_FragColor=vec4(water,mask*(.942-.21*meniscus));
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
    }`,
}

function puddle(scene, m) {
  const sheet = new Reflector(new T.PlaneGeometry(2.28, 2.28), {
    clipBias: 0.00063,
    textureWidth: 576,
    textureHeight: 338,
    multisample: 0,
    shader,
  })
  sheet.camera.layers.set(1)
  sheet.camera.userData.isReflection = true
  const u = sheet.material.uniforms
  u.sky.value = tex('riga')
  sheet.rotation.x = -Math.PI * 0.5
  sheet.scale.set(m.rx, m.rz, 1)
  sheet.position.set(m.x, m.y + 0.034, m.z)
  sheet.material.transparent = true
  sheet.material.depthWrite = false
  sheet.renderOrder = -111
  scene.add(sheet)
  const paint = sheet.onBeforeRender
  sheet.onBeforeRender = function (renderer, scene, camera) {
    if (u.live.value > 0 && !renderer.extensions.has('EXT_color_buffer_float')) u.live.value = 0
    if (u.live.value > 0 && camera.position.y > sheet.position.y && !camera.userData.isReflection) {
      paint.call(this, renderer, scene, camera)
    }
  }
  const petals = petalScattering(scene, m)
  return { m, sheet, u, petals }
}
export const petalShape = () =>
  asset('petal-curled', () =>
    patch(
      5,
      6,
      (u, v) => {
        const radius = Math.pow(sin(Math.PI * v), 0.64)
        const mid = (u - 0.5) * 2
        return [
          0.37 * mid * radius,
          0.107 * (1 - v) + 0.116 * mid * mid - 0.046 * radius,
          v - 0.47 - 0.112 * Math.max(0, 1 - Math.abs(mid) * 1.8) * v ** 4,
        ]
      },
      true,
    ),
  )
function petalScattering(scene, m) {
  const mat = asset('wet-petals', () => new T.MeshStandardMaterial({ roughness: 0.357, side: T.DoubleSide }))
  const geo = petalShape()
  const petals = []
  const rng = randomSeed(m.f.index + 447)
  for (let i = 0; i < 8; i++) {
    const a = TAU * rng()
    const r = 0.287 + rng() * 0.577
    petals.push({ x: m.x + m.rx * r * sin(a), z: m.z + m.rz * r * cos(a), a, r, size: 0.074 + 0.089 * rng() })
  }
  const obj = new T.InstancedMesh(geo, mat, petals.length)
  obj.frustumCulled = false
  scene.add(obj)
  const node = new T.Object3D()
  const shades = [0xf7809e, 0xffeeee, 0xffccd8]
  for (let i = 0; i < petals.length; i++) obj.setColorAt(i, new T.Color(shades[i % 3]))
  return (t, visible) => {
    obj.visible = visible
    if (visible)
      for (const [i, p] of petals.entries()) {
        const tilt = 0.046 * sin(t * 4.328 + i * 0.51)
        node.position.set(
          p.x + 0.034 * sin(t * 1.551 + p.a),
          m.y + 0.043 + tilt * 0.027,
          p.z + 0.046 * cos(t * 1.347 + p.a),
        )
        node.rotation.set(0.16 * tilt, p.a + t * 0.189, tilt)
        node.scale.setScalar(p.size)
        node.updateMatrix()
        obj.setMatrixAt(i, node.matrix)
      }
    obj.instanceMatrix.needsUpdate = visible
  }
}

// Only the closest puddle needs the current mirrored view. More distant
// surfaces reflect the painted sky, then blend to the local roofs.
export class SpringRain {
  constructor(scene, level) {
    this.list = level.markers.filter((m) => m.type === 'puddle').map((m) => puddle(scene, m))
  }
  splash(p) {
    for (const { m, u } of this.list) {
      if (hypot(p.x - m.x, p.z - m.z) < 1.58) u.splash.value.set(p.x, p.z, 0)
    }
  }
  step(dt, t, p, quality) {
    let best = null,
      near = quality === 'high' ? 6.89 : 0
    for (const { m, sheet, u, petals } of this.list) {
      const dist = hypot(p.x - m.x, p.z - m.z)
      sheet.visible = dist < 31 && m.z - p.z < 7.174
      petals(t, sheet.visible)
      u.live.value = 0
      u.time.value = t + 0.892 * m.f.index
      if (u.splash.value.z >= 0) u.splash.value.z += dt
      if (sheet.visible && dist < near) {
        best = u
        near = dist
      }
    }
    if (best) best.live.value = Math.min(1, (6.89 - near) / 2.31)
  }
  dispose() {
    for (const { sheet } of this.list) sheet.getRenderTarget().dispose()
  }
}
