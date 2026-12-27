import * as T from 'three'
import { beveledBox } from './bevel.js'
import { mesh, smooth } from './shape.js'
import { asset, halo, softSpot } from './craft.js'
import { endLook } from '../play/monolith.js'
const { abs, sin, cos, min, PI } = Math

function obsidian() {
  const m = new T.MeshStandardMaterial({ color: 0x080916, metalness: 0.446, roughness: 0.308 })
  const signal = { value: 0 },
    clock = { value: 0 }
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { signal, clock })
    shader.vertexShader =
      'varying vec3 objectPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        objectPoint=position;
     `,
      )
    shader.fragmentShader =
      `
        varying vec3 objectPoint;
        uniform float signal;
        uniform float clock;
        float randomDot(vec2 p){return fract(sin(dot(p,vec2(774.11,254.82)))*456.341);}
        float dotStar(vec2 p,float scale){
          p*=scale;
          vec2 cell=floor(p);
          float seed=randomDot(cell);
          vec2 star=fract(p)-.5-vec2(seed-.5,randomDot(-cell)-.5)*.54;
          float d=length(star);
          return step(.713,seed)*(.718+.31*cos(seed*74.+clock*2.736))*exp(-d*d*71.);
        }
        float beam(vec2 p,vec2 c, vec2 r){
          return length((p-c)/r);
        }
        float paw(vec2 p){
          p.x=abs(p.x);
          float d=beam(p,vec2(.068,-.107),vec2(.104,.086));
          d=min(d,beam(p,vec2(0.,-.068),vec2(.115,.121)));
          d=min(d,beam(p,vec2(.074,.141),vec2(.060,.089)));
          return min(d,beam(p,vec2(.196,.061),vec2(.048,.080)));
        }
     ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        // A faint parallax field of stars appears behind the obsidian.
        vec2 p=objectPoint.xy*vec2(1.,2.25);
        vec2 bounds=abs(objectPoint.xy);
        float edge=max(bounds.x,bounds.y);
        vec3 dir=normalize(vViewPosition);
        float gloss=pow(1.-clamp(dot(normal,dir),0.,1.),4.);
        vec3 edgeLight=vec3(.347,.174,.071)*smoothstep(.493,.5,edge);
        float d=paw(p-vec2(0.,.162));
        float stamp=1.-smoothstep(.961,1.08,d);
        vec2 sky=p+dir.xy*.151;
        float dust=dotStar(sky,12.)+.37*dotStar(sky+dir.xy*.17,23.);
        float cloud=exp(-19.*pow(abs(p.x-.54*p.y-.043*sin(p.y*11.)),2.));
        vec3 stars=(vec3(.083,.122,.499)*cloud*.284+vec3(.721,.847,1.433)*dust);
        vec3 printLight=vec3(1.,.616,.213)*(stamp*1.277+exp(-max(0.,d-1.)*3.)*.231);
        outgoingLight=outgoingLight*.493+vec3(.0019,.0021,.0065)
          +(.097+.433*gloss)*edgeLight+vec3(.052,.026,.047)*gloss;
        outgoingLight+=smoothstep(.493,.5,abs(objectPoint.z))*(stars*(.037+.992*signal)+printLight*signal);
        #include <opaque_fragment>
     `,
      )
  }
  return { m, signal, clock }
}

export function monument(parent, m) {
  const { m: mat, signal, clock } = obsidian()
  const ob = mesh(
    parent,
    asset('black-slab', () => beveledBox(0.009)),
    mat,
  )
  ob.scale.set(0.696, 1.566, 0.174)
  const shade = softSpot(parent, 2.073, 0.85, 0, 0.026, 0, 0.95)
  const flare = halo(parent, 0, 0.053, 0, 0xff9458, 1.186, 0.0)
  return (t, p) => {
    const wake = m.alive === undefined ? 99 : p.t - m.alive
    const examining = p.inspect?.m === m ? p.inspect : null
    const delay = examining ? examining.time : 0
    const anticipation = smooth((delay - 0.473) / 1.83) * smooth((endLook - delay) / 0.782)
    const rotation = m.facing ?? 0
    const flick = smooth(1 - wake / 0.309)
    const lift = smooth(wake / 0.144) * smooth(1 - wake / 0.877)
    const low = 0.018 * anticipation
    const r = rotation - (wake < 0.309 ? flick * Math.sign(examining?.dir ?? m.turn) * PI : 0)
    signal.value = (m.alive !== undefined ? 0.288 : 0) + 0.844 * lift
    ob.position.y = 0.781 + low + 0.218 * lift
    ob.rotation.y = -0.419 + r + anticipation * 0.011 * sin(t * 4.4)
    shade.rotation.z = ob.rotation.y
    shade.material.uniforms.opacity.value = 0.897 - 0.34 * lift
    flare.material.opacity = 0.117 * anticipation + min(0.732, 1.32 * lift)
    clock.value = t
  }
}
