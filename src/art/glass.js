import * as T from 'three'
import { asset, tex } from './craft.js'

// Single pass for many panes. Drapes are behind the mullions. Reflections
// slide the other way across the glass with the viewpoint.
function panels(arched) {
  return asset(
    'window-panes' + arched,
    () =>
      new T.ShaderMaterial({
        uniforms: { sky: { value: tex('riga') } },
        defines: arched ? { ARCHED: 1 } : {},
        vertexShader: `
       varying vec3 world;
       varying vec3 horizontal;
       varying vec3 n;
       varying vec2 at;
       varying vec3 tint;
       varying float seed;
       void main(){
          mat4 pose=modelMatrix*instanceMatrix;
          vec4 p=pose*vec4(position,1.);
          world=p.xyz;
          horizontal=normalize(pose[0].xyz);
          n=normalize(pose[2].xyz);
          at=uv;tint=instanceColor;
          seed=fract(dot(pose[3].xyz,vec3(.1241,.6541,.8651)));
          gl_Position=projectionMatrix*viewMatrix*p;
       }`,
        fragmentShader: `
       varying vec3 world;
       varying vec3 horizontal;
       varying vec3 n;
       varying vec2 at;
       varying vec3 tint;
       varying float seed;
       uniform sampler2D sky;
       void main(){
          #ifdef ARCHED
             if(length(vec2(at.x-.5,max(at.y-.668,0.)*1.516))>.501)discard;
          #endif
          vec3 V=normalize(cameraPosition-world);
          float angle=clamp(dot(V,n),0.,1.);
          vec3 R=reflect(-V,n);
          vec2 dir=vec2(dot(V,horizontal),V.y)/(angle+.13);
          vec2 uv=vec2(.5+atan(R.x,-R.z)*.372,.441+R.y*.493);
          uv.x=1.-abs(mod(uv.x,2.)-1.);
          vec3 outThere=texture2D(sky,clamp(uv,.012,.98)).rgb;
          vec2 p=at-vec2(.5,.53)-dir*.05;
          float y=p.y+.143;
          float width=abs(p.x)-(.416-y*y*(.138+.124*seed)-.072*seed);
          float drape=smoothstep(.0,.017,width);
          float fold=.58+.24*cos(87.*width-4.*y)+.09*sin(143.*width);
          float warm=smoothstep(.427,.689,seed);
          vec3 glow=mix(vec3(.104,.122,.161),vec3(.638,.232,.054),warm);
          vec3 room=glow*.269+tint*.552;
          room+=glow*exp(-7.3*dot(p,p));
          room=mix(room,vec3(.67,.54,.42)*fold*(.52+.48*warm),drape);
          float edge=smoothstep(.028,.126,min(.5-abs(at.x-.5),.5-abs(at.y-.5)));
          vec3 glass=room*(.58+.42*edge);
          glass=mix(glass,outThere,.173+.492*pow(1.-angle,2.1));
          glass+=.132*vec3(.478,.79,1.)*smoothstep(.213,.786,at.y);
          glass=mix(glass,vec3(.821,.68,.607),smoothstep(19.,61.,length(cameraPosition-world)));
          gl_FragColor=vec4(glass,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
       }`,
      }),
  )
}
export function glass(b, x, y, z, w, h, tint, arch = false) {
  b.put('paper', tint, x, y, z, w, h, 1, 0, panels(arch), false)
}
