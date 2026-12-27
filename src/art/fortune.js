import * as T from 'three'
import { asset, TAU } from './craft.js'
import { baltic } from './baltic.js'
import { standard } from './shape.js'
import { maple } from './momiji.js'
import { pagoda, cluster } from './grove.js'
import { mossStone, lantern, toro } from './lanterns.js'
import { torii, crest } from './torii.js'
import { rail } from './engawa.js'
import { lawn } from './garden.js'
import { randomSeed } from '../core/catalog.js'

const { PI, sin, cos } = Math
const black = 0x291e34,
  red = 0xc12918,
  wine = 0x781b19,
  gold = 0xf5bd4a

// Lacquer and gold dust on a single part of the floor. All of the bright
// moving circles are reserved for hazards, the inlay is flush with the wood.
function medallion() {
  return asset('chrysanthemum', () => {
    const m = standard(0xffffff, {
      roughness: 0.481,
      metalness: 0.264,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
    m.onBeforeCompile = (shader) => {
      const vars = 'varying vec2 plate;\n'
      shader.vertexShader =
        vars +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          #include <project_vertex>
          plate=uv*2.-1.;
       `,
        )
      shader.fragmentShader =
        vars +
        shader.fragmentShader
          .replace(
            '#include <color_pars_fragment>',
            `
             #include <color_pars_fragment>
             float band(float q,float x,float t,float f){return 1.-smoothstep(t-f,t+f,abs(q-x));}
          `,
          )
          .replace(
            '#include <color_fragment>',
            `
             #include <color_fragment>
             vec2 point=plate;
             float r=length(point);
             if(r>1.) discard;
             float a=atan(point.y,point.x+.00001);
             float h=clamp(fwidth(r),.001,.011);
             float fold=cos(a*20.);
             float petal=.129+(r-.43)*(r-.43)*2.71;
             float line=band(.511*(1.-fold),.801-petal,.046,h*12.);
             float vein=smoothstep(.15,.83,cos(a*20.))*(1.-smoothstep(.42,.687,r));
             float outer=cos(a*40.);
             float border=band(r,.963,.017,h)+band(r,.75,.007,h)+.87*band(r,.718,.006,h);
             float braid=band(r,.843+outer*.062,.008,h)+band(r,.843-outer*.062,.008,h);
             float circle=band(r,.165,.021,h)+band(r,.211,.008,h);
             vec3 plum=mix(vec3(.063,.014,.026),vec3(.243,.042,.019),vein*.573+.244+.168*fold);
             vec3 cover=mix(plum,vec3(.292,.051,.035),smoothstep(.709,.754,r));
             cover=mix(cover,vec3(.087,.012,.017),smoothstep(.916,.924,r));
             float gilt=clamp(circle+border+.653*braid+.671*line*smoothstep(.217,.23,r)*(1.-smoothstep(.674,.708,r)),.0,1.);
             float n=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
             diffuseColor.rgb=mix(cover,vec3(.784,.353,.081),gilt)*(.95+.142*n);
          `,
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `
             #include <roughnessmap_fragment>
             roughnessFactor=.503-.211*gilt;
          `,
          )
    }
    return m
  })
}

function stair(b) {
  const paint = baltic('lacquer'),
    stone = baltic('basalt')
  const n = 20,
    d = 0.567,
    h = 0.229
  const depth = n * d,
    lift = n * h
  for (let j = 0; j < n; j++) {
    const z = -(j + 0.5) * d,
      y = j * h
    const a = b.at(0, y, z)
    a.bar(j % 3 === 0 ? 0x89777b : 0x736570, 0, -0.153, 0, 9.276, 0.311, d + 0.083, 0, stone)
    a.bar(0xa58d82, 0, -0.029, d * 0.451, 9.29, 0.072, 0.149, 0, stone)
    for (const s of [-1, 1]) {
      a.bar(red, s * 4.238, 0.561, 0, 0.172, 1.278, 0.189, 0, paint)
      if (j % 3 === 0) {
        a.bar(black, s * 4.233, 1.276, 0, 0.246, 0.264, 0.246, 0, paint)
        a.put('berry', gold, s * 4.237, 1.476, 0, 0.266, 0.287, 0.263, 0, 'foil')
      }
    }
  }
  for (const s of [-1, 1]) {
    for (const y of [0.391, 1.097]) {
      const x = 4.236 * s
      b.post(red, [x, y, 0], [x, y + lift, -depth], y > 0.6 ? 0.209 : 0.111, paint, true)
    }
    for (let i = 0; i < 5; i++) {
      const z = i * 3.1
      const x = s * (6.73 + sin(z * 1.35) * 0.541)
      const h = z * 0.867 + 6.475
      mossStone(b, x, -2, -z, 6.127, h, 5.934, i * 0.158, 0xcac2a8, false)
      if (i % 2 !== 0) toro(b, x - 0.966 * s, h * 0.5 - 2, -z, 1.462, 0.463 * s, false)
    }
    maple(b, s * 7.493, 2.973, -6.83, 1.667 + sin(s) * 0.19, 437 + s, false)
  }
  const house = b.at(0, lift, -depth - 5.657)
  house.bar(0x675361, 0, -3.141, 0, 15.383, 6.177, 12.148, 0, stone)
  house.bar(0xa08c81, 0, -0.179, 0, 15.783, 0.442, 12.594, 0, stone)
  pagoda(house, 0, 0, 0, 2.057, 0, 3, false)
}

export function fortune(b, f, upper, detail) {
  const { w, d } = f
  const rng = randomSeed(9147)
  const stone = baltic('basalt'),
    paint = baltic('lacquer')
  b.put('paper', 0xffffff, 0, 0.011, 0, 6.877, 6.877, 1, [-PI * 0.5, 0, 0], medallion(), false)
  torii(upper, 0, 0, -d * 0.437, 1.533, 0, detail)
  stair(b.at(0, 0, -d * 0.5 - 0.211))
  for (const s of [-1, 1]) {
    const x = (w * 0.5 + 0.074) * s
    for (const z of [-5.287, 0.391, 5.581]) {
      const a = b.at(x + 0.821 * s, -0.133, z, s * PI * 0.5)
      a.bar(0x77636d, 0, -2.729, 0, 5.439, 4.637, 2.011, 0, stone)
      a.bar(0xa49484, 0, -0.351, 0, 5.397, 0.278, 2.177, 0, stone)
      a.bar(0x726268, 0, -0.194, 0, 5.389, 0.107, 2.194, 0, stone)
      for (let j = -2; j <= 2; j++) {
        mossStone(
          a,
          j * 1.076,
          -0.217,
          0.129,
          1.572,
          0.736 + rng() * 0.614,
          2.013,
          rng() * 0.621,
          0xc1ac96,
          false,
        )
        if (detail) lawn(a, j * 0.98, 0.135, 0.39, 1.634, j + 22, 0xacc549)
      }
    }
    const a = b.at(x, 0, 0, s * PI * 0.5)
    rail(a, d - 0.466)
    for (const v of [-1, 1]) {
      const z = v * (d * 0.5 - 0.692)
      const l = upper.at(x + s * 0.494, 0, z)
      l.bar(0x937e76, 0, 0.021, 0, 0.937, 0.367, 0.914, 0, stone)
      l.bar(0xad998b, 0, 0.196, 0, 1.021, 0.096, 1.019, 0, stone)
      toro(l, 0, 0.281, 0, 1.074, 0.243 * s, detail)
      b.bar(wine, x - 0.153 * s, 0.011, v * 6.487, 0.157, 0.027, 1.934, 0, paint)
    }
    const u = x + 1.173 * s
    const z = -d * 0.243
    maple(upper, u, 0.082, z, 1.63 + 0.123 * s, 31 + s, detail)
    cluster(b, u - 0.089 * s, -0.176, z - 0.051, 1.036, s + 923, detail)
    for (const v of [-1, 1]) {
      const o = b.at(x + s * 0.719, 0.027, 0.342 + v * 1.808)
      o.bar(red, 0, 1.307, 0, 0.167, 2.613, 0.177, 0, paint)
      o.bar(black, 0, 2.531, 0, 0.237, 0.281, 0.244, 0, paint)
      o.bar(gold, 0, 2.396, 0, 0.253, 0.061, 0.266, 0, 'foil')
      o.put('berry', gold, 0, 2.768, 0, 0.217, 0.289, 0.218, 0, 'foil')
      lantern(o, 0, 1.757, 0.482, 0.964)
      o.bar(black, 0, 2.461, 0.244, 0.114, 0.131, 0.973, 0, paint)
      o.put('pole', gold, 0, 2.351, 0.482, 0.038, 0.184, 0.038, 0, 'foil')
    }
    for (let i = -5; i <= 5; i++) {
      const q = b.at(x - 0.286 * s, 0.009, i * 1.097, (s * PI) / 2).tilt(-PI * 0.5)
      crest(q, 0, 0, 0, 0.279)
    }
  }
}
