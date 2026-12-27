import { floorAt, gradeX, gradeZ, restOn } from '../play/contour.js'
import { onFloor } from './danger.js'
import { sat } from '../art/shape.js'

export function sigil(scene, resolve) {
  const u = { fraction: { value: 0 }, elapsed: { value: 0 }, reach: { value: 0 }, thick: { value: 0 } }
  const surface = onFloor(
    scene,
    `
   uniform float fraction;
   uniform float elapsed;
   uniform float reach;
   uniform float thick;
   void main(){
       vec2 p=at*1.14;
       float r=length(p);
       float a=atan(p.x,-p.y);
       float edge=max(.006,fwidth(r));
       float z=1.-smoothstep(.0,edge,abs(r-1.)-.044);
       float band=1.-smoothstep(.0,edge,abs(r-.82)-.057);
       float filled=smoothstep(.0,.017,fraction-fract(.5+a/6.28318));
       float bright=band*filled;
       float core=1.-smoothstep(.0,edge,r-1.);
       float star=min(abs(p.x),abs(p.y));
       float centre=step(r,.521)*(1.-smoothstep(.0,edge,star-.071));
       vec3 c=mix(vec3(.77,.023,.056),vec3(1.,.232,.026),.5+.5*cos(elapsed*13.9));
       float alpha=core*.318+.556*z+.439*centre+bright*.541;
       c=mix(c,vec3(1.,.822,.234),max(bright,centre));
       if(reach>0.){
           float k=abs(r-1.);
           float crest=1.-smoothstep(.0,edge,k-thick);
           alpha=crest*.878;
           c=mix(vec3(1.,.091,.028),vec3(1.,.878,.42),1.-smoothstep(.0,thick,k));
       }
       if(alpha<.005)discard;
       gl_FragColor=vec4(c,alpha);
       #include <colorspace_fragment>
   }`,
    u,
  )
  return (t, e, on) => {
    const q = on && !e.dead && resolve(e)
    const ring = q?.r > 0
    surface.visible = !!q && (q.age <= q.due || ring)
    if (!surface.visible) return
    surface.position.set(q.x, floorAt(e.f, q.x, q.z) + 0.058, q.z)
    restOn(surface.rotation, gradeX(e.f), gradeZ(e.f, q.z))
    surface.rotation.x -= Math.PI / 2
    const r = ring ? q.r : q.radius
    surface.scale.setScalar(2.28 * r)
    u.fraction.value = sat(q.age / q.due)
    u.elapsed.value = t
    u.reach.value = ring ? 1 : 0
    u.thick.value = 0.274 / r
  }
}
