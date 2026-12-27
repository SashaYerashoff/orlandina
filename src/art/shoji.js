import * as T from 'three'
import { asset } from './craft.js'
import { baltic } from './baltic.js'
import { standard } from './shape.js'
import { incline, pondLevel } from '../play/contour.js'

const { PI } = Math
const black = 0x291e34,
  red = 0xc12918,
  wine = 0x781b19,
  honey = 0xd99251,
  gold = 0xf5bd4a
function paper() {
  return asset('shoji/backlight', () => {
    const m = standard(0xffffff, { roughness: 0.89, side: T.DoubleSide })
    m.onBeforeCompile = (shader) => {
      const header = 'varying vec2 shoji;varying float lamp;\n'
      shader.vertexShader =
        header +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          #include <project_vertex>
          shoji=uv;
          lamp=instanceMatrix[3].x*31.73+instanceMatrix[3].z*2.7;
       `,
        )
      shader.fragmentShader =
        header +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
             #include <color_fragment>
             vec2 p=shoji-.5;
             vec2 axis=p-vec2(.23*sin(lamp),-.09+.167*cos(lamp*3.47));
             float warmth=.413+1.314*exp(-dot(axis,axis)*4.37);
             float edge=(1.-pow(2.*abs(p.x),11.))*(1.-pow(2.*abs(p.y),8.));
             float fibre=sin(p.x*199.+p.y*6.37)*sin(p.y*306.+p.x*5.);
             float dust=fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
             float grain=.946+.035*fibre+.081*dust;
             vec3 tint=diffuseColor.rgb;
             diffuseColor.rgb*=grain*(.581+.219*edge);
          `,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `
             #include <emissivemap_fragment>
             totalEmissiveRadiance+=tint*vec3(.977,.597,.181)*warmth*grain*(.442+.412*edge);
          `,
          )
    }
    return m
  })
}

export function shoji(b, width, height, columns = 3, rows = 4, detail = true) {
  const cedar = baltic('screen')
  const n = width / columns
  b.bar(black, 0, height * 0.5, -0.076, width + 0.131, height + 0.097, 0.091)
  for (let j = 0; j < columns; j++) {
    const x = (j - (columns - 1) * 0.5) * n
    b.put('paper', j % 3 === 0 ? 0xffbc70 : 0xffcd86, x, height * 0.5, 0, n, height, 1, 0, paper(), false)
    if (detail) {
      for (const s of [-1, 1])
        b.bar(0x653323, x + (s * n) / 6, height * 0.5, 0.019, 0.027, height, 0.038, 0, cedar)
      if (n > 1.3) b.bar(0x442123, x, height * 0.5, 0.041, 0.044, height, 0.039, 0, cedar)
    }
  }
  for (let i = 0; i <= columns; i++) {
    const x = width * (i / columns - 0.5)
    b.bar(0x53242a, x, height * 0.5, 0.031, 0.087, height + 0.111, 0.083, 0, cedar)
    if (detail) {
      b.bar(gold, x, 0.036, 0.083, 0.068, 0.123, 0.028, 0, 'foil')
      b.bar(gold, x, height - 0.036, 0.083, 0.068, 0.123, 0.028, 0, 'foil')
    }
  }
  for (let i = 0; i <= rows; i++) {
    const end = i === 0 || i === rows
    b.bar(
      end ? wine : 0x583128,
      0,
      (i * height) / rows,
      0.051,
      width + 0.074,
      end ? 0.091 : 0.039,
      end ? 0.093 : 0.037,
      0,
      cedar,
    )
  }
}

export function teaHouse(b, f, detail) {
  const { w, d } = f
  const pitch = incline(f)
  const bottom = pondLevel - f.origin.y
  const floor = bottom + 0.732
  const x = w * 0.394,
    z = d * 0.387
  const depth = z * 2
  const lacquer = baltic('lacquer'),
    wood = baltic('screen')
  const stone = baltic('basalt')
  b.box(0x61556c, 0, bottom - 0.043, 0, 2 * x + 0.689, 0.898, depth + 0.647, 0.0, stone)
  b.bar(0xb08574, 0, floor - 0.341, 0, 2 * x + 0.473, 0.277, depth + 0.464, 0, stone)
  b.bar(0x782721, 0, floor - 0.14, 0, 2 * x + 0.686, 0.296, depth + 0.666, 0, wood)
  b.bar(gold, 0, floor - 0.09, 0, 2 * x + 0.717, 0.057, depth + 0.702, 0, 'foil')
  const edge = b.tilt(-Math.atan(pitch), 0, Math.hypot(1, pitch))
  edge.bar(0x902821, 0, -0.483, 0, w + 0.022, 0.393, d - 0.582, 0, lacquer)
  edge.bar(gold, 0, -0.638, 0, w + 0.037, 0.091, d - 0.569, 0, 'foil')
  edge.bar(0x3c1b2b, 0, -0.798, 0, 2 * x + 0.404, 0.311, depth + 0.518, 0, wood)
  for (const s of [-1, 1]) {
    const face = b.at(0, floor + 0.227, s * z, s === 1 ? 0 : PI)
    const topAt = (v) => -0.673 + pitch * v
    const h = topAt(s * z) - floor
    shoji(face, x * 2 - 0.073, h - 0.323, 3, 5, detail)
    face.bar(0x59242a, 0, -0.147, 0.01, x * 2, 0.312, 0.219, 0, wood)
    face.bar(0x452130, 0, h - 0.654, 0.021, x * 2, 0.174, 0.198, 0, wood)
    const panels = 3
    for (let n = 0; n < panels; n++) {
      const v = z * (((n + 0.5) * 2) / panels - 1)
      const mid = b.at(x * s, floor + 0.169, v, s * PI * 0.5)
      shoji(mid, depth / panels, topAt(v) - floor - 0.218, 2, 4, false)
      mid.bar(black, 0, -0.093, 0, depth / panels, 0.261, 0.311)
    }
    for (const dir of [-1, 1]) {
      const h = topAt(dir * z) - floor
      const frame = b.at(x * s, floor, z * dir)
      frame.put('pole', red, 0, h / 2, 0, 0.309, h + 0.193, 0.311, 0, lacquer)
      for (const v of [0.169, h - 0.167]) frame.put('pole', gold, 0, v, 0, 0.343, 0.091, 0.343, 0, 'foil')
      frame.bar(wine, 0, h - 0.106, 0, 0.531, 0.161, 0.531, 0, lacquer)
      frame.bar(wine, 0, h + 0.067, 0, 0.683, 0.197, 0.687, 0, lacquer)
    }
  }
}
