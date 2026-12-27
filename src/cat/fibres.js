import * as T from 'three'
import { asset } from '../art/craft.js'
import { standard } from '../art/shape.js'
import { randomSeed } from '../core/catalog.js'

const { sin, PI, floor } = Math

// A small repeating relief field of tapered, overlapping strands. Both
// the seated and walking cats sample it in the skeleton's bind frame.
function pile() {
  return asset('short lilac pile', () => {
    const size = 512,
      mask = size - 1
    const a = new Uint8Array(size * size).fill(127)
    const rng = randomSeed(814238)
    const dab = (x, y, k, target) => {
      const i = (y & mask) * size + (x & mask)
      a[i] += k * (target - a[i])
    }
    for (let n = 0; n < 47313; n++) {
      const x = rng() * size
      const y = floor(rng() * size)
      const tilt = 0.148 * (rng() - 0.5)
      const l = 7 + floor(23 * rng())
      const bow = 0.75 * (rng() - 0.5)
      const tone = 255 * rng()
      for (let j = 0; j < l; j++) {
        const u = j / l
        const t = x + tilt * j + bow * 4 * u * (1 - u)
        const b = floor(t),
          f = t - b
        const r = sin(PI * u) * 0.842
        dab(b, y + j, r * (1 - f), tone)
        dab(b + 1, y + j, r * f, tone)
      }
    }
    const field = new T.DataTexture(a, size, size, T.RedFormat)
    field.wrapS = field.wrapT = T.RepeatWrapping
    field.minFilter = T.LinearMipMapLinearFilter
    field.magFilter = T.LinearFilter
    field.generateMipmaps = true
    field.anisotropy = 4
    field.needsUpdate = true
    return field
  })
}

const brush = `
  varying vec3 fiber;
  varying vec3 napAxis;
  uniform sampler2D nap;
  float comb(vec2 q){
     q.x+=.0031*sin(q.y*32.+q.x*52.)+.0018*cos(q.y*18.-q.x*106.);
     return texture2D(nap,q).r-.5;
  }
  float strand(vec3 p){
    vec3 n=abs(napAxis);
    n*=n*n;
    n/=max(.001,n.x+n.y+n.z);
    #ifdef MUZZLE
      // Tufts along the upper ridge and the cheeks part at the bridge,
      // curl around the orbits and blend into the crown.
      float x=abs(p.x);
      vec2 ridge=vec2(x-.184,p.y-.047-.192*(x-.181));
      float brow=length(ridge*vec2(.711,1.04));
      float r=length(vec2(x,p.y+.065));
      float dir=atan(p.y+.065,x+.0001);
      vec2 q=vec2(.451*dir,2.18*r)+.051*p.z;
      float cheek=comb(q);
      float orbital=comb(vec2(brow*2.73,x*1.41-.34*p.y+.091*p.z));
      float eyes=(1.-smoothstep(.083,.173,brow))*smoothstep(.039,.106,x);
      float front=mix(cheek,orbital,eyes);
      float back=comb(p.xy*1.737+p.z*.216);
      return mix(back,front,1.-smoothstep(-.186,.026,p.z));
    #else
      float chest=comb(p.xy*1.818+vec2(.197*p.z,0.));
      float side=comb(p.zy*1.776+vec2(-.221*p.y,.166*p.x));
      float back=comb(p.xz*1.907);
      return n.x*side+n.y*back+n.z*chest;
    #endif
  }
`
export function plush(vertexColors, tint = 0xb19fb9) {
  const mat = standard(vertexColors ? 0xffffff : tint, { vertexColors, roughness: 0.946 })
  if (vertexColors) mat.defines = { ...mat.defines, MUZZLE: 1 }
  const nap = pile()
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.nap = { value: nap }
    shader.vertexShader =
      'varying vec3 fiber; varying vec3 napAxis;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
     fiber=position;
     napAxis=normal;
     #include <project_vertex>`,
      )
    shader.fragmentShader = brush + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
     #include <color_fragment>
     float hairs=strand(fiber);
     diffuseColor.rgb*=1.+hairs*1.292;
   `,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
     #include <normal_fragment_maps>
     normal=normalize(normal-vec3(dFdx(hairs),dFdy(hairs),0.)*.397);
   `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
     float rim=1.-clamp(dot(normalize(vViewPosition), normal),0.,1.);
     outgoingLight+= (.025*rim+.286*pow(rim,2.4))*vec3(1.,.79,.94)*(1.+hairs);
     #include <opaque_fragment>
   `,
      )
  }
  mat.customProgramCacheKey = () => (vertexColors ? 'tabby-face' : 'tabby-fibres')
  return mat
}
