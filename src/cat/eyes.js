import * as T from 'three'
import { color, group, mesh, patch, lerp, sat } from '../art/shape.js'

const irisShader = `
  varying vec2 uv0;
  varying vec2 face;
  uniform vec2 aim;
  uniform float dilation;
  uniform float mood;
  uniform float lit;
  uniform vec3 iris1;
  uniform vec3 iris2;
  float hash(float x){return fract(sin(x*813.47+11.31)*43758.545);}
  float circle(vec2 center, float r, float d, vec2 p){
    return 1.0-smoothstep(r-d,r+d,length(p-center));
  }
  void main(){
    float u=clamp(uv0.x,0.,1.);
    float v=clamp(uv0.y,0.,1.);
    #ifdef AMBER
    vec2 p=(face-aim)/vec2(.159,.117);
    #else
    vec2 p=(face-aim)/vec2(.105,.097);
    #endif
    float r=length(p);
    float a=r<.00001?0.:atan(p.y,p.x);
    float d=clamp(.39*fwidth(r),.011,.54);
    vec3 ivory=mix(vec3(.29,.256,.32),vec3(.886,.85,.825),smoothstep(0.,.231,min(u,1.-u)));
    ivory*=.87+.13*smoothstep(.03,.24,min(v,1.-v));
    vec3 rgb=ivory;
    vec3 rays=mix(iris1,iris2,smoothstep(.04,1.,r));
    float striation=(.38*hash(floor(a*52.))+.18*sin(181.*a+9.*r)+.32*sin(a*79.-4.*r));
    float strand=cos(137.*a+sin(25.*a)+r*2.)*cos(41.*a-5.*r);
    rays*=.805+.346*striation+.176*smoothstep(.51,.89,r)+.121*strand;
    #ifdef AMBER
    float honey=1.-smoothstep(-.374,.358,p.y);
    rays*=vec3(.817+.476*honey,.587+.46*honey,.572);
    rays+=vec3(.094,.057,.006)*honey;
    rays=mix(vec3(.073,.018,.009),rays,1.-smoothstep(.85,1.,r));
    #else
    rays+=vec3(.076,.124,.23)*(1.-smoothstep(.41,.84,r));
    rays+=vec3(.08,.14,.15)*(1.-smoothstep(-.97,.45,p.y));
    rays=mix(vec3(.009,.032,.069),rays,1.-smoothstep(.837,1.0,r));
    #endif
    rgb=mix(rgb,rays,1.-smoothstep(1.-d,1.+d,r));
    #ifdef AMBER
    vec2 pupil = p/vec2(.199+.614*dilation,.534+.21*dilation);
    #else
    vec2 pupil = p/vec2(.151+.67*dilation,.636+.21*dilation);
    #endif
    rgb=mix(rgb,vec3(.006,.006,.018),1.-smoothstep(.95-d,1.02+d,length(pupil)));
    // Eyelash shadow, ambient reflections, and two softbox catchlights.
    rgb*= (1.-.59*pow(v,2.4))*(.491+.509*smoothstep(0.,.22,v));
    rgb*=lit;
    #ifdef AMBER
    rgb+=vec3(.151,.104,.062)*circle(vec2(-.18,.62),.494,.19,p);
    rgb+=vec3(.137,.028,.004)*circle(vec2(.31,-.361),.31,.27,p);
    rgb+=vec3(1.7,1.63,1.49)*circle(vec2(-.199,-.015),.084,max(.024,d),p);
    rgb+=vec3(1.)*circle(vec2(-.082,.101),.037,max(.021,d),p);
    #else
    rgb+=vec3(.103,.163,.264)*circle(vec2(-.18,.62),.494,.19,p);
    rgb+=vec3(.071,.107,.166)*circle(vec2(.31,-.361),.31,.27,p);
    rgb+=vec3(1.7,1.62,1.54)*circle(vec2(-.285,.176),.113,max(.028,d),p);
    rgb+=vec3(1.)*circle(vec2(-.123,.43),.048,max(.021,d),p);
    rgb+=vec3(.45,.57,.65)*circle(vec2(.42,-.45),.039,.02,p);
    #endif
    gl_FragColor=vec4(rgb,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
function iris(amber) {
  return new T.ShaderMaterial({
    defines: amber ? { AMBER: 1 } : {},
    uniforms: {
      aim: { value: new T.Vector2() },
      dilation: { value: 0.3 },
      lit: { value: 1.04 },
      mood: { value: 0 },
      iris1: { value: color(amber ? 0xffa726 : 0x9fe0ff) },
      iris2: { value: color(amber ? 0xd85b07 : 0x3872b4) },
    },
    vertexShader: `
      varying vec2 face;
      varying vec2 uv0;
      void main(){
        face=position.xy; uv0=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: irisShader,
    side: T.DoubleSide,
  })
}

// The edge of the eyelid is constructed on the actual curved head surface.
// Each side has its own moving pupil. The slit opens as the cat spots a prize.
export function makeEye(parent, s, surface, amber = false) {
  const node = group(parent)
  const mat = iris(amber)
  const liner = new T.MeshStandardMaterial({ color: 0x301519, roughness: 0.65, side: T.DoubleSide })
  const rim = new T.MeshStandardMaterial({
    color: amber ? 0x92778d : 0xeb9a87,
    roughness: 0.57,
    side: T.DoubleSide,
  })
  const cols = 44,
    wing = amber ? 10 : 14
  const rows = 13
  const piece = (m, n, w = cols) => {
    const a = mesh(
      node,
      patch(w, n, () => [0, 0, 0]),
      m,
    )
    a.frustumCulled = false
    a.castShadow = false
    return a
  }
  const eyeball = piece(mat, rows)
  const upper = piece(liner, 2, cols + wing),
    lower = piece(liner, 1)
  const fold = piece(rim, 4)
  const parts = [eyeball, upper, lower, fold]
  let lastOpen = -1,
    lastMood = -1
  const left = amber ? 0.063 : 0.047,
    right = amber ? 0.323 : 0.317
  const center = amber ? 0.184 : 0.166
  function pose(open = 1, joy = 0.15, dilate = 0.3, look = 0, pitch = 0) {
    mat.uniforms.aim.value.set(
      s * center + look * (amber ? 0.064 : 0.045),
      (amber ? 0.064 : -0.007) + joy * 0.018 + pitch * 0.046,
    )
    mat.uniforms.dilation.value = dilate * (amber ? 0.6 : 0.703)
    if (Math.abs(lastOpen - open) + Math.abs(lastMood - joy) < 0.003) return
    lastOpen = open
    lastMood = joy
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        x = s * lerp(left, right, u)
      const curve = Math.sin(Math.PI * u) ** (amber ? 0.519 : 0.714)
      const edge = amber ? lerp(0.048, 0.078, u) : lerp(-0.046, 0.043, u)
      const shift = (amber ? 0.028 : 0.051) * (u - 0.55) * joy
      const line = edge - shift
      const top =
        line +
        curve * (open * ((amber ? 0.008 : 0.043) + 0.064 * joy) + (1 - open) * (0.014 + 0.035 * joy)) -
        0.014
      const bot =
        line +
        curve * (open * ((amber ? -0.089 : -0.041) - 0.052 * joy) + (1 - open) * (0.014 + 0.035 * joy)) -
        0.014
      const zt = surface(Math.abs(x), top) - 0.006,
        zb = surface(Math.abs(x), bot) - 0.006
      const dark = amber ? 0.006 + 0.013 * curve + 0.012 * u * u : 0.004 + 0.013 * curve + 0.022 * u * u
      const hl = 0.003 + 0.036 * curve
      for (let j = 0; j <= rows; j++) {
        const v = j / rows
        const z = lerp(zb, zt, v) - 0.025 * curve * (v * (1 - v) * 4) * open
        eyeball.geometry.attributes.position.setXYZ(j * (cols + 1) + i, x, lerp(bot, top, v), z)
      }
      for (let j = 0; j <= 2; j++) {
        const t = j / 2,
          y = top + t * dark
        upper.geometry.attributes.position.setXYZ(
          j * (cols + wing + 1) + i,
          x,
          y,
          surface(Math.abs(x), y) - 0.01 - 0.004 * Math.sin(t * Math.PI),
        )
      }
      for (let j = 0; j <= 1; j++) {
        const y = bot - j * (0.0038 + 0.0029 * curve)
        lower.geometry.attributes.position.setXYZ(j * (cols + 1) + i, x, y, surface(Math.abs(x), y) - 0.009)
      }
      for (let j = 0; j <= 4; j++) {
        const t = j / 4,
          y = top + dark + t * hl
        fold.geometry.attributes.position.setXYZ(
          j * (cols + 1) + i,
          x,
          y,
          surface(Math.abs(x), y) - 0.009 * (1 - t) - 0.009 * curve * Math.sin(Math.PI * t),
        )
      }
    }
    // A flick of the upper eyelid follows the outer canthus during a blink.
    if (wing) {
      for (let j = 0; j <= 2; j++) {
        const a = upper.geometry.attributes.position
        const index = j * (cols + wing + 1) + cols
        const start = a.getY(index)
        const depth = a.getZ(index)
        for (let k = 1; k <= wing; k++) {
          const u = k / wing
          const x = s * (right + (amber ? 0.052 : 0.072) * u)
          const y =
            start + (amber ? 0.029 : 0.046) * u * u + u * (0.012 - (amber ? 0.009 : 0.013) * j + 0.018 * joy)
          a.setXYZ(index + k, x, y, depth + 0.029 * u + 0.006 * u * u + 0.002 * j * u)
        }
      }
    }
    for (const obj of parts) {
      obj.geometry.attributes.position.needsUpdate = true
      if (obj !== eyeball) obj.geometry.computeVertexNormals()
    }
    eyeball.visible = open > 0.025
  }
  pose()
  return pose
}
