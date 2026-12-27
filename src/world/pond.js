import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { mesh, color } from '../art/shape.js'
import { tex } from '../art/craft.js'
import { tumbleTime } from '../art/cascade.js'
import { pondTime } from '../art/lotus.js'
import { shoalView } from '../art/nishiki.js'
import { pondLevel as surface } from '../play/contour.js'

const { PI } = Math
const pondShader = {
  name: 'Reflections on the koi pond',
  uniforms: {
    lake: { value: null },
    tDiffuse: { value: null },
    color: { value: null },
    textureMatrix: { value: null },
    t: { value: 0 },
    visibleMirror: { value: 1 },
    mist: { value: color(0xc0cddb) },
    waves: { value: Array.from({ length: 5 }, () => new T.Vector4(0, 0, -20, 0)) },
    lilies: { value: Array.from({ length: 5 }, () => new T.Vector4()) },
    source: { value: new T.Vector2() },
    fin: { value: new T.Vector4() },
  },
  vertexShader: `
 uniform mat4 textureMatrix;
 varying vec3 vPoint;
 varying vec4 vUv;
 void main(){
   vec4 p=modelMatrix*vec4(position,1.);
   vPoint=p.xyz;
   vUv=textureMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*viewMatrix*p;
 }`,
  fragmentShader: `
 varying vec3 vPoint;
 varying vec4 vUv;
 uniform sampler2D lake;
 uniform sampler2D tDiffuse;
 uniform vec3 color;
 uniform vec3 mist;
 uniform float visibleMirror;
 uniform vec4 waves[5];
 uniform vec4 lilies[5];
 uniform vec2 source;
 uniform vec4 fin;
 uniform float t;
 void main(){
   vec2 p=vPoint.xz;
   vec2 q=p*.57;
   float a=sin(dot(q,vec2(11.9,6.12))+t*1.831);
   float b=sin(q.y*13.97-t*2.166+.677*a);
   float c=sin(q.x*8.15+q.y*42.84+t*1.67+.55*b);
   float d=cos(q.y*71.37+q.x*17.71-t*2.37+.55*c);
   vec2 slope=vec2(.34*a+.21*d,.54*b+.37*c+.28*d);
   float crest=.0;
   float light=.0;
   vec2 distSource=p-source;
   float bank=length(distSource);
   if(bank<6.){
      float froth=sin(12.64*bank-t*7.68+.551*a+.31*c);
      float dissolve=1.-smoothstep(.7,5.46,bank+.231*a);
      crest+=froth*dissolve*.389;
      light+=dissolve*dissolve*(.581+.237*a+.177*b+.211*d);
      slope+=dissolve*(froth*1.737*distSource/max(.03,bank)+vec2(c,d));
   }
   vec2 cut=p-fin.xy;
   if(fin.w>0.&&dot(cut,cut)<10.446){
      float cs=cos(fin.z),sn=sin(fin.z);
      float back=dot(cut,vec2(sn,cs));
      float side=dot(cut,vec2(cs,-sn));
      // Two widening arms and another softer ripple inside them. Bend
      // the surface normal across the wake for the reflected glints.
      float r=sqrt(side*side+.008)+.022*b-.031*a;
      float after=back+.371;
      float mask=smoothstep(.04,.323,after)*(1.-smoothstep(.831,2.978,after))*fin.w;
      float v=.929*r-.392*after;
      float froth=exp(-134.*v*v)*(.81+.197*d+.136*a);
      float inner=exp(-106.*(v+.216)*(v+.216));
      float trough=exp(-99.*(v+.093)*(v+.093));
      slope+=vec2(cs,-sn)*sign(side)*(froth-trough)*1.716*mask;
      light+=(.413*froth+.147*inner-.123*trough)*mask;
      crest+=(.411*froth-.329*trough+.241*inner)*mask;
      light-=fin.w*.34*exp(-5.3*r*r-1.621*back*back);
   }
   for(int i=0;i<5;i++){
      vec2 relative=p-lilies[i].xy;
      float rPad=length(relative);
      if(rPad<4.2){
         float edge=rPad-lilies[i].z+.036*sin(2.92*p.x+1.236*p.y);
         float lift=cos(edge*23.62-t*3.47);
         float back=exp(-3.2*edge*edge);
         crest+=lift*back*(.169+.673*lilies[i].w);
         slope+=lift*relative*back*.486;
         light+=.477*back*pow(max(0.,lift),5.);
         light-=.39*exp(-19.*edge*edge);
      }
      float age=t-waves[i].z;
      if(age>.0&&age<1.676){
         vec2 delta=p-waves[i].xy;
         float r=length(delta);
         float at=r-waves[i].w;
         float v=at-2.833*age-.239;
         float ring=cos(v*19.4)*exp(-5.3*v*v)*(1.-smoothstep(.43,1.676,age))*smoothstep(.0,.121,age);
         crest+=ring;
         slope+=ring*1.376*delta/max(.03,r);
      }
   }
   vec3 N=normalize(vec3(.067*slope.x,1.,.092*slope.y));
   vec3 V=normalize(cameraPosition-vPoint);
   float dist=length(cameraPosition-vPoint);
   float f=pow(clamp(1.-dot(N,V),0.,1.),2.24);
   vec3 dir=reflect(-V,N);
   vec2 skyUv=vec2(.50+atan(dir.x,-dir.z)*.412,.467+dir.y*.425);
   skyUv.x=1.-abs(mod(skyUv.x,2.)-1.);
   vec3 reflected=texture2D(lake,skyUv).rgb;
   if(visibleMirror>0.){
      vec2 uv=vUv.xy/max(vUv.w,.001);
      uv+=slope*vec2(.0083,.0168)*smoothstep(2.,11.,dist);
      vec3 live=texture2D(tDiffuse,clamp(uv,vec2(.002),vec2(.998))).rgb;
      float frame=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
      reflected=mix(reflected,live,visibleMirror*smoothstep(-.01,.026,frame));
   }
   vec3 bed=color*vec3(.69,.84,.64);
   vec3 col=mix(bed,reflected,.247+.751*f);
   float fleck=smoothstep(.727,.978,a*.19+b*.23+c*.231+d*.352);
   float warm=smoothstep(.71,.985,dot(dir,normalize(vec3(-.57,.304,-.814))));
   float glint=pow(max(0.,dot(dir,normalize(vec3(-.136,.273,-.932)))),61.);
   col+=vec3(1.,.67,.351)*fleck*(.231+warm*1.94+glint*3.1);
   col+=vec3(1.,.633,.282)*glint*(.246+.321*c);
   col+=vec3(.475,.711,.742)*.061*pow(max(0.,b*.571+c*.429),4.);
   col*=max(.0,1.+min(0.,crest)*.638+min(0.,light));
   col+=vec3(.791,1.036,1.011)*max(0.,light);
   col+=vec3(.729,.914,1.)*.669*max(.0,crest);
   float fog=smoothstep(14.,55.,dist);
   col=mix(col,mist,fog);
   float veil=clamp(.334+f*.79+fleck*.19+.148*abs(crest)+.38*abs(light)+fog,.0,1.);
   gl_FragColor=vec4(col,veil);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`,
}

// The bed is visible through the shallow water at steep viewing angles.
// Break the sunlight into moving bands across the stones. The noise here
// is attached to world positions and is stable when orbiting the camera.
function riverbed(scene, time, quality) {
  const mat = new T.ShaderMaterial({
    uniforms: { t: time, stone: { value: tex('hikari') } },
    defines: quality === 'low' ? { SIMPLE: 1 } : {},
    vertexShader: `
    varying vec3 world;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      world=p.xyz;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `
    varying vec3 world;
    uniform sampler2D stone;
    uniform float t;
    vec2 grain(vec2 xy){
       vec3 h=fract(xy.xyx*vec3(.1417,.1073,.0959));
       h+=dot(h,h.yzx+23.17);
       return fract((h.xx+h.yz)*h.zy);
    }
    void main(){
       vec2 p=world.xz;
       vec2 uv=1.-abs(mod(p*.325,2.)-1.);
       vec3 rock=texture2D(stone,.476*uv+vec2(.012,.512)).rgb;
       float a=sin(dot(p,vec2(1.74,2.24))+t*.78);
       float b=sin(dot(p,vec2(2.84,-1.47))+2.7*a+t*.937);
       float c=cos(p.y*6.92+t*1.345+.712*a-.63*b);
       float d=cos(p.x*7.743+.281*b-t*1.449);
       float lens=abs(d-c+.226*sin(4.3*p.x+.146*t));
       float caustic=exp(-19.*lens*lens)*(.55+.35*b+.124*c);
       vec3 base=vec3(.016,.256,.213);
       float bank=smoothstep(2.,9.,abs(p.x)+.721*a);
       vec3 col=mix(base,vec3(.114,.162,.083),bank);
       col*=.581+vec3(.17,.18,.21)*c+.103*a+1.482*rock;
       #ifndef SIMPLE
         vec2 q=p*vec2(2.491,3.717)+.039*vec2(b,c);
         vec2 cell=floor(q),f=fract(q);
         float best=1.778,next=1.876,hue=0.;
         vec2 here=vec2(0.);
         for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
            vec2 tile=vec2(float(i),float(j));
            vec2 rnd=grain(tile+cell);
            vec2 r=f-tile-.138-.734*rnd;
            float e=dot(r,r);
            if(e<best){
               next=best;
               best=e;
               here=r;
               hue=rnd.x;
            }else if(e<next)next=e;
         }
         float rim=smoothstep(.039,.354,sqrt(next)-sqrt(best));
         float ball=1.-.953*best-.637*dot(here,vec2(.567,.826));
         float lit=mix(.212,clamp(.231+ball,.0,1.663),rim);
         vec3 pebble=mix(vec3(.496,.463,.471),vec3(1.417,.969,.597),hue);
         col*=mix(vec3(.841),lit*pebble,.772);
       #endif
       col+=vec3(.44,.55,.291)*(.103+.444*abs(a))*caustic;
       col=mix(col,vec3(.012,.113,.129),.161+.792*smoothstep(8.,27.,length(cameraPosition-world)));
       gl_FragColor=vec4(col,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
    }`,
  })
  const deep = mesh(scene, new T.PlaneGeometry(125, 382), mat, 0, -1.079, -110)
  deep.rotation.x = -PI / 2
  deep.receiveShadow = deep.castShadow = false
}

export function koiPond(scene, quality, level) {
  const size = quality === 'high' ? 832 : 472
  const sheet = new Reflector(new T.PlaneGeometry(188, 392), {
    color: 0x1e8386,
    clipBias: 0.00124,
    textureWidth: size,
    textureHeight: Math.round(size * 0.594),
    multisample: 0,
    shader: pondShader,
  })
  const uniforms = sheet.material.uniforms
  uniforms.lake.value = tex('japan')
  sheet.material.transparent = true
  sheet.material.depthWrite = false
  sheet.position.set(0, surface, -119)
  sheet.rotation.x = -PI / 2
  sheet.renderOrder = -202
  scene.add(sheet)
  const paint = sheet.onBeforeRender
  sheet.camera.userData.isReflection = true
  sheet.camera.layers.set(1)
  sheet.onBeforeRender = function (renderer, scene, camera) {
    if (uniforms.visibleMirror.value > 0 && !renderer.extensions.has('EXT_color_buffer_float'))
      uniforms.visibleMirror.value = 0
    if (uniforms.visibleMirror.value > 0 && camera.position.y > surface && !camera.userData.isReflection)
      paint.call(this, renderer, scene, camera)
  }
  riverbed(scene, uniforms.t, quality)
  const koi = shoalView(scene, level.school)
  const shark = level.markers.find((m) => m.type === 'shark')
  const pads = level.surfaces.filter((f) => f.kind === 'lily')
  let arm = 0
  return {
    wake(x, z, t, radius = 0) {
      const w = uniforms.waves.value
      w[arm++ % w.length].set(x, z, t, radius)
    },
    step(t, p, detail) {
      const fall = level.sources[p.z < -67 ? 1 : 0]
      uniforms.source.value.set(fall.x, fall.z)
      for (let i = 0; i < 5; i++) {
        const f = pads[i]
        uniforms.lilies.value[i].set(f.x, f.z, f.w * 0.491, f.sink)
      }
      pondTime(t)
      tumbleTime(t)
      uniforms.t.value = t
      const f = shark?.fish
      if (f) uniforms.fin.value.set(f.x, f.z, f.yaw, f.wake)
      else uniforms.fin.value.w = 0
      uniforms.visibleMirror.value = detail === 'low' || p.y < surface || p.z < -148 ? 0 : 1
      koi(t, p)
    },
    dispose() {
      sheet.getRenderTarget().dispose()
    },
  }
}
