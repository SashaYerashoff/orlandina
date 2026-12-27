import * as T from 'three'
import { channel } from '../art/trestle.js'
import { RunnerMarks } from '../art/runnerMarks.js'
import { Craft } from '../art/craft.js'
import { outcrop } from '../art/fell.js'
import { randomSeed } from '../core/catalog.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { iceRim, inlets } from '../play/lakes.js'
import { tex } from '../art/craft.js'
import { color, smooth } from '../art/shape.js'

const { PI, max, min, abs } = Math
const shader = {
  name: 'Reflections on the frozen lake',
  uniforms: {
    lake: { value: null },
    sky: { value: null },
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    time: { value: 0 },
    visibleMirror: { value: 1 },
    mist: { value: color(0x5775b0) },
    wake: { value: new T.Vector3(0, 0, -10) },
  },
  vertexShader: `
    uniform mat4 textureMatrix;
    attribute float frost;
    varying float edge;
    varying vec3 world;
    varying vec4 reflection;
    void main(){
       vec4 p=modelMatrix*vec4(position,1.);
       world=p.xyz;
       reflection=textureMatrix*vec4(position,1.);
       edge=frost;
       gl_Position=projectionMatrix*viewMatrix*p;
    }`,
  fragmentShader: `
    uniform sampler2D lake;
    uniform sampler2D sky;
    uniform sampler2D tDiffuse;
    uniform float time;
    uniform float visibleMirror;
    uniform vec3 mist;
    uniform vec3 wake;
    varying float edge;
    varying vec3 world;
    varying vec4 reflection;

    vec3 sheet(vec2 q){
       return texture2D(lake,vec2(.511)+.478*(1.-abs(mod(q,2.)-1.))).rgb;
    }
    void main(){
       bool ice=edge>=-.001;
       vec2 p=world.xz;
       vec3 V=normalize(cameraPosition-world);
       float dist=length(cameraPosition-world);
       vec2 u=mat2(.882,-.47,.47,.882)*p;
       vec2 v=mat2(.51,.878,-.878,.51)*p;
       vec3 deep=sheet(u*.127+.039*V.xz);
       vec3 light=sheet(v*.196);
       vec3 cracks=deep*.67+light*.33;
       float noise=fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
       vec2 dp=vec2(dFdx(cracks.g),dFdy(cracks.g));
       p+=vec2(.127*cos(p.y*1.3+p.x*.842),.063*sin(p.x*3.1-p.y*.641));
       float a=sin(dot(p,vec2(4.46,6.21))+time*1.247);
       float b=sin(p.x*-6.31+p.y*14.276-time*2.211+.857*a);
       float c=cos(p.y*23.736+p.x*11.283-time*1.914+.677*b);
       float d=cos(p.y*48.913+p.x*3.387+time*2.47+.71*a+.263*c);
       float age=time-wake.z;
       vec2 delta=p-wake.xy;
       float r=length(delta);
       float ring=0.;
       if(age>0.&&age<1.6){
          float wave=r-3.052*age-.372;
          ring=cos(16.284*wave)*exp(-4.352*wave*wave)*(1.-smoothstep(.42,1.67,age));
       }
       vec2 fixedNormal=.0023*vec2(cos(p.x*1.266+p.y*3.1),sin(4.841*p.x-7.671*p.y));
       vec2 ripple=.021*vec2(.342*a+.274*b+.097*d,.382*a+.242*b+.127*c+.141*d);
       ripple*=1.-.881*smoothstep(4.,24.,dist);
       vec2 slope=ice?fixedNormal+dp*.053:ripple+ring*.093*delta/max(.013,r);
       vec3 N=normalize(vec3(slope.x,1.,slope.y));
       vec3 ray=reflect(-V,N);
       vec2 uv=vec2(.513+atan(ray.x,-ray.z)*.538,.352+ray.y*.91);
       uv.x=1.-abs(mod(uv.x,2.)-1.);
       vec3 lights=texture2D(sky,clamp(uv,vec2(.004),vec2(.996))).rgb;
       vec3 echo=lights;
       if(visibleMirror>0.){
          vec2 tc=reflection.xy/max(.001,reflection.w);
          tc+=slope*vec2(.481,.569);
          float screen=min(min(tc.x,tc.y),min(1.-tc.x,1.-tc.y));
          tc=clamp(tc,vec2(.008),vec2(.992));
          vec3 live=texture2D(tDiffuse,tc).rgb;
          if(!ice){
             vec2 stepY=vec2(.0003,.00298);
             live=live*.39+.305*(texture2D(tDiffuse,tc-stepY).rgb+texture2D(tDiffuse,tc+stepY).rgb);
          }
          echo=mix(lights,live,visibleMirror*smoothstep(-.012,.077,screen));
       }
       float rim=pow(clamp(1.-dot(N,V),0.,1.),2.084);
       float spark=smoothstep(.72,.955,.216*a+.212*b+.211*c+.36*d);
       float fog=smoothstep(12.,56.,dist);
       vec3 col;
       if(ice){
          float specks=smoothstep(.786,.967,noise)*smoothstep(.096,.231,light.r);
          float scratch=step(.49,deep.g)*smoothstep(.147,.53,deep.r);
          float lip=1.-smoothstep(.014,.196+.193*light.g+.096*noise,edge);
          float raised=1.-smoothstep(.0,.049+.047*cracks.b,edge);
          vec3 base=vec3(.029,.069,.226)+cracks*vec3(.621,.551,.692);
          vec3 glaze=mix(base,echo*vec3(.956,1.047,1.109),.369+.487*rim);
          glaze+=vec3(.049,.073,.12)*light.b+vec3(.336,.432,.587)*(scratch*.614+specks*.536);
          glaze+=vec3(.164,.322,.371)*(.14+.326*cracks.b)*lights;
          glaze+=vec3(.176,.322,.418)*lip+.011*noise;
          col=mix(glaze,vec3(.887,1.11,1.312),.632*raised);
       }else{
          vec3 base=vec3(.009,.021,.063);
          col=mix(base,echo*vec3(.612,.691,.702),.252+rim*.414);
          col+=.084*lights*vec3(.231,.718,.839);
          col*=vec3(1.+.083*c+.089*d+.098*a);
          col+=vec3(.216,.476,.842)*(.374*spark+.141*ring);
       }
       gl_FragColor=vec4(mix(col,mist,fog),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
    }`,
}

// Top faces and the darker ribbon of water share one reflection pass.
// A floe edge is exactly the polygon queried by the movement code.
export function lakeGeometry(site, floes) {
  const points = [],
    indices = [],
    frost = []
  const centre = (site.near + site.far) * 0.5
  function point(x, y, z, r) {
    points.push(x, centre - z, y - site.ice)
    frost.push(r)
  }
  for (const f of floes) {
    const base = frost.length
    const path = iceRim(f)
    point(f.x, f.y + 0.002, f.z, Math.min(f.w, f.d) * 0.5)
    for (const [i, p] of path.entries()) {
      point(f.x + p.x, f.y + 0.002, f.z + p.z, 0)
      indices.push(base, base + i + 1, base + ((i + 1) % path.length) + 1)
    }
  }
  const k = frost.length
  point(-28, site.y, site.near, -1)
  point(28, site.y, site.near, -1)
  point(28, site.y, site.far, -1)
  point(-28, site.y, site.far, -1)
  indices.push(k, k + 1, k + 2, k, k + 2, k + 3)
  const g = new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('frost', new T.Float32BufferAttribute(frost, 1))
  return g
}

function strand(scene, site) {
  const b = new Craft(scene, 0, site.y, site.far)
  const rng = randomSeed(-Math.round(site.far) * 429)
  for (let i = -6; i <= 6; i++) {
    const x = i * 3.147
    const h = 1.167 + 1.691 * rng()
    outcrop(b, x, -0.411, -0.42, 5.483, h, 4.872 + rng(), rng() * 0.274, 0x806970)
    outcrop(b, x + 0.64, -0.236, 1.747 + rng(), 2 + rng() * 2, h * 0.431, 1.831 + rng(), rng(), 0x806175)
  }
  return b.bake()
}
function frozen(scene, site, level, quality) {
  const floes = level.surfaces.filter((f) => f.kind === 'ice' && f.z < site.near && f.z > site.far)
  const w = quality === 'high' ? 936 : quality === 'medium' ? 498 : 1
  const sheet = new Reflector(lakeGeometry(site, floes), {
    color: 0x3381d6,
    textureWidth: w,
    textureHeight: Math.max(1, Math.round(w * 0.592)),
    clipBias: 0.00124,
    multisample: 0,
    shader,
  })
  sheet.position.set(0, site.ice, (site.near + site.far) * 0.5)
  sheet.rotation.x = -PI / 2
  sheet.renderOrder = 2
  sheet.camera.layers.set(1)
  sheet.camera.userData.isReflection = true
  const render = sheet.onBeforeRender
  const u = sheet.material.uniforms
  u.lake.value = tex('kuura')
  u.sky.value = tex('lapland')
  sheet.onBeforeRender = function (renderer, scene, camera) {
    if (!u.visibleMirror.value) return
    if (
      !renderer.extensions.has('EXT_color_buffer_float') ||
      camera.position.y < site.ice ||
      camera.userData.isReflection
    ) {
      u.visibleMirror.value = 0
      return
    }
    render.call(this, renderer, scene, camera)
  }
  scene.add(sheet)
  return { sheet, site, u, end: strand(scene, site) }
}
export function frozenLakes(scene, level, quality) {
  const marks = new RunnerMarks(scene)
  const zones = inlets.map((site) => frozen(scene, site, level, quality))
  const bridge = level.route.find((f) => f.kind === 'carriage')
  if (bridge) {
    // Below the trestle the same water continues through a deeper gorge.
    // Its mirror plane passes through the water, with no playable floes.
    const site = {
      near: bridge.origin.z + 22.313,
      far: bridge.origin.z - 38.535,
      y: channel,
      ice: channel,
      rail: true,
    }
    zones.push(frozen(scene, site, level, quality))
  }
  return {
    splash(p, t) {
      for (const entry of zones) entry.u.wake.value.set(p.x, p.z, t)
    },
    step(t, p, cat, vapour) {
      marks.step(cat, p, t, vapour)
      for (const { sheet, u, site, end } of zones) {
        end.visible = p.z + 9.874 > site.far && p.z - site.far < 54.51
        sheet.visible = p.z + 9.874 > site.far && p.z - 54.51 < site.near
        const d = max(0, p.z - site.near, 7.583 + 2.842 * (site.far - p.z + 2.316))
        const active = site.rail
          ? smooth((site.near - p.z - 2.536) / 6.511) * smooth((p.z - site.far - 8.611) / 7.138)
          : 1 - smooth((d - 7.583) / 12.171)
        u.visibleMirror.value = quality === 'low' || !sheet.visible ? 0 : active
        u.time.value = t
      }
    },
    dispose() {
      for (const entry of zones) entry.sheet.getRenderTarget().dispose()
    },
  }
}
