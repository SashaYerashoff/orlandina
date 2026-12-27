import * as T from 'three'
import { asset, TAU } from './craft.js'
import { patch, color, standard, sweep, vec } from './shape.js'
import { sculpture } from './sculpture.js'
import { distant } from './detail.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, PI, max, min } = Math
const clock = { value: 0 }
export function bambooTime(t) {
  clock.value = t
}
const eucalyptus = [0x86a05b, 0x809952, 0x64935d, 0x699154, 0x8caa5b, 0x51906f, 0x5b7c55, 0xb7bd67]
const young = [0x769631, 0x9eae36, 0xa49936, 0xb5b747, 0x7e9528, 0xc0ad4a]
const sections = 7
const curve = (u) => 0.334 * sin(u * 4.771) + u * 0.216
const span = (u) => 0.496 - 0.178 * u

// Build the whole culm in one piece. The change in radius at each
// node is picked up by the same engraved ring in the material.
function culm(tier) {
  return asset('moso-' + tier, () => {
    const n = [9, 7, 5][tier]
    const profile =
      tier === 0
        ? [
            [0, 1.094],
            [0.034, 1.032],
            [0.248, 0.991],
            [0.923, 1],
            [0.976, 1.151],
          ]
        : tier === 1
          ? [[0, 1.043]]
          : [[0, 1]]
    const g = patch(
      n,
      sections * profile.length,
      (u, v) => {
        const i = Math.round(v * sections * profile.length)
        const t = profile[i % profile.length]
        const h = (Math.floor(i / profile.length) + t[0]) / sections
        const a = TAU * u
        const r = t[1] * span(h)
        return [curve(h) + sin(a) * r, h, cos(a) * r + sin(h * TAU) * 0.077]
      },
      false,
      true,
    )
    if (!tier) distant(g, culm(1), culm(2), true)
    return g
  })
}

function bambooCoat(dried = false) {
  return asset('bamboo-silk-' + dried, () => {
    const mat = standard(0xffffff, { roughness: 0.496, metalness: 0.033, vertexColors: dried })
    mat.customProgramCacheKey = () => 'fluted-cane-' + dried
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.seconds = clock
      const vary = 'varying vec3 vCane;varying vec3 vWoodland;varying float vSeed;\n'
      shader.vertexShader =
        'uniform float seconds;\n' +
        vary +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          vCane=position;
          vSeed=instanceMatrix[3].x*2.519+instanceMatrix[3].z*2.017;
          vWoodland=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
          #include <project_vertex>
          ${dried ? '' : bendInWind}
        `,
        )
      shader.fragmentShader =
        vary +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
           #include <color_fragment>
           vec3 W=vWoodland;
           vec3 P=vCane;
           float h=P.y;
           float angular=atan(P.x,P.z);
           float randomStrand=cos(17.*angular+.71*sin(4.*h+vSeed));
           float fibre=sin(73.*angular+randomStrand*2.+h*5.47);
           float relief=cos(14.*angular+fibre*.463)+fibre;
           float cloud=.37*sin(h*12.98+vSeed*6.817)+.46*cos(h*7.046+1.166*randomStrand+vSeed);
           vec3 coat=diffuseColor.rgb;
           coat*=1.+.037*relief+.112*randomStrand+.137*cloud;
           ${
             dried
               ? `
             float darken=smoothstep(.453,.497,abs(h));
             float node=smoothstep(.41,.498,abs(fract(h*4.+.479)-.5));
             float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
             coat*=1.-.047*darken+.026*fibre+.081*(grain-.5);
           `
               : `
             float v=fract(h*7.+.002*cos(3.*angular));
             float band=1.-smoothstep(.013,.048,abs(v-.982));
             float groove=1.-smoothstep(.005,.042,abs(v-.924));
             float shade=sin(W.x*1.013+W.z*1.466+W.y*.87)+cos(W.y*2.873-W.z*2.11);
             float sky=smoothstep(-.663,1.112,shade+cloud*.417);
             coat=mix(coat*vec3(.417,.542,.811),coat*vec3(1.34,1.149,.881),sky);
             coat=mix(coat,vec3(.694,.628,.207),band*.444);
             coat*=.541+.419*smoothstep(-.071,.413,h)+.128*sky-.359*groove;
             coat+=vec3(.051,.042,.012)*smoothstep(.739,.988,h);
           `
           }
           diffuseColor.rgb=coat;
        `,
          )
          .replace(
            '#include <normal_fragment_maps>',
            `
           #include <normal_fragment_maps>
           vec2 d=vec2(dFdx(relief),dFdy(relief));
           normal=normalize(normal-vec3(d*.019,0.));
        `,
          )
    }
    return mat
  })
}
const bendInWind = `
 vec3 gustPoint=vWoodland;
 float wave1=sin(gustPoint.x*.427+gustPoint.z*.637+seconds*1.467);
 float wave2=sin(.642*gustPoint.z-seconds*.916);
 float sway=pow(clamp((gustPoint.y-.87)*.119,.0,1.),2.);
 vec3 offset=sway*vec3(.212*wave1+.113*wave2,.019*wave2,.139*wave2);
 mvPosition.xyz+=mat3(viewMatrix)*offset;
 gl_Position=projectionMatrix*mvPosition;
`

function leafSilk() {
  return asset('long bamboo leaves', () => {
    const mat = standard(0xffffff, { vertexColors: true, side: T.DoubleSide, roughness: 0.793 })
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.seconds = clock
      shader.vertexShader =
        'uniform float seconds;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          #include <project_vertex>
          vec3 vWoodland=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
          ${bendInWind}
          float flutter=.042*sin(3.721*seconds+7.771*gustPoint.x+gustPoint.y)*uv.y;
          mvPosition.xyz+=mat3(viewMatrix)*vec3(.447*flutter,flutter,.713*flutter);
          gl_Position=projectionMatrix*mvPosition;
       `,
        )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
          #include <emissivemap_fragment>
          totalEmissiveRadiance+=vec3(.114,.162,.09)*diffuseColor.rgb;
       `,
      )
    }
    return mat
  })
}

function spray(tier) {
  return asset('moso spray-' + tier, () => {
    const d = sculpture()
    if (tier < 2)
      d.line(
        [
          [0, 0, 0],
          [0.041, 0.15, 0.197],
          [-0.037, 0.226, 0.421],
          [0.069, 0.304, 0.664],
          [0.171, 0.174, 0.935],
        ],
        (t) => 0.018 - 0.016 * t,
        0x9ba741,
        tier ? 3 : 6,
        tier ? 3 : 4,
      )
    for (let i = 0; i < 9; i++) {
      const s = i % 2 ? 1 : -1
      const f = i / 8
      const angle = s * (1.042 - 0.699 * f + 0.33 * sin(8.264 * i))
      const length = 0.626 + 0.164 * sin(3.21 * i + 0.96)
      const start = 0.197 + 0.612 * f
      const startY = 0.131 + 0.16 * sin(0.921 * PI * f)
      const rise = 0.127 + 0.242 * cos(5.781 * i)
      const tone = color([0x8aaf5b, 0x80b358, 0x659849, 0xb0c749][i % 4])
      const width = 0.126 + 0.068 * sin(PI * f)
      const cols = tier ? 1 : 2,
        rows = tier ? 2 : 5
      d.coat(
        patch(
          cols,
          rows,
          (u, v) => {
            const w = (u - 0.5) * width * sin(PI * (v * 0.981 + 0.011)) ** 0.81
            const vein = 1 - 2 * Math.abs(u - 0.5)
            const r = v * length
            const x = 0.061 * sin(f * 6.14) + 0.149 * f * f + r * sin(angle) + cos(angle) * w
            const z = start + r * cos(angle) - sin(angle) * w
            const y =
              startY +
              v * rise +
              0.114 * sin(v * PI) -
              0.291 * v * v +
              w * (s * 0.38 + i * 0.067) +
              0.019 * vein
            const c = tone
              .clone()
              .lerp(color(0xe4ee8f), 0.26 * vein + 0.27 * v ** 3)
              .multiplyScalar(0.669 + 0.351 * v + 0.319 * u)
            return [x, y, z, c]
          },
          true,
        ),
      )
    }
    const g = d.combine()
    if (!tier) distant(g, spray(1), spray(2), true)
    return g
  })
}

export function bamboo(b, x, y, z, s = 1, seed = 21, count = 17) {
  const rng = randomSeed(seed * 177 + 11)
  const trunk = culm(0),
    mat = bambooCoat(),
    leaves = spray(0),
    leafMat = leafSilk()
  const a = b.at(x, y, z, seed, s)
  const along = vec(),
    roll = new T.Euler()
  for (let n = 0; n < count; n++) {
    const u = (rng() - 0.5) * 4.726,
      v = (rng() - 0.5) * 4.699
    const base = min(-0.463 - 0.517 * rng(), (-0.431 - y) / s)
    const h = 6.362 + 5.372 * rng()
    const width = 0.097 + 0.161 * rng()
    const tilt = (rng() - 0.5) * 0.198
    const spread = (rng() - 0.5) * 0.164
    const c = eucalyptus[Math.floor(rng() * eucalyptus.length)]
    a.put(trunk, c, u, base, v, width, h, width, [spread, 0, tilt], mat, true)
    roll.set(spread, 0, tilt, 'YXZ')
    const first = 1 + Math.floor(rng() * 2)
    for (let i = first; i <= 7; i++) {
      if (i !== 7 && rng() < 0.563) continue
      const t = i / 7
      const angle = TAU * rng()
      const scale = 0.713 + rng() * 0.647
      along.set(curve(t) * width, t * h, sin(t * TAU) * width * 0.077).applyEuler(roll)
      const tint = [0xa6c886, 0xd1e4c4, 0x87bf99, 0xf5ebbd][(i + n) % 4]
      a.put(
        leaves,
        tint,
        u + along.x,
        base + along.y,
        v + along.z,
        scale,
        scale,
        scale,
        [-0.37 + rng() * 0.68, angle, tilt],
        leafMat,
        false,
      )
    }
  }
  for (let i = 0; i < 4; i++) {
    const u = (rng() - 0.5) * 4.21,
      v = (rng() - 0.5) * 4.667
    for (let j = 0; j < 4; j++)
      a.put(
        leaves,
        0xe4e9a1,
        u,
        0.47 + rng() * 0.61,
        v,
        1.17,
        1.483,
        1.131,
        [-0.73 + 0.434 * rng(), 2.399 * j + u, 0.463 - v * 0.372],
        leafMat,
        false,
      )
  }
}

// The poles at the water's edge have a concave cut, a narrow pale wall
// and several slightly swollen nodes, with a different rhythm on each
// trunk. The section across the back lip closes the bore in darkness.
function splitCane(full = true) {
  return asset('split bamboo ' + full, () => {
    const seam = full
      ? [
          [0.001, -0.417, 0.014],
          [0.323, -0.431, 0.034],
          [0.354, -0.484, 0.181],
          [0.369, -0.499, 0.863],
          [0.392, -0.502, 1.51],
          [0.472, -0.501, 1.756],
          [0.491, -0.497, 1.12],
          [0.498, -0.483, 0.743],
        ]
      : [
          [0.001, -0.429, 0.019],
          [0.352, -0.499, 0.091],
          [0.478, -0.5, 1.41],
          [0.496, -0.492, 0.817],
        ]
    const profile = [...seam]
    for (const node of [-0.306, -0.036, 0.283]) {
      if (full) profile.push([0.481, node - 0.057, 0.913], [0.495, node - 0.014, 0.681])
      profile.push(
        [0.506, node - 0.007, 0.496],
        [0.519, node - 0.002, 0.738],
        [0.517, node + 0.002, 1.341],
        [0.493, node + 0.006, 1.09],
      )
      if (full) profile.push([0.492, node + 0.021, 0.883])
    }
    for (const [w, z, t] of seam.slice().reverse()) profile.push([w, -z, t])
    const g = patch(
      full ? 14 : 8,
      profile.length - 1,
      (u, v) => {
        const a = u * TAU
        const [r, h, tone] = profile[Math.round(v * (profile.length - 1))]
        const split = (0.0037 * sin(a * 4.039) + 0.0023 * cos(a * 7.016)) * Math.abs(2 * h) ** 16
        const shade = (tone > 1.3 ? color(0xffecc8) : color(0xffffff)).multiplyScalar(tone)
        return [r * sin(a), h + split, r * cos(a), shade]
      },
      false,
      true,
    )
    if (full) distant(g, splitCane(false))
    return g
  })
}

export function harvested(b, f) {
  const { w, d, index } = f
  const rng = randomSeed(19561 + index)
  const n = Math.round(w / 0.281)
  const stem = splitCane(),
    skin = bambooCoat(true)
  for (let j = 0; j < n; j++) {
    const dx = ((j - (n - 1) * 0.5) * w) / n
    const width = (w / n) * (0.988 + rng() * 0.042)
    const length = d + (rng() - 0.53) * 0.232
    const shift = (rng() - 0.5) * 0.136
    const c = young[Math.floor(rng() * young.length)]
    b.put(
      stem,
      c,
      dx,
      -width * 0.495,
      shift,
      width,
      length,
      width,
      [PI * 0.5 * (rng() > 0.45 ? -1 : 1), 0, 0],
      skin,
    )
  }
}
