import * as T from 'three'
import { asset, TAU, tex, turned } from './craft.js'
import { distant } from './detail.js'
import { baltic } from './baltic.js'
import { lantern as lamp } from './embers.js'
import { patch, standard, vec } from './shape.js'

const { PI, sin, cos, pow, abs } = Math

// The upper faces collect moss and the waterline stays wet. Stone and
// moss use independent triplanar projections, so they also work on the
// carved lantern caps, tilted boulders and broad rocky banks.
function gardenRock() {
  return asset('stone/lichen', () => {
    const mat = standard(0xffffff, { map: tex('hikari'), roughness: 0.683 })
    mat.customProgramCacheKey = () => 'wet-moss'
    mat.onBeforeCompile = (shader) => {
      const vars = 'varying vec3 gardenPoint;varying vec3 gardenUp;\n'
      shader.vertexShader =
        vars +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          #include <project_vertex>
          mat3 axis=mat3(modelMatrix*instanceMatrix);
          vec3 correction=vec3(dot(axis[0],axis[0]),dot(axis[1],axis[1]),dot(axis[2],axis[2]));
          gardenUp=normalize(axis*(normal/correction));
          gardenPoint=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
       `,
        )
      shader.fragmentShader =
        vars +
        shader.fragmentShader
          .replace(
            '#include <map_pars_fragment>',
            `
             #include <map_pars_fragment>
             vec3 lichenAt(vec2 uv,vec2 origin){
                vec2 mirror=1.-abs(mod(uv,2.)-1.);
                return texture2D(map,origin+.012+.476*mirror).rgb;
             }
             vec3 sampleGarden(vec3 p,vec3 blend,vec2 origin){
                return lichenAt(p.zy,origin)*blend.x+lichenAt(p.xz,origin)*blend.y+lichenAt(p.xy,origin)*blend.z;
             }
          `,
          )
          .replace(
            '#include <map_fragment>',
            `
             vec3 up=normalize(gardenUp);
             vec3 p=gardenPoint;
             vec3 blend=pow(abs(up),vec3(3.14));
             blend/=max(.001,blend.x+blend.y+blend.z);
             vec3 stone=sampleGarden(p*.521,blend,vec2(0.,.5));
             vec3 moss=sampleGarden(p*.449+stone.r*.029,blend,vec2(.5,.5));
             float edge=sin(p.x*4.44+p.z*1.52)+cos(p.x*1.718-p.z*4.917)+.36*cos(p.z*11.531+p.y*7.7);
             float tuft=up.y+.108*edge+.554*(moss.g-.374)+.169*stone.r;
             float green=smoothstep(.367,.529,tuft)*smoothstep(-.156,.04,p.y);
             float wet=1.-smoothstep(-.152,.184,p.y+.091*stone.b);
             vec3 chalk=diffuseColor.rgb*(stone*1.277+vec3(.055,.059,.063))*(1.-wet*.517);
             vec3 coat=diffuseColor.rgb*vec3(.399,.984,4.77)*moss;
             coat+=vec3(.013,.023,.005);
             diffuseColor.rgb=mix(chalk,coat,green);
             float relief=dot(diffuseColor.rgb,vec3(.326,.53,.144))+.081*green;
          `,
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `
             #include <roughnessmap_fragment>
             roughnessFactor=clamp(.721-wet*.453+.147*green,.24,.89);
          `,
          )
          .replace(
            '#include <normal_fragment_maps>',
            `
             #include <normal_fragment_maps>
             vec2 ripple=vec2(dFdx(relief),dFdy(relief));
             normal=normalize(normal-vec3(clamp(ripple*1.631,vec2(-.311),vec2(.311)),0.));
          `,
          )
    }
    return mat
  })
}

function boulder(tier) {
  return asset('garden rock ' + tier, () => {
    const g = patch(
      [19, 12, 8][tier],
      [12, 8, 6][tier],
      (u, v) => {
        const a = TAU * u,
          t = (v - 0.5) * PI
        const x = cos(a) * cos(t),
          z = sin(a) * cos(t),
          y = sin(t)
        const f =
          0.49 *
          (1 + 0.072 * sin(x * 5.36 - z * 1.12) * cos(z * 7.6 + 7 * y) + 0.055 * sin(x * 13 + 7 * z + y * 3))
        const rise = 0.497 * (1 + 0.083 * sin(x * 5.27 - z * 3.643) + 0.042 * cos(z * 11.37 + x * 2.7))
        return [x * f + 0.076 * y, y * rise, z * f + 0.04 * cos(y * 1.844)]
      },
      true,
      true,
    )
    if (tier === 0) distant(g, boulder(1), boulder(2))
    if (tier === 1) distant(g, boulder(2))
    return g
  })
}
export function mossStone(b, x, y, z, w, h, d, r = 0, tint = 0xb9a395, detail = true) {
  b.put(boulder(detail ? 0 : 1), tint, x, y, z, w, h, d, r, gardenRock(), detail)
}

const sandstone = 0xa99791,
  ash = 0x756373,
  gold = 0xf5b041
function flamePaper() {
  return asset('lit rice paper', () => {
    const m = standard(0xffbe64, { roughness: 0.874 })
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 glowPos;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
         #include <project_vertex>
         glowPos=position;
       `,
        )
      shader.fragmentShader =
        'varying vec3 glowPos;\n' +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `
          #include <emissivemap_fragment>
          float fibres=sin(187.14*glowPos.z+174.17*glowPos.x)*sin(313.41*glowPos.y);
          float warmth=clamp(1.-1.74*abs(glowPos.y),.08,1.);
          totalEmissiveRadiance+=vec3(2.693,.853,.128)*(.311+.937*warmth+.054*fibres);
       `,
        )
    }
    return m
  })
}
const aura = () =>
  asset(
    'lamp/aura',
    () =>
      new T.ShaderMaterial({
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        vertexShader: `
    varying vec2 v;
    void main(){
       v=uv-.5;
       vec4 at=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
       at.xy+=position.xy*length(instanceMatrix[0].xyz);
       at.z+=.128*length(instanceMatrix[0].xyz);
       gl_Position=projectionMatrix*at;
    }`,
        fragmentShader: `
    varying vec2 v;
    void main(){
       float d=length(v);
       float a=exp(-d*11.71)+.213*exp(-d*7.);
       gl_FragColor=vec4(1.873,.527,.067,.496*a*(1.-smoothstep(.38,.5,d)));
       #include <colorspace_fragment>
    }`,
      }),
  )
export function paperGlow(b, x, y, z, span = 3, power = 2.21) {
  b.put('paper', 0xffffff, x, y, z, span, span, span, 0, aura(), false)
  const at = vec(x, y, z)
  if (b.transform) at.applyMatrix4(b.transform)
  lamp(b.node, at, { tint: 0xff9f37, power, range: 4.96, flicker: 0.331, rise: 0 })
}

function cap(small = false) {
  return asset('lantern/hat' + small, () => {
    // A granite canopy with six curling corners, a radiused lip and
    // steeply curved central pitch. The profile includes the underside.
    const band = [
      [0.003, -0.012],
      [0.253, -0.021],
      [0.413, -0.019],
      [0.567, -0.039],
      [0.608, -0.016],
      [0.607, 0.042],
      [0.588, 0.063],
      [0.489, 0.098],
      [0.324, 0.168],
      [0.188, 0.264],
      [0.123, 0.351],
      [0.004, 0.379],
    ]
    const g = patch(
      small ? 12 : 36,
      band.length - 1,
      (u, v) => {
        const a = TAU * u
        const [rad, y] = band[Math.round(v * (band.length - 1))]
        const corner = (0.5 + 0.5 * cos(6 * a)) ** 1.708
        const r = rad * (1 + 0.154 * corner + 0.02 * sin(a * 13))
        const h = y + (0.092 * corner + 0.016 * cos(a * 14.37)) * pow(rad / 0.657, 3)
        return [r * sin(a), h, r * cos(a)]
      },
      false,
      true,
    )
    return small ? g : distant(g, cap(true))
  })
}
function carved(name, profile, sides) {
  return asset(name, () =>
    distant(
      turned(profile, sides),
      asset(name + '/reduced', () => turned(profile, 7)),
    ),
  )
}

export function toro(b, x, y, z, size = 1, angle = 0, detail = true) {
  const a = b.at(x, y, z, angle, size)
  const base = carved(
    'toro/yukimi',
    [
      [0, -0.196],
      [0.349, -0.196],
      [0.377, 0.036],
      [0.333, 0.091],
      [0.292, 0.124],
      [0.293, 0.159],
      [0.212, 0.188],
      [0.169, 0.243],
      [0.126, 0.648],
      [0.163, 0.706],
      [0.256, 0.732],
      [0.329, 0.81],
      [0.362, 0.876],
      [0.353, 0.934],
      [0, 0.934],
    ],
    12,
  )
  const top = carved(
    'toro/finial',
    [
      [0.041, 0],
      [0.174, 0.014],
      [0.18, 0.058],
      [0.129, 0.097],
      [0.117, 0.163],
      [0.152, 0.195],
      [0.133, 0.268],
      [0.048, 0.322],
      [0.011, 0.396],
    ],
    14,
  )
  const basalt = baltic('basalt')
  a.put(base, sandstone, 0, -0.021, 0, 1.08, 1, 1.08, 0, basalt)
  a.put(cap(), 0xf6e6e1, 0, 1.467, 0, 1, 1, 1, 0.147, gardenRock())
  a.put(top, 0x89787d, 0, 1.749, 0, 1, 1, 1, 0, basalt)
  a.bar(ash, 0, 0.919, 0, 0.627, 0.104, 0.624, 0.029, basalt)
  a.bar(sandstone, 0, 1.403, 0, 0.648, 0.089, 0.641, 0.03, basalt)
  a.box(0xffebb2, 0, 1.17, 0, 0.416, 0.473, 0.416, 0, flamePaper())
  for (const s of [-1, 1]) {
    for (const v of [-1, 1]) a.bar(sandstone, 0.223 * s, 1.172, v * 0.227, 0.09, 0.481, 0.091, 0, basalt)
    if (detail) {
      a.bar(ash, 0, 1.231, s * 0.219, 0.45, 0.029, 0.031, 0, basalt)
      a.bar(ash, 0, 1.181, s * 0.218, 0.029, 0.466, 0.032, 0, basalt)
      a.bar(ash, s * 0.219, 1.231, 0, 0.031, 0.028, 0.446, 0, basalt)
      a.bar(ash, s * 0.219, 1.181, 0, 0.032, 0.465, 0.029, 0, basalt)
    }
  }
  paperGlow(a, 0, 1.18, 0, 3.291, 2.81)
}

function ribs(tier = 0) {
  return asset('bamboo-ribs' + tier, () => {
    const g = patch(
      [19, 12, 8][tier],
      [38, 8, 6][tier],
      (u, v) => {
        const a = TAU * u
        const radius = 0.204 + 0.212 * sin(PI * v) ** 0.731 - 0.024 * (Math.round(v * 38) % 2)
        return [sin(a) * radius, v - 0.5, cos(a) * radius]
      },
      false,
      true,
    )
    return tier ? g : distant(g, ribs(1), ribs(2), true)
  })
}
export function lantern(b, x, y, z, s = 1) {
  const a = b.at(x, y, z, 0, s)
  const lamp = ribs()
  const rim = carved(
    'lantern/brass',
    [
      [0.004, 0.043],
      [0.208, 0.043],
      [0.255, 0.02],
      [0.257, -0.041],
      [0.203, -0.073],
      [0.091, -0.086],
      [0.041, -0.137],
      [0, -0.144],
    ],
    14,
  )
  a.put(lamp, 0xff8931, 0, 0, 0, 1, 1, 1, 0, flamePaper())
  for (const n of [-1, 1]) {
    a.put(rim, 0x591e31, 0, n * 0.493, 0, 1, 1, 1, [n === 1 ? PI : 0, 0, 0], 'glaze')
    a.put('pole', gold, 0, n * 0.439, 0, 0.591, 0.027, 0.591, 0, 'foil')
    a.put('pole', 0xa12215, 0, n * 0.287, 0, 0.734, 0.039, 0.738)
  }
  a.put('pot', 0xbb2c0f, 0, -0.732, 0, 0.121, 0.309, 0.114, 0, 'velvet')
  a.put('berry', gold, 0, -0.631, 0, 0.137, 0.116, 0.137, 0, 'foil')
  paperGlow(a, 0, 0, 0, 3.911, 3.949)
}
