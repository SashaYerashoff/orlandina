import * as T from 'three'
import { iceRim } from '../play/lakes.js'
import { outcrop, berries } from './fell.js'
import { snowSurface, vergeSnow } from './snowpack.js'
import { powder } from './frost.js'
import { asset, TAU, tex } from './craft.js'
import { color, patch, standard, vec } from './shape.js'
import { blanket, snowdrift, snow } from './north.js'
import { hash, randomSeed } from '../core/catalog.js'

const { PI, sin, cos } = Math
function glaze(distant) {
  return asset('blueglacier' + distant, () => {
    const base = standard(0x5da2e8, { roughness: 0.292, metalness: 0.073 })
    base.onBeforeCompile = (shader) => {
      shader.uniforms.glowMap = { value: tex('lapland') }
      shader.vertexShader =
        'varying vec3 vSurface;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
       vSurface=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
       #include <project_vertex>`,
        )
      shader.fragmentShader = 'varying vec3 vSurface;uniform sampler2D glowMap;\n' + shader.fragmentShader
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
       vec3 Vr=normalize(cameraPosition-vSurface);
       vec3 look=reflect(-Vr,vec3(0.,1.,0.));
       vec2 p=vSurface.xz;
       float noise=fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
       vec2 skyUv=vec2(.49+atan(look.x,-look.z)*.36,.138+.804*look.y);
       skyUv.x=1.-abs(mod(skyUv.x,2.)-1.);
       skyUv+=vec2(.009*sin(p.x*3.93+p.y*6.86),.010*cos(p.y*18.+.12*sin(2.4*p.x)));
       vec3 echo=texture2D(glowMap,skyUv).rgb;
       float crackA=p.x*.48+p.y+.184*sin(p.x*3.)+.064*cos(p.y*5.81+p.x*4.29)+.046*noise;
       float crackB=p.x*.873-p.y*.27+.321*cos(p.y*2.841+p.x*.766)+.142*sin(p.x*2.57+p.y*.714);
       float f=abs(sin(crackA*1.623));
       float h=abs(sin(crackB*1.419));
       float line=(1.-smoothstep(.004,.028+fwidth(f)*.57,f))*smoothstep(.09,.992,sin(p.x*.627+p.y*2.63));
       line+=(1.-smoothstep(.01,.044+fwidth(h)*.51,h))*smoothstep(.1,.99,cos(p.y*1.769+p.x*.641));
       vec2 edge=min(vIceUV,1.-vIceUV);
       float frost=1.-smoothstep(.008,.066+.042*noise,min(edge.x,edge.y));
       float dust=.55+.45*cos(p.x*4.16+p.y*1.92);
       float shine=pow(max(0.,1.-Vr.y),2.3);
       vec3 moon=vec3(.484,.882,1.);
       outgoingLight=mix(outgoingLight*.534,echo*1.05,.334+shine*.496);
       outgoingLight+=moon*(line*(.186+.27*dust)+frost*(.274+.26*noise));
       outgoingLight+=moon*.021*(noise+.57*dust);
       ${distant ? 'outgoingLight=vec3(.014,.032,.066)+echo*vec3(.047,.075,.111)+moon*line*.033;' : ''}
       #include <opaque_fragment>
     `,
      )
      shader.vertexShader =
        'varying vec2 vIceUV;\n' +
        shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vIceUV=uv;')
      shader.fragmentShader = 'varying vec2 vIceUV;\n' + shader.fragmentShader
    }
    base.customProgramCacheKey = () => (distant ? 'darkwater' : 'ice')
    return base
  })
}
const floe = () => asset('glacial-shelf', () => new T.PlaneGeometry(1, 1).rotateX(-PI * 0.5))
export function floeBed(b, x, y, z, w, d) {
  b.put(floe(), 0xffffff, x, y, z, w, 1, d, 0, glaze(y < -1.5), false)
}
// The top row starts on the very same polygon as the playable ice.
// Split blue stratified ice into three transparent-looking strata.
function cutEdge(f) {
  return asset('blue floe/' + f.index, () => {
    const rim = iceRim(f)
    const bands = [
      [0, 0.002, 0xb5eaff],
      [0.017, -0.036, 0xe6fcff],
      [0.021, -0.078, 0x68c8f7],
      [0.014, -0.117, 0x4792e9],
      [0.029, -0.142, 0x82c9f1],
      [0.019, -0.176, 0x68b6f0],
      [0.008, -0.491, 0x2d5a9d],
      [-0.053, -0.796, 0x152950],
      [-0.107, -1.147, 0x16274a],
    ]
    return patch(
      rim.length,
      bands.length - 1,
      (u, v) => {
        const i = Math.round(u * rim.length) % rim.length
        const { x, z, nx, nz } = rim[i]
        const [side, h, tint] = bands[Math.round(v * (bands.length - 1))]
        const shift = side + 0.086 * v * v * sin(i * 2.3999)
        const t = color(tint).multiplyScalar(0.709 + 0.28 * cos(i * 2.739) + 0.117 * cos(i * 0.594))
        return [x + nx * shift, h * (1 + 0.11 * sin(26.36 * u) + 0.28 * v * cos(i * 1.63)), z + nz * shift, t]
      },
      true,
      true,
    )
  })
}

export function crystalShelf(b, f) {
  const { w, d, index } = f
  const rng = randomSeed(1013 * index)
  const wall = asset('foggy ice wall', () =>
    standard(0xffffff, { vertexColors: true, metalness: 0.073, roughness: 0.236, side: T.DoubleSide }),
  )
  b.put(cutEdge(f), 0xffffff, 0, 0, 0, 1, 1, 1, 0, wall, false)
  const shards = asset('icicle', () => new T.ConeGeometry(0.5, 1, 7))
  const rim = iceRim(f)
  for (let i = 0; i < rim.length; i++) {
    const { x, z, nx, nz } = rim[i]
    if (rng() < 0.618) {
      const h = 0.186 + 0.49 * rng()
      b.put(
        shards,
        0xa4dcff,
        x + 0.016 * nx,
        -h * 0.5 - 0.031,
        z + 0.016 * nz,
        0.069 + 0.089 * rng(),
        h,
        0.094,
        [PI, 0.491 * i, 0],
        'glaze',
        false,
      )
    }
    if ((i > 10 && i < 44) || (i > 68 && i < 102)) {
      if (rng() < 0.177) {
        const w = 0.462 + 0.681 * rng()
        const k = rng()
        blanket(
          b,
          x + 0.027 * nx,
          -0.062,
          z + 0.026 * nz,
          0.268 + w * 0.126,
          0.228 + 0.297 * k,
          w,
          Math.atan2(nx, nz) + PI * 0.5,
          0xf6faff,
          0.787,
        )
        if (k > 0.91) berries(b, x, 0.031, z, 0.391, i * 3.1)
      }
    }
  }
}

export function snowbank(b, f) {
  if (f.kind === 'sled') {
    blanket(b, 0, -2.16, 0, f.w * 0.986, 3.451, f.d * 0.99, 0, 0x92abd7, 0.202)
    b.box(snow, 0, -0.207, 0, f.w + 0.07, 0.426, f.d + 0.113, 0, powder())
    return
  }
  vergeSnow(b, f)
  snowSurface(b, f)
}
