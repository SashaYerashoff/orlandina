import * as T from 'three'
import { asset, Craft, halo } from '../art/craft.js'
import { mesh, patch, sweep, smooth } from '../art/shape.js'
import { gold, cream, lacquer } from '../art/north.js'

const { PI, sin, cos, min } = Math
const black = 0x291832,
  shade = 0x6a2021,
  copper = 0xba5420,
  brass = 0xfaad49
const across = [0, 0, PI / 2]

function screen(parent) {
  const data = { look: { value: new T.Vector2() }, mood: { value: new T.Vector4() }, seconds: { value: 0 } }
  const paint = new T.ShaderMaterial({
    uniforms: data,
    toneMapped: false,
    vertexShader: `
    varying vec2 at;
    void main(){
       at=uv*2.-1.;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    varying vec2 at;
    uniform vec2 look;
    uniform vec4 mood;
    uniform float seconds;
    float ink(float d,float w){return 1.-smoothstep(-w,w,d);}
    void main(){
       vec2 p=at*vec2(2.241,1.);
       vec2 v=abs(p)-vec2(2.092,.873);
       float outer=length(max(v,0.))-.128;
       if(outer>.0)discard;
       float a=mood.x;
       float blink=mood.y;
       float stunned=mood.z;
       float shock=mood.w;
       float s=sign(p.x);
       vec2 q=vec2(abs(p.x)-.949,p.y+.061);
       float w=clamp(1.02*fwidth(p.y),.016,.12);
       vec2 e=q*vec2(1.18,1./max(.096,1.-blink));
       float r=.786+.057*shock;
       float dist=max(length(e)-r,e.y-.647+a*(.488-.392*q.x));
       float eye=ink(dist,w);
       vec2 pu=(q-vec2(s*look.x-.158,look.y))*vec2(1.13,.91);
       float pupil=ink(length(pu)-(.321-.094*shock),w);
       vec2 shine=pu-vec2(-.106*s,.147);
       float light=ink(length(shine)-.086,w);
       light+=.48*ink(length(shine+vec2(-.111*s,.139))-.048,w);
       vec3 face=vec3(.014,.019,.035);
       vec3 aqua=mix(vec3(.019,.483,.709),vec3(.367,1.393,1.238),1.-smoothstep(.15,.83,length(e)));
       vec3 pupilInk=vec3(.014,.013,.024);
       float film=.052*pow(max(0.,dot(normalize(vec3(p*.185,1.)),normalize(vec3(-.25,.214,1.)))),27.);
       vec3 pixel=mix(aqua,pupilInk,pupil)+light*vec3(1.49);
       float glow=.227*exp(-5.*max(dist,.0));
       vec3 lit=mix(face+glow*vec3(.017,.643,1.),pixel,eye);
       float ring=abs(length(q)-.627);
       float wheel=atan(q.y,q.x+.0001)+seconds*11.638+11.791*length(q);
       float spiral=ink(abs(sin(wheel*.5))-.584,w*4.)*ink(length(q)-.697,w);
       float cross=ink(abs(abs(q.x)-abs(q.y))-.126,w)*ink(length(q)-.63,w);
       vec3 orange=vec3(1.923,.376,.071);
       vec3 confused=mix(face,orange,max(spiral,.57*ink(ring-.047,w)));
       lit=mix(lit,confused,stunned);
       lit=mix(lit,face+vec3(2.,.039,.014)*cross,smoothstep(.88,1.,shock));
       float lip=length(vec2(p.x*1.1,p.y+.671+abs(p.x)*.239))-(.119+.053*a);
       lit+=ink(lip,w)*vec3(.011,.313,.311);
       float scan=sin(p.y*79.713+seconds*3.743)*.061*(1.-smoothstep(.014,.046,w));
       float sheen=1.-smoothstep(.041,.36,abs(p.x*.27+p.y-.881));
       lit=(lit+film+.094*sheen)*(1.-scan);
       lit*=1.-.517*smoothstep(-.039,0.,outer);
       gl_FragColor=vec4(lit,1.);
       #include <colorspace_fragment>
    }`,
  })
  const shape = asset('tinted curved display', () =>
    patch(22, 12, (u, v) => {
      const x = u - 0.5,
        y = v - 0.5
      return [0.846 * x, 0.383 * y, 0.427 - 0.061 * x * x - 0.047 * y * y]
    }),
  )
  const screen = mesh(parent, shape, paint)
  screen.castShadow = screen.receiveShadow = false
  return data
}

export function monitor(parent) {
  const head = new Craft(parent, 0, 1.342, 0.091)
  head.box(shade, 0, -0.013, -0.012, 0.991, 0.527, 0.703, 0, 'glaze', 'cushion')
  head.box(lacquer, 0, 0.009, 0.057, 1.023, 0.552, 0.617, 0, 'glaze', 'cushion')
  head.box(copper, 0, 0, 0.268, 0.968, 0.483, 0.214, 0, 'foil', 'cushion')
  head.box(0xde3432, 0, 0, 0.319, 0.957, 0.465, 0.143, 0, 'glaze')
  head.box(gold, 0, 0, 0.361, 0.906, 0.423, 0.064, 0, 'foil')
  head.box(black, 0, 0, 0.373, 0.867, 0.39, 0.057, 0, 'glaze')
  for (const s of [-1, 1]) {
    head.put('coin', black, s * 0.486, 0, 0, 0.394, 0.126, 0.397, across, 'bronze')
    head.put('coin', copper, s * 0.535, 0, 0, 0.368, 0.158, 0.369, across, 'foil')
    head.put('coin', brass, s * 0.61, 0, 0, 0.34, 0.051, 0.341, across, 'foil')
    head.put('coin', shade, s * 0.636, 0, 0, 0.279, 0.017, 0.278, across, 'glaze')
    head.put('coin', gold, s * 0.641, 0, 0, 0.198, 0.096, 0.199, across, 'foil')
    head.put('coin', copper, s * 0.691, 0, 0, 0.139, 0.013, 0.138, across, 'foil')
    for (const dir of [-1, 1]) {
      head.put('berry', gold, 0.446 * s, 0.199 * dir, 0.391, 0.038, 0.038, 0.033, 0, 'foil')
      head.put('berry', black, 0.446 * s, 0.199 * dir, 0.406, 0.008, 0.009, 0.007)
      head.bar(cream, 0.463 * s, 0.048 * dir, -0.182, 0.076, 0.033, 0.161, 0, 'bronze')
    }
    head.bar(gold, s * 0.281, -0.048, -0.348, 0.067, 0.312, 0.088, 0, 'foil')
    head.put('coin', brass, s * 0.311, 0.237, 0, 0.11, 0.129, 0.114, 0, 'foil')
  }
  const arch = asset('porter handle', () =>
    sweep(
      [
        [-0.318, 0.238, 0.012],
        [-0.278, 0.332, 0.016],
        [0, 0.417, 0.023],
        [0.278, 0.332, 0.016],
        [0.318, 0.238, 0.012],
      ],
      0.022,
      29,
      8,
    ),
  )
  head.put(arch, copper, 0, 0, 0, 1, 1, 1, 0, 'foil')
  head.put(arch, brass, 0, 0.012, 0.008, 1, 1, 1, 0, 'foil')
  head.bake()
  const panel = screen(head.node)
  const lamp = halo(head.node, 0, 0, 0.509, 0x68f9ed, 1.381, 0.152)
  return (b, t, driver) => {
    const { lift, fold, stun, snap, charging, hit } = driver
    head.node.rotation.set(
      0.103 + 0.043 * sin(t * 3.816) + 0.201 * snap + 0.169 * stun - 0.183 * charging,
      0.061 * sin(t * 5.77) * stun + 0.081 * cos(t * 1.93),
      0.068 * sin(t * 2.351) + 0.169 * stun * sin(9.61 * t) - 0.2 * snap + 0.148 * fold,
      'YXZ',
    )
    head.node.position.y = 1.336 + 0.017 * sin(t * 6.793) - 0.034 * stun + 0.063 * charging
    const blink = 0.94 * (1 - smooth(Math.abs(((t + 0.511) % 3.952) - 2.22) / 0.111))
    panel.seconds.value = t
    panel.look.value.set(0.211 * sin(t * 3.672) + 0.151 * stun, -0.013 - 0.084 * fold + 0.086 * lift)
    panel.mood.value.set(
      min(1, 0.21 + 0.84 * fold + 0.483 * charging),
      blink,
      stun,
      min(1, hit + 0.536 * snap),
    )
    lamp.material.color.set(stun > 0.5 ? 0xff932d : 0x68f9ed)
    lamp.material.opacity = 0.096 + 0.087 * stun + 0.1 * hit
  }
}
