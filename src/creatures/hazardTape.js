import * as T from 'three'
import { onFloor } from './danger.js'
import { cartonRadius as size, strapWidth as width } from '../play/carton.js'

// The crease and the two clamp lanes are dimensioned from the collision
// test, including the half-width at a corner of the carpet.
export function instructions(scene) {
  const u = {
    center: { value: new T.Vector2() },
    span: { value: new T.Vector2() },
    halfWidth: { value: width },
    radius: { value: size },
    lanes: { value: 0 },
    elapsed: { value: 0 },
    progress: { value: 0 },
  }
  const card = onFloor(
    scene,
    `
  uniform vec2 center;
  uniform vec2 span;
  uniform float halfWidth;
  uniform float radius;
  uniform float lanes;
  uniform float elapsed;
  uniform float progress;
  void main(){
     vec2 q=vec2(at.x,-at.y)*span-center;
     vec2 p=abs(q);
     float phase=elapsed*11.;
     float beat=.5+.5*cos(phase);
     float r=max(p.x,p.y);
     float band=lanes>1.5?min(p.x,p.y):(lanes>.5?p.y:99.);
     float d=min(r-radius,band-halfWidth);
     if(d>.053)discard;
     float f=clamp(fwidth(r),.001,.041);
     float middle=1.-smoothstep(-.01,.14,r-radius);
     float order=fract(1.+atan(q.x,q.y+.00001)*.15915494);
     float close=1.-smoothstep(-.017,.02,order-progress);
     float diagonal=1.-smoothstep(.096-f,.111+f,abs(p.x-p.y));
     float mark=diagonal*(1.-smoothstep(.538-f,.584+f,r));
     float border=smoothstep(radius-.136-f,radius-.095+f,r)*middle;
     float stitch=fract(1.63*(min(p.x,p.y)+r)-elapsed*1.517);
     float hem=1.-smoothstep(.042,.065,abs(halfWidth-band-.07));
     float detail=max(mark,max(close*border,hem*(1.-middle)));
     vec3 ink=vec3(1.,.017,.013);
     vec3 pale=vec3(2.44,1.563,.797);
     vec3 flame=ink*(.929+beat*.781);
     vec3 tape=mix(vec3(.683,.012,.042),vec3(2.14,.214,.038),smoothstep(.4,.512,stitch));
     vec3 tint=mix(mix(tape,flame,middle),pale,detail);
     float alpha=max(.362+.186*beat+.129*(1.-middle),max(detail,.877*border));
     gl_FragColor=vec4(tint,alpha*(1.-smoothstep(-.014-f,.013+f,d)));
     #include <colorspace_fragment>
  }`,
    u,
  )
  card.renderOrder = 3
  return (b, t) => {
    const pre = b.phase === 'warn'
    card.visible = pre || b.phase === 'charge'
    if (!card.visible) return
    const f = b.arena
    card.position.set(f.x, f.y + 0.102, f.z)
    card.scale.set(f.w, f.d, 1)
    u.center.value.set(b.impact.x - f.x, b.impact.z - f.z)
    u.span.value.set(f.w * 0.5, f.d * 0.5)
    u.lanes.value = b.straps
    u.elapsed.value = t
    u.progress.value = pre ? Math.min(1, b.time / b.duration) : 1
  }
}
