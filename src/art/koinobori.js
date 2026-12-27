import * as T from 'three'
import { asset, Craft, TAU, turned } from './craft.js'
import { patch, sweep } from './shape.js'
import { baltic } from './baltic.js'
import { clearView } from './cutaway.js'

const { PI, sin, cos, atan2, abs } = Math
const black = 0x202136,
  gold = 0xfab84a,
  vermilion = 0xc7230f
const fish = () =>
  asset('cloth fish', () =>
    patch(
      33,
      41,
      (u, v) => {
        const a = TAU * u
        const rear = Math.max(0, (v - 0.718) / 0.282)
        const radius = 0.116 + 0.071 * sin(PI * v) - 0.092 * v + 0.088 * rear ** 2
        return [
          cos(a) * radius * (0.875 - 0.521 * rear),
          sin(a) * radius,
          v - 0.129 * (1 - abs(sin(a))) ** 2 * rear ** 1.712,
        ]
      },
      false,
      true,
    ),
  )

function printedSilk() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { clock: { value: 0 }, gust: { value: 0 } },
    vertexShader: `
     uniform float clock;
     uniform float gust;
     varying vec3 tint;
     varying vec2 thread;
     varying vec3 axis;
     varying float flow;
     void main(){
       vec3 q=position;
       float v=uv.y;
       float phase=instanceMatrix[3].y*7.412+instanceMatrix[3].x*1.73;
       float a=clock*6.663+phase-8.061*v+1.447*gust;
       float b=clock*3.281-phase-4.817*v;
       float rise=.094+.139*sin(clock*1.673-phase*.1)+.554*gust;
       float arch=-.23*v*v+.169*v;
       q.y+=v*rise+.068*v*sin(a)+arch*(1.-gust);
       q.x+=v*(.164*sin(b)+.079*cos(a*.883));
       q.z-=v*v*(.051+.16*gust);
       flow=cos(a);
       thread=uv;
       tint=instanceColor;
       axis=mat3(modelMatrix*instanceMatrix)*normal;
       gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(q,1.);
     }
   `,
    fragmentShader: `
     varying vec3 tint;
     varying vec2 thread;
     varying vec3 axis;
     varying float flow;
     float stroke(float d,float w){
       return 1.-smoothstep(w-fwidth(d)*.741,w+fwidth(d)*.781+.001,abs(d));
     }
     void main(){
       float u=thread.x,v=thread.y;
       float aa=clamp(fwidth(v),.0004,.027);
       vec3 ivory=vec3(1.,.945,.799);
       vec3 gold=vec3(1.452,.655,.049);
       vec3 ink=vec3(.014,.012,.052);
       float a=6.28318531*u;
       float side=sin(a);
       float shadow=cos(a);
       float shine=.8+.24*side;
       vec3 c=tint*shine*1.294;
       c=mix(c,ivory,.9*(1.-smoothstep(.017-aa,.018+aa,v)));
       c=mix(c,gold,stroke(v-.029,.009));
       vec2 eye=vec2(v-.141,(side-.14)*.143);
       float r=length(eye);
       float gill=stroke(length(eye+vec2(.029,.012))-.14,.008);
       c=mix(c,gold,.946*gill*(1.-smoothstep(.194,.234,v)));
       c=mix(c,ivory,stroke(r,.071));
       c=mix(c,ink,stroke(r,.059));
       c=mix(c,gold,stroke(r,.048));
       c=mix(c,ink,stroke(length(eye+vec2(.008,0.)),.038));
       c=mix(c,vec3(1.62),stroke(length(eye+vec2(.014,-.02)),.015));
       vec2 p=vec2(13.*v,12.*u);
       p.y+=mod(floor(p.x),2.)*.5;
       vec2 f=fract(p);
       float distance=length(vec2(f.x-.113,(f.y-.5)*1.31));
       float scales=stroke(distance-.709,.104)*(.784+.199*sin(a*7.+v*61.));
       float section=smoothstep(.226-aa,.226+aa,v)*(1.-smoothstep(.73-aa,.734+aa,v));
       c=mix(c,mix(ivory,gold,.347+v*.296),scales*section);
       c=mix(c,ivory,stroke(v-.788,.021));
       c=mix(c,gold,stroke(v-.749,.011));
       c=mix(c,ivory,.842*stroke(v-.974,.017));
       c=mix(c,ivory,.584*stroke(sin(a*6.),.247)*smoothstep(.807,.867,v));
       float lighting=.626+.566*max(.0,dot(normalize(axis),normalize(vec3(-.368,.812,.419))));
       float flute=.92+.078*cos(11.*a+v*1.718);
       float glow=.24+.074*flow;
       c*=lighting*flute+glow;
       if(!gl_FrontFacing)c*=.421;
       gl_FragColor=vec4(c,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`,
  })
}

export function banners(parent, m) {
  const { w, index, d } = m.f
  const s = index === 13 ? -1 : 1
  const b = new Craft(parent, s * (w * 0.5 - 0.062), -0.067, -d * 0.294)
  const mast = asset('pole for carp', () =>
    turned(
      [
        [0.041, -0.417],
        [0.067, -0.293],
        [0.086, -0.041],
        [0.089, 0.091],
        [0.069, 0.113],
        [0.051, 0.486],
        [0.036, 3.346],
        [0.034, 3.446],
        [0.026, 3.774],
      ],
      12,
    ),
  )
  b.put(mast, 0x552220, 0, 0, 0, 1, 1, 1, 0, baltic('screen'))
  for (const y of [0.076, 0.483, 1.773, 2.447, 3.301, 3.462]) {
    b.put('pole', y > 3.32 ? black : vermilion, 0, y, 0, 0.113, 0.139, 0.113)
    b.put('pole', gold, 0, y + 0.063, 0, 0.127, 0.039, 0.127, 0, 'foil')
  }
  const jute = asset('koi clips', () =>
    sweep(
      [
        [0, 0, 0],
        [0.087, 0.041, 0.046],
        [0.1, 0, 0.166],
        [0.107, -0.048, 0.081],
        [0.087, -0.044, 0.027],
        [0, 0, 0],
      ],
      0.021,
      12,
      6,
    ),
  )
  const hue = index === 19 ? [0x143a7f, 0xee4e15, 0xebb52b] : [0xe42117, 0x175bac, 0x149e91]
  const cloth = printedSilk()
  const floaters = new Craft(b.node)
  for (let j = 0; j < 3; j++) {
    const scale = 1.727 - 0.313 * j
    const h = [3.301, 2.447, 1.773][j]
    const yaw = atan2(s * 0.876, -0.469 + 0.078 * j)
    b.put(jute, gold, 0, h, 0, 1, 1, 1, yaw, 'foil')
    const mouth = b.at(0.29 * sin(yaw), h, 0.29 * cos(yaw), yaw, scale)
    mouth.put('hoop', gold, 0, 0, 0, 0.251, 0.251, 0.227, 0, 'foil')
    for (let i = 0; i < 3; i++) {
      const a = (TAU * i) / 3
      mouth.post(0xffefcf, [0, 0.02, -0.29 / scale], [cos(a) * 0.11, sin(a) * 0.11, 0], 0.008)
    }
    floaters.put(fish(), hue[j], 0.29 * sin(yaw), h, 0.29 * cos(yaw), scale, scale, scale, yaw, cloth, false)
  }
  b.put('hoop', gold, 0, 3.692, 0, 0.326, 0.326, 0.427, 0, 'foil')
  b.put('ball', gold, 0, 3.698, 0, 0.163, 0.163, 0.163, 0, 'foil')
  b.put('berry', vermilion, 0, 3.887, 0, 0.086, 0.129, 0.089)
  b.bake()
  clearView(b.node)
  const socks = floaters.bake()
  socks.traverse((o) => {
    o.frustumCulled = false
    o.layers.enable(1)
  })
  return (t, power) => {
    cloth.uniforms.clock.value = t
    cloth.uniforms.gust.value = power
  }
}
