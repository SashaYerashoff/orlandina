import { asset, TAU, turned } from './craft.js'
import { sculpture } from './sculpture.js'
import { cupCut, vaseCut } from '../play/china.js'
import { mesh, standard, sweep } from './shape.js'

const { PI, sin, cos } = Math
// The same section is used for contact, fracture and the glaze.
function porcelain(cup) {
  return asset('blue and white ' + cup, () => {
    const m = standard(0xfff6df, { roughness: 0.245 })
    m.onBeforeCompile = (shader) => {
      shader.uniforms.kind = { value: cup ? 1 : 0 }
      shader.vertexShader =
        'varying vec3 pot;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n pot=position;')
      shader.fragmentShader =
        'varying vec3 pot;uniform float kind;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
             #include <color_fragment>
             float y=pot.y;
             float mid=mix(.177,.159,kind);
             float a=atan(pot.x,pot.z);
             float b=a*5.0;
             vec2 xy=vec2(fract(.5+b/6.283185)-.5,(y-mid)*3.856);
             float k=atan(xy.y,xy.x);
             float petals=1.-smoothstep(.19,.215,length(xy)-.092*cos(6.*k));
             float inner=1.-smoothstep(.112,.13,length(xy)-.032*cos(6.*k));
             float rim=mix(.468,.294,kind);
             float band=mix(.295,.256,kind);
             float edge=abs(y-band);
             float leaf=1.-smoothstep(.064,.101,length(vec2(abs(xy.x)-.411,xy.y+.207*sin(b*2.))));
             float blue=max(leaf,petals*(1.-inner));
             blue=max(blue,1.-smoothstep(.008,.012,edge));
             blue=max(blue,1.-smoothstep(.001,.003,abs(edge-.018)));
             blue=max(blue,1.-smoothstep(.006,.01,abs(y-.057)));
             blue=max(blue,(1.-kind)*(1.-smoothstep(.008,.011,abs(y-.389-.018*cos(b*3.)))));
             float gold=max(smoothstep(rim-.017,rim-.014,y),1.-smoothstep(.05,.074,length(xy)));
             gold=max(gold,1.-smoothstep(.008,.011,abs(y-.018)));
             diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.068,.289)+.019*cos(b*2.7),blue);
             diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.53,.074),gold);
          `,
        )
    }
    m.customProgramCacheKey = () => 'painted china'
    return m
  })
}
export function cupAndTea(parent, kind) {
  const cup = kind === 'cup'
  const profile = cup ? cupCut : vaseCut
  const vessel = mesh(
    parent,
    asset('turned china ' + cup, () => turned(profile, 58)),
    porcelain(cup),
  )
  if (!cup) return vessel
  const ear = sweep(
    [
      [0, 0.263, 0.194],
      [0, 0.282, 0.294],
      [0, 0.25, 0.338],
      [0, 0.158, 0.347],
      [0, 0.066, 0.274],
      [0, 0.078, 0.175],
    ],
    0.023,
    36,
    12,
  )
  mesh(vessel, ear, standard(0xffecdf, { roughness: 0.243 }))
  const deco = sweep(
    [
      [0.023, 0.273, 0.207],
      [0.021, 0.285, 0.294],
      [0.022, 0.24, 0.341],
      [0.022, 0.146, 0.342],
      [0.02, 0.067, 0.265],
      [0.021, 0.077, 0.183],
    ],
    0.0048,
    32,
  )
  mesh(vessel, deco, standard(0xe29523, { metalness: 0.63, roughness: 0.396 }))
  return vessel
}

export function cargoModel(kind, tint) {
  return asset('under glass ' + kind + '/' + tint, () => {
    const d = sculpture()
    if (kind === 'pot') {
      d.line(
        [
          [0, -0.392, 0],
          [0, -0.198, 0],
          [0, 0.171, 0],
          [0, 0.229, 0],
        ],
        (t) => 0.011 + 0.006 * sin(PI * t * 0.967),
        0x6a2a12,
        11,
        11,
      )
      d.line(
        [
          [0, 0.185, 0],
          [0, 0.226, 0],
          [0, 0.272, 0],
        ],
        (t) => 0.019 + 0.013 * t,
        0xecc389,
        7,
        10,
      )
      for (let j = 0; j < 3; j++)
        d.line(
          [
            [0, 0.197 + j * 0.022, 0],
            [0, 0.202 + j * 0.022, 0],
          ],
          0.023 + j * 0.004,
          0x96401d,
          4,
        )
      d.line(
        [
          [0, 0.255, 0],
          [0, 0.311, 0],
          [0, 0.373, 0],
          [0, 0.438, 0],
        ],
        (t) => 0.036 * (1 - t ** 1.621) + 0.0001,
        tint,
        16,
        12,
      )
    } else {
      d.line(
        [
          [0, -0.272, 0],
          [0, -0.116, 0],
          [0, 0.256, 0],
        ],
        0.009,
        0x658130,
        12,
      )
      for (const s of [-1, 1]) {
        d.ball([s * 0.047, 0.083 + 0.07 * s, 0], [0.052, 0.137, 0.018], s === 1 ? 0x4c7724 : 0x719f33)
        // Leaves grow up the stalk to meet the corolla.
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU
        const x = 0.061 * cos(a),
          z = 0.061 * sin(a)
        d.ball([x, 0.239 + 0.011 * cos(5 * a), z], [0.05, 0.076, 0.05], tint, 10, 7)
        d.ball([x * 0.49, 0.303 + 0.016 * sin(3 * a), z * 0.49], [0.039, 0.061, 0.041], tint, 9, 7)
        d.ball([x * 0.56, 0.173, z * 0.56], [0.021, 0.029, 0.018], 0x769743, 8, 5)
      }
      d.ball([0, 0.333, 0], [0.051, 0.045, 0.051], 0xffc235, 12, 8)
    }
    return d.combine()
  })
}
