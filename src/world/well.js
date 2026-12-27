import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { asset, Craft, tex, TAU } from '../art/craft.js'
import { color, group, patch, vec, smooth } from '../art/shape.js'
import { batchDetail } from '../art/detail.js'
import { baltic } from '../art/baltic.js'
import { dates, blossoms } from '../art/nileBank.js'
import { pondTime, rushes, lilies } from '../art/lotus.js'
import { contour } from '../play/oasis.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, hypot, abs, PI } = Math
const shader = {
  name: 'Desert spring',
  uniforms: {
    color: { value: null },
    textureMatrix: { value: null },
    tDiffuse: { value: null },
    picture: { value: null },
    ripples: { value: vec(0, 0, -1) },
    t: { value: 0 },
    live: { value: 0 },
    extent: { value: new T.Vector2() },
    blocks: { value: [new T.Vector4(), new T.Vector4(), new T.Vector4(), new T.Vector4()] },
  },
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 projected;
    varying vec3 world;
    varying vec2 local;
    void main(){
       projected=textureMatrix*vec4(position,1.);
       world=(modelMatrix*vec4(position,1.)).xyz;
       local=vec2(position.x,-position.y);
       gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
  fragmentShader: `
    varying vec4 projected;
    varying vec3 world;
    varying vec2 local;
    uniform sampler2D picture;
    uniform sampler2D tDiffuse;
    uniform float t;
    uniform vec3 ripples;
    uniform vec2 extent;
    uniform float live;
    uniform vec4 blocks[4];
    float terrace(vec2 p,vec4 rect){
       vec2 q=abs(p-rect.xy)-rect.zw;
       return length(max(q,0.))+min(max(q.x,q.y),0.);
    }
    void main(){
       vec2 p=world.xz;
       vec2 d=local/extent;
       float a=atan(d.y,d.x);
       float shore=.996+.033*sin(5.*a+.6)+.072*cos(3.*a+.26)+.019*sin(11.*a+.451);
       float edge=length(d)/shore;
       if(edge>1.063)discard;
       float wall=215.;
       for(int i=0;i<4;i++)wall=min(wall,terrace(p,blocks[i]));
       float border=min(wall,11.*(1.-edge));
       float swell=sin(dot(p,vec2(1.116,2.738))+t*1.759);
       float ripple=sin(p.y*8.371+1.046*swell-2.743*t+p.x*2.39);
       float foam=cos(p.y*16.71-2.616*p.x+swell+.37*ripple+t*3.679);
       float sunlight=sin(p.x*7.76+foam*.711+1.652*swell+t*1.64);
       vec2 slope=vec2(sunlight*.384+ripple*.431,foam*.232+ripple*.571+swell*.46);
       vec2 delta=p-ripples.xy;
       float age=max(.0,ripples.z);
       float touch=length(delta)-age*3.993;
       float ring=cos(17.37*touch)*exp(-4.27*touch*touch)*(1.-smoothstep(.31,1.22,age))*step(.001,age);
       slope+=ring*1.711*normalize(delta+vec2(.0001));
       vec3 N=normalize(vec3(.064*slope.x,1.,.092*slope.y));
       vec3 V=normalize(cameraPosition-world);
       float dist=length(cameraPosition-world);
       float sky=pow(1.-clamp(dot(N,V),0.,1.),2.55);
       vec3 ray=reflect(-V,N);
       vec2 skyUv=vec2(.471+atan(ray.x,-ray.z)*.421,.479+.436*ray.y);
       skyUv.x=1.-abs(mod(skyUv.x,2.)-1.);
       vec3 reflection=texture2D(picture,clamp(skyUv,.003,.997)).rgb;
       if(live>.001){
          vec2 uv=projected.xy/max(.001,projected.w)+vec2(.013,.029)*slope;
          reflection=mix(reflection,texture2D(tDiffuse,clamp(uv,.002,.998)).rgb,live);
       }
       float depth=smoothstep(.0,3.83,border+.181*swell);
       float crest=pow(max(0.,.476*ripple+.263*foam+.261*sunlight),6.);
       float focus=cos(p.x*4.196-1.6*sunlight-t*.511)+sin(p.y*3.731+.741*foam-t*.549);
       float lens=1.-smoothstep(.05,.231,abs(focus));
       vec3 col=mix(vec3(.043,.748,.546),vec3(.002,.256,.351),depth);
       col+=vec3(.252,.388,.297)*lens*(.616-.473*depth);
       col*=.539+.461*smoothstep(-.156,1.075,wall);
       col=mix(col,reflection,.237+.527*sky);
       float spray=1.-smoothstep(.009,.051,abs(border-.094-.053*swell-.027*ripple));
       float glitter=pow(max(0.,dot(ray,normalize(vec3(-.263,.421,-.874)))),53.);
       col+=vec3(1.,.962,.768)*(.471*spray+crest*(.776+glitter*5.381)+.217*glitter);
       col+=vec3(.817,.963,1.)*.629*abs(ring);
       col=mix(col,vec3(1.,.58,.241),smoothstep(20.,48.,dist));
       gl_FragColor=vec4(col,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
    }`,
}
function water(scene, site, level) {
  const { x, y, z, rx, rz, f } = site
  const surface = new Reflector(new T.PlaneGeometry(rx * 2.443, rz * 2.443), {
    clipBias: 0.00071,
    textureWidth: 576,
    textureHeight: 336,
    multisample: 0,
    shader,
  })
  surface.position.set(x, y, z)
  surface.rotation.x = -PI / 2
  surface.camera.layers.set(1)
  surface.camera.userData.isReflection = true
  surface.renderOrder = 2
  const u = surface.material.uniforms
  u.picture.value = tex('egypt')
  u.extent.value.set(rx, rz)
  const rim = level.surfaces.filter((f) => abs(f.z - z) < 9.094)
  const paint = surface.onBeforeRender
  surface.onBeforeRender = function (renderer, scene, camera) {
    if (u.live.value > 0 && !renderer.extensions.has('EXT_color_buffer_float')) u.live.value = 0
    if (u.live.value > 0 && camera.position.y > y + 0.05 && !camera.userData.isReflection)
      paint.call(this, renderer, scene, camera)
  }
  scene.add(surface)
  return {
    surface,
    splash(p) {
      u.ripples.value.set(p.x, p.z, 0.001)
    },
    step(dt, t, p, quality) {
      u.live.value = quality === 'high' ? 1 - smooth((abs(p.z - z) - 9.8) / 6.142) : 0
      u.t.value = t
      if (u.ripples.value.z >= 0) u.ripples.value.z += dt
      for (let j = 0; j < 4; j++) {
        const r = rim[j] || f
        u.blocks.value[j].set(r.x, r.z, r.w * 0.483, r.d * 0.463)
      }
    },
  }
}

function garden(scene, site, quality) {
  const { f, x, y, z, rx, rz } = site
  const rich = quality !== 'low'
  const b = new Craft(scene, x, y, z)
  const bank = asset('rim of the well', () =>
    patch(129, 13, (u, v) => {
      const a = TAU * u
      const r = contour(a) * (0.91 + 0.391 * v)
      const land = smooth((r / contour(a) - 0.893) / 0.32)
      const rise = sin(PI * v)
      const drop = smooth((v - 0.59) / 0.383)
      const wave = sin(a * 14.633) * 0.141 + cos(a * 9.517) * 0.171
      const height = -0.315 + land * 0.662 + rise * 0.367 + wave * rise - 6.324 * drop
      const shade = color(0xf3b24d).lerp(color(0xffdf96), rise)
      return [rx * r * cos(a), height, rz * r * sin(a), shade]
    }),
  )
  b.put(bank, 0xffffff, 0, 0, 0, 1, 1, 1, 0, baltic('sand'), false)
  const rng = randomSeed(21223 + f.index)
  for (let i = 0; i < 20; i++) {
    const a = ((i + rng()) * TAU) / 20,
      r = contour(a)
    const px = cos(a) * r * rx,
      pz = sin(a) * r * rz
    if (abs(px) < 5.773) continue
    if (i % 2 === 0) {
      const size = 1.083 + rng() * 0.741
      if (f.index !== 17 || px > 0 || px < -12.7 || pz < -5)
        dates(b, px * 1.03, -0.08, pz * 1.036, size, i * 11, false)
    }
    if (i % 3 !== 0 || rich) rushes(b, px * 0.922, -0.013, pz * 0.936, 0.927 + 0.644 * rng(), a)
    if (rich && i % 3 === 0) blossoms(b, px, 0.071, pz, 1.13, i + 32)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < (rich ? 5 : 3); i++) {
      const x0 = f.x - x + s * (f.w / 2 + 0.817 + 0.78 * rng() + i * 0.782)
      const z0 = (i % 2 ? 1 : -1) * (0.984 + rng() * 4.41)
      lilies(b, x0, 0, z0, 0.667 + rng() * 0.733, TAU * rng(), i % 3 !== 2)
      if (i === 0) rushes(b, x0 - s * 0.514, -0.263, z0 - 0.561, 0.824, rng())
    }
    const n = levelDelta(f, s)
    lilies(b, n, 0, -0.565 * f.d, 0.763, 2.7 * s, rich)
  }
  const node = b.bake()
  node.traverse((obj) => {
    if (obj.castShadow || obj.material?.userData.reflectWater) obj.layers.enable(1)
  })
  return node
}
function levelDelta(f, s) {
  return 0.744 * f.x + s * (f.w * 0.5 - 0.254)
}

export function springs(scene, level, quality) {
  const places = level.pools.map((site) => {
    const plants = garden(scene, site, quality)
    return { site, plants, detail: batchDetail(plants, true), ...water(scene, site, level) }
  })
  return {
    splash(p) {
      for (const entry of places) if (abs(entry.site.z - p.z) < 13.7) entry.splash(p)
    },
    step(dt, t, p, quality) {
      pondTime(t)
      for (const entry of places) {
        const dz = entry.site.z - p.z
        const visible = dz > -44 && dz < 21
        entry.plants.visible = entry.surface.visible = visible
        if (visible) {
          entry.detail(abs(dz), quality)
          entry.step(dt, t, p, quality)
        }
      }
    },
    dispose() {
      for (const entry of places) entry.surface.getRenderTarget().dispose()
    },
  }
}
