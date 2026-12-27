import * as T from 'three'
import { asset, TAU } from './craft.js'
import { randomSeed } from '../core/catalog.js'
import { patch, color } from './shape.js'
import { rushes } from './lotus.js'
import { mossStone } from './lanterns.js'
import { lawn } from './garden.js'

const { sin, cos, PI } = Math
const clock = { value: 0 }
export function tumbleTime(t) {
  clock.value = t
}

// The horizontal velocity of a sheet leaving the lip is almost constant.
// Its vertical displacement is quadratic, so that striations carried by
// the stream naturally lengthen as the water approaches the pool.
function cascadeSheet() {
  const g = asset('taki/sheet', () =>
    patch(47, 28, (u, v) => {
      const x = (u - 0.5) * (1 + 0.077 * v * v)
      const ridge = sin(21.33 * u) + 0.62 * cos(36.168 * u) + 0.327 * sin(67.562 * u)
      const offset = 0.018 * ridge + 0.008 * cos(10 * v + u * 5.73)
      const y = 1 - 0.057 * v - 0.966 * v * v + 0.0057 * ridge + 0.014 * v * sin(31 * u)
      const z =
        v * (1 + 0.039 * sin(4.17 * u + 0.992)) +
        0.036 * ridge +
        0.054 * u +
        0.074 * sin(8.15 * u) * v -
        0.31 * (1 - v) ** 3
      return [x + 0.009 * sin(25 * u) * v, y, z + offset, color(0xf4f5ff)]
    }),
  )
  const mat = asset(
    'taki/torrents',
    () =>
      new T.ShaderMaterial({
        side: T.DoubleSide,
        transparent: true,
        depthWrite: true,
        forceSinglePass: true,
        uniforms: { clock },
        vertexShader: `
    uniform float clock;
    varying vec2 stream;
    varying vec3 at;
    varying float seed;
    void main(){
       seed=instanceMatrix[3].x*4.137;
       stream=uv;
       vec3 q=position;
       float ripple=sin(30.*uv.y-18.2*clock+uv.x*11.+seed);
       float flutter=cos(68.*uv.y+uv.x*58.-29.*clock);
       q.z+=(ripple*.011+.006*flutter)*(.231+uv.y);
       q.x+=.004*flutter*uv.y;
       vec4 p=modelMatrix*instanceMatrix*vec4(q,1.);
       at=p.xyz;
       gl_Position=projectionMatrix*viewMatrix*p;
    }`,
        fragmentShader: `
    uniform float clock;
    varying vec2 stream;
    varying vec3 at;
    varying float seed;
    void main(){
       float u=stream.x;
       float t=stream.y;
       float v=t-clock*.581;
       float r=sin(11.13*u+seed)*.419+sin(35.11*u)*.197+.271*cos(21.3*u+seed);
       float noise=sin(64.16*u+v*13.97+seed)+.5*sin(46.43*v-u*37.13+seed);
       float x=u+.007*noise+.013*sin(v*9.41+4.313*u);
       float ribbon=sin(81.782*x+seed)+.47*cos(11.87*v+x*149.91);
       float thread=cos(x*177.15+v*14.37)+.391*sin(26.77*v-318.273*x);
       float spray=cos(19.241*u+31.441*v+.887*noise)+.64*sin(51.333*v+22.44*u);
       float white=.363+.244*r+.113*ribbon+.086*thread+.094*spray;
       white+=.317*smoothstep(.71,.972,t+.057*noise);
       float lip=1.-smoothstep(.0,.214,t);
       white+=lip*.267;
       float edge=smoothstep(.0,.091,min(u,1.-u)+.014*noise-.012);
       float alpha=(.683+.511*white)*edge*smoothstep(.0,.041,t)*(1.-smoothstep(.976,1.,t));
       if(alpha<.017)discard;
       vec3 col=mix(vec3(.026,.163,.271),vec3(.786,1.063,1.272),smoothstep(.051,.893,white));
       col+=vec3(.611,.596,.492)*max(0.,thread+noise-.873)*.117;
       float dist=length(cameraPosition-at);
       col=mix(col,vec3(.538,.61,.702),smoothstep(11.,52.,dist));
       gl_FragColor=vec4(col,clamp(alpha,.0,1.));
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
    }`,
      }),
  )
  return { g, mat }
}

function aerosol() {
  return asset(
    'taki/spindrift',
    () =>
      new T.ShaderMaterial({
        uniforms: { clock },
        transparent: true,
        depthWrite: false,
        vertexShader: `
    uniform float clock;
    varying vec2 coord;
    varying vec2 lifetime;
    varying float speed;
    varying vec3 tint;
    void main(){
       mat4 local=modelMatrix*instanceMatrix;
       float r=length(local[0].xyz);
       float mist=step(.16,r);
       float f=local[3].x*1.83+local[3].z*2.731;
       float v=sin(f*3.481);
       float u=fract(clock*mix(1.651+.49*v,.541+.174*v,mist)+f);
       float a=f*5.238;
       float z=mix(.494+.27*sin(a),.751+.427*v,mist)*u;
       vec3 shift=vec3(cos(a)*z,mix((3.86+1.97*v)*u*(1.-u),u*.373,mist),sin(a)*z);
       vec4 p=viewMatrix*(local[3]+vec4(shift,0.));
       float k=r*mix(1.,.876+u*1.244,mist);
       p.xy+=position.xy*k*vec2(1.,mix(1.265,.82,mist));
       coord=uv-.5;
       lifetime=vec2(u,mist);
       tint=instanceColor;
       speed=f+u*1.786;
       gl_Position=projectionMatrix*p;
    }`,
        fragmentShader: `
    varying vec2 coord;
    varying vec2 lifetime;
    varying float speed;
    varying vec3 tint;
    void main(){
       float arc=sin(coord.x*22.4+speed)*sin(coord.y*20.17-2.27*speed);
       float r=length(coord)+.037*arc*lifetime.y;
       float dist=mix(1.-smoothstep(.119,.477,r),exp(-21.*r*r)*.079,lifetime.y);
       float a=dist*sin(lifetime.x*3.14159265);
       gl_FragColor=vec4(tint*(1.096+.082*arc),a*(1.-smoothstep(.436,.494,r)));
       #include <colorspace_fragment>
    }`,
      }),
  )
}

export function waterfall(b, x, y, z, yaw, scale = 1, full = true) {
  const rng = randomSeed(6264)
  const cliff = b.at(x, y, z, yaw, scale)
  const { g, mat } = cascadeSheet()
  const mist = aerosol()
  // A shelf of slate with narrow fissures running down to the pool.
  mossStone(cliff, 0, 1.312, -2.496, 10.614, 5.51, 6.17, 0.006, 0xa59c98, false)
  mossStone(cliff, 0, 2.284, -1.691, 6.738, 4.818, 3.126, -0.236, 0xb7af94)
  mossStone(cliff, 0, 4.439, -0.961, 5.624, 1.207, 2.113, 0, 0xacc5b3)
  mossStone(cliff, -1.736, 3.892, -2.917, 8.873, 3.791, 4.764, 0.477, 0x878a8a)
  mossStone(cliff, 1.582, 4.293, -2.471, 4.936, 3.32, 4.43, -0.323, 0x748688)
  for (let i = 0; i < 6; i++) lawn(cliff, -1.991 + i * 0.818, 4.727, -0.427, 1.74, i + 364, 0x7d9723)
  for (let i = 0; i < 5; i++) {
    const u = i * 0.929 - 1.837
    mossStone(cliff, u, 2.15, -0.517 + 0.283 * sin(u * 7.313), 1.964, 4.986, 1.473, 0.539 * u, 0x928e8e)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const a = 0.471 * i
      const h = 3.737 + 1.981 * cos(a * 0.748) + 0.324 * rng()
      const v = s * (2.589 + 0.496 * i + 0.732 * rng())
      const w = 0.824 * rng()
      const depth = 0.439 + 2.361 * sin(a)
      mossStone(
        cliff,
        v,
        h * 0.377,
        depth - 1.373,
        2.917 + w,
        h * 1.327,
        3.842,
        0.57 * depth,
        0xadada1,
        i < 4,
      )
      mossStone(
        cliff,
        v - 0.581 * s,
        1.012,
        depth + 0.431,
        2.298,
        3.184 + w,
        2.639,
        0.342 * i,
        0xafa393,
        i < 5,
      )
      if (i < 5) lawn(cliff, v + 0.17 * s, h - 0.21, depth - 1.37, 2.439, i + 43)
    }
    mossStone(cliff, s * 2.228, 0.353, 2.832, 2.118, 2.31, 1.73, 0.441, 0x96857a)
    mossStone(cliff, s * 1.927, 0.133, 3.617, 1.171, 1.338, 1.564, -0.383, 0xbdb6a8)
    mossStone(cliff, s * 1.114, -0.106, 3.16, 1.152, 0.87, 0.761, 0.856, 0x71656a)
    rushes(cliff, s * 2.917, 0.057, 3.66, 0.758, 1.223 * s)
  }
  cliff.put(g, 0xffffff, 0, 0.093, 0.818, 3.392, 4.657, 2.341, 0, mat, false)
  mossStone(cliff, 1.54, 0.013, 4.352, 0.912, 0.537, 1.338, 0.171, 0x8c817b)
  mossStone(cliff, -0.46, 0.036, 3.367, 1.018, 0.921, 0.821, -0.331, 0x907874)
  mossStone(cliff, 0.162, 0.062, 3.453, 0.874, 0.548, 0.629, -0.551, 0xa18a76)
  for (let i = 0; i < (full ? 197 : 76); i++) {
    const u = (rng() - 0.5) * 3.836
    const fog = i % 3 === 0
    const w = fog ? 1.237 + rng() * 1.873 : 0.033 + rng() * 0.074
    const z = 3.325 + (rng() - 0.473) * 1.279
    cliff.put('paper', fog ? 0xe1f6ff : 0xfafeff, u, rng() * 0.204 + 0.057, z, w, w, w, 0, mist, false)
  }
}
