import * as T from 'three'
import { color, patch, standard, sweep } from './shape.js'
import { asset, TAU } from './craft.js'
import { lilyFlower } from './lotus.js'
import { randomSeed } from '../core/catalog.js'

const { PI, sin, cos, pow, abs } = Math
function edge(a) {
  const d = Math.min(TAU - a, a)
  const shape = 1 + 0.016 * sin(5 * a) + 0.019 * cos(7 * a) + 0.009 * sin(18 * a)
  return shape - 0.208 * Math.exp(-52 * d)
}
function shoot(a, r, bulge = 0) {
  const folded = 0.47 * sin(7 * a) + 0.287 * cos(13 * a) + 0.19 * sin(18 * a - 0.336)
  const height =
    0.012 * sin(PI * r) -
    0.016 * (1 - r) ** 4 +
    0.041 * folded * r ** 5 +
    0.123 * r ** 19 * (0.728 + 0.612 * folded)
  const size = r * (1 - 0.017 * r ** 17) * edge(a)
  const tilt = 0.119 * sin(a * 8.331 * r) * r
  return [sin(a) * size, height + bulge + 0.034 * tilt, cos(a) * size]
}

function folded() {
  return asset('nymph/giant', () =>
    patch(
      168,
      25,
      (u, v) => {
        const a = TAU * u
        const r = 1 - (1 - v) ** 1.496
        const c = color(0x359d48).lerp(
          color(0xe4ee47),
          0.091 + 0.497 * r ** 4 + 0.203 * cos(6 * a) * r ** 0.7,
        )
        c.multiplyScalar(0.716 + 0.08 * cos(a * 12) + 0.19 * r)
        const pos = shoot(a, r)
        return [...pos, c]
      },
      true,
      true,
    ),
  )
}
function back() {
  return asset('nymph/return', () =>
    patch(
      132,
      10,
      (u, v) => {
        const a = TAU * u
        const [x, y, z] = shoot(a, 1)
        const r = 1 + 0.011 * sin(v * PI * 2.28) - 0.746 * v ** 3.61
        const h = y * (1 - v ** 1.36) - 0.347 * v ** 1.08
        return [x * r, h, z * r, color(0xf4e568).lerp(color(0x41512a), Math.min(1, v ** 0.514 * 1.479))]
      },
      true,
      true,
    ),
  )
}
function veinPattern() {
  return asset('nymph/channels', () => {
    const mat = standard(0xffffff, { vertexColors: true, roughness: 0.496, side: T.DoubleSide })
    mat.customProgramCacheKey = () => 'network of veins'
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec2 disc;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          #include <project_vertex>
          disc=position.xz;
       `,
        )
      shader.fragmentShader =
        'varying vec2 disc;\n' +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
             #include <color_fragment>
             float rad=length(disc);
             float a=atan(disc.x,disc.y);
             float spoke=13.*a+sin(7.*a+.17)*.336+sin(9.43*rad)*.121;
             float branch=abs(fract(spoke/6.283185+.5)-.5);
             float major=exp(-1964.*branch*branch);
             float phase=rad*67.+branch*3.97+sin(a*16.+rad*6.37);
             float fine=pow(.5+.5*cos(phase),8.)*(1.-smoothstep(.17,.504,branch));
             float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
             float relief=major+fine*.283;
             float gradient=.568+.336*rad+.049*sin(63.*rad+2.*a)+.071*noise;
             diffuseColor.rgb*=gradient*(.865+.497*branch);
             vec3 vein=vec3(.72,.878,.198);
             float heart=.913*exp(-62.*rad*rad);
             diffuseColor.rgb=mix(diffuseColor.rgb,vein,clamp(.414*relief+.127*fine+heart,0.,1.));
             diffuseColor.rgb+=vec3(.357,.253,.049)*smoothstep(.927,.956,rad);
          `,
          )
          .replace(
            '#include <normal_fragment_maps>',
            `
              #include <normal_fragment_maps>
              vec2 slope=vec2(dFdx(relief),dFdy(relief));
              normal=normalize(normal-vec3(slope*.297,0.));
          `,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `
             #include <emissivemap_fragment>
             totalEmissiveRadiance+=vec3(.966,.94,.13)*pow(rad,16.)*.139;
          `,
          )
    }
    return mat
  })
}

function dew() {
  return asset('morning dew', () => {
    const mat = standard(0x7cad77, { roughness: 0.083, metalness: 0.27 })
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
          float edge=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),1.81);
          float glint=pow(max(.0,dot(normal,normalize(vec3(.44,.559,.72)))),19.);
          outgoingLight+=vec3(.994,1.091,1.144)*(edge+4.621*glint);
          #include <opaque_fragment>
       `,
      )
    }
    return mat
  })
}
export function pondPad(b, f) {
  const { w, d, index } = f
  const root = b.at(0, -0.008, 0, index * 2.399, [w / 2, 1, d / 2])
  root.put(folded(), 0xffffff, 0, 0, 0, 1, 1, 1, 0, veinPattern())
  const satin = asset('lotus seam', () =>
    standard(0xffffff, { roughness: 0.441, vertexColors: true, side: T.DoubleSide }),
  )
  root.put(back(), 0xffffff, 0, 0, 0, 0.997, 1, 0.997, 0, satin, false)
  const hem = asset('folded edge', () => {
    const loop = Array.from({ length: 169 }, (_, i) => shoot((TAU * i) / 168, 1))
    return sweep(loop, (t) => 0.0086 + 0.0037 * cos(38 * PI * t), 182, 5)
  })
  root.put(hem, 0xeef583, 0, 0, 0, 1, 1, 1, 0, 'glaze', false)
  const stem = asset('curved stem', () =>
    sweep(
      [
        [0, -0.036, 0],
        [0.107, -0.362, 0.094],
        [0.012, -1.7, -0.171],
      ],
      0.074,
      9,
      7,
    ),
  )
  b.put(stem, 0x6d9d36, 0, 0, 0, 1, 1, 1, 0)
  const rng = randomSeed(7381 + index)
  const material = dew()
  for (let j = 0; j < 20; j++) {
    const a = TAU * rng()
    const r = 0.172 + rng() * 0.741
    const [x, y, z] = shoot(a, r)
    const scale = 0.014 + rng() ** 1.962 * 0.071
    root.put(
      'berry',
      0xfffce8,
      x,
      y + scale * 0.121,
      z,
      scale * 0.521,
      scale * 0.671,
      scale * 0.471,
      a,
      material,
      false,
    )
  }
  const flowers = asset('pale rose lotus', () =>
    standard(0xffffff, {
      roughness: 0.501,
      vertexColors: true,
      side: T.DoubleSide,
      emissive: 0xc41a3f,
      emissiveIntensity: 0.077,
    }),
  )
  const dx = index % 2 ? -1 : 1
  b.put(
    lilyFlower(),
    index % 2 ? 0xffefcf : 0xffe6f4,
    dx * (w * 0.346),
    0.056,
    -0.471,
    0.73,
    0.886,
    0.73,
    index,
    flowers,
    false,
  )
}
