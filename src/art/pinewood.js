import * as T from 'three'
import { asset, TAU, tex } from './craft.js'
import { patch, color } from './shape.js'
import { baltic } from './baltic.js'
import { distant } from './detail.js'
import { sprig } from './taiga.js'
import { powder } from './frost.js'

const { sin, cos, abs, PI } = Math

function debarked(tier = 0) {
  return asset('Finnish log ' + tier, () => {
    const shape = tier
      ? [
          [0, 0],
          [0, 0.44],
          [0.009, 0.5],
          [0.991, 0.5],
          [1, 0.44],
          [1, 0],
        ]
      : [
          [0, 0],
          [0, 0.367],
          [0.0005, 0.441],
          [0.004, 0.482],
          [0.009, 0.495],
          [0.33, 0.499],
          [0.72, 0.501],
          [0.99, 0.498],
          [0.996, 0.478],
          [0.9995, 0.438],
          [1, 0.367],
          [1, 0],
        ]
    const g = patch(
      [16, 10, 7][tier],
      shape.length - 1,
      (u, v) => {
        const a = TAU * u
        const [p, radius] = shape[Math.round(v * (shape.length - 1))]
        const r = radius * (1 + 0.013 * cos(a * 5 + 5 * v) + 0.011 * sin(8 * a + v * 1.778))
        const light = radius < 0.446 ? 1 : 0.99 - 0.681 * abs(cos(a)) ** 4
        return [p - 0.5, r * cos(a), r * sin(a), color(0xffffff).multiplyScalar(light)]
      },
      false,
      true,
    )
    return tier ? g : distant(g, debarked(1), debarked(2))
  })
}
function sapwood() {
  return asset('annual rings', () => {
    const base = baltic('pine'),
      m = base.clone()
    m.vertexColors = true
    m.customProgramCacheKey = () => 'winter pines'
    m.onBeforeCompile = (shader) => {
      base.onBeforeCompile(shader)
      const v = 'varying vec3 rest;\n'
      shader.vertexShader =
        v +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          rest=position;`,
        )
      shader.fragmentShader =
        v +
        shader.fragmentShader.replace(
          '#include <normal_fragment_begin>',
          `
          float end=smoothstep(.494,.5,abs(rest.x))*smoothstep(.331,.827,surfaceAxis.x);
          vec2 crossSection=rest.yz-vec2(.014,.047);
          float angle=atan(crossSection.y,crossSection.x);
          float radius=length(crossSection)+.019*sin(2.*angle)+.008*sin(6.*angle);
          float fine=1.-smoothstep(.014,.063,fwidth(radius));
          float grain=.14*sin(82.*radius)+.13*sin(131.*radius+.043*angle);
          float stem=mix(1.,.51,smoothstep(.37,.45,length(rest.yz)));
          float check=1.-smoothstep(.0,.049,min(abs(angle+.578),abs(angle-2.19+.129*radius)));
          diffuseColor.rgb*=mix(vec3(1.),vec3(2.054,2.13,2.459)*stem*(1.+fine*grain-.587*check*smoothstep(.144,.26,radius)),end);
          #include <normal_fragment_begin>`,
        )
    }
    return m
  })
}

export function beam(b, x, y, z, length, width, tint = 0xb15b35, r = 0, h = 1) {
  b.put(debarked(), tint, x, y, z, length, width * h, width, r, sapwood())
}

export function planks(b, f) {
  const n = Math.ceil(f.w / 0.514),
    w = f.w / n
  const tint = [0xa0572f, 0x9c4a24, 0xbe6939, 0xc37845, 0xa4562d]
  const pine = baltic('pine')
  b.bar(0x532334, 0, -0.214, 0, f.w - 0.026, 0.188, f.d - 0.066)
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5 - n / 2) * w
    b.bar(tint[(i * 13 + f.index * 7) % 5], x, -0.087, 0, f.d, 0.174, w - 0.009, PI / 2, pine)
    if (i > n - 3 || i < 2) continue
    for (const dir of [-1, 1])
      for (const v of [-1, 1]) {
        b.put(
          'pole',
          0x401e20,
          x + w * v * 0.291,
          0.0017,
          (f.d / 2 - 0.224) * dir,
          0.031,
          0.003,
          0.031,
          0,
          'bronze',
          false,
        )
      }
  }
}

function windowMaterial() {
  return asset('candles behind hoarfrost', () => {
    const m = new T.MeshBasicMaterial({ map: tex('kuura'), toneMapped: false })
    m.customProgramCacheKey = () => 'golden window'
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
          vec2 p=vMapUv;
          vec2 grain=texture2D(map,vec2(.013,.512)+.477*p).rg;
          vec2 q=abs(p-.5)*2.;
          vec2 edge=min(p,1.-p);
          float y=p.y+.17*grain.r;
          float bevel=smoothstep(.012,.036,min(edge.x,edge.y));
          float frost=.648*smoothstep(.663,1.013,max(q.x,q.y)+.78*(grain.r-.56));
          float rim=1.-smoothstep(.0,.149+grain.r*.29,min(edge.x,edge.y));
          vec3 warm=mix(vec3(2.067,1.236,.357),vec3(1.045,.256,.041),y*.826+.228*length(q));
          vec3 ice=vec3(.973,1.176,1.758);
          vec3 glass=mix(warm*vec3(1.198,.946,.844),ice,frost);
          diffuseColor.rgb*=(.73+.44*grain.r)*glass*(1.-rim*.179)*(.382+.618*bevel);
       `,
      )
    }
    return m
  })
}
export function crystalWindow(b, x, y, z, size = 1, angle = 0, outside = false) {
  const a = b.at(x, y, z, angle, size)
  const edge = baltic('pine'),
    dark = 0x5e2a1c,
    tint = 0xc7713d
  a.bar(dark, 0, 0, 0, 1.526, 1.747, 0.183, 0, edge)
  const pane = windowMaterial()
  for (const s of [-1, 1]) {
    for (const t of [-1, 1])
      a.put('paper', t < 0 ? 0xffebce : 0xffccd9, s * 0.319, t * 0.36, 0.116, 0.677, 0.732, 1, 0, pane, false)
    a.bar(tint, s * 0.703, 0, 0.147, 1.726, 0.152, 0.203, [0, 0, PI / 2], edge)
    a.bar(dark, s * 0.637, 0, 0.161, 1.526, 0.049, 0.156, [0, 0, PI / 2], edge)
    a.bar(tint, 0, s * 0.789, 0.143, 1.644, 0.159, 0.219, 0, edge)
    a.bar(dark, 0, s * 0.703, 0.141, 1.312, 0.051, 0.157, 0, edge)
    a.bar(0xe89544, s * 0.692, 0, 0.248, 1.496, 0.019, 0.016, [0, 0, PI / 2], edge)
  }
  a.bar(0x933f21, 0, 0, 0.151, 1.447, 0.066, 0.094, [0, 0, PI / 2], edge)
  a.bar(0xa34b2c, 0, 0, 0.161, 1.319, 0.072, 0.089, 0, edge)
  a.bar(dark, 0, 0.897, 0.155, 1.779, 0.082, 0.281, 0, edge)
  a.bar(0xb3622f, 0, -0.853, 0.263, 1.804, 0.133, 0.601, 0, edge)
  if (outside) {
    a.box(0xebf3ff, 0, -0.761, 0.386, 1.79, 0.141, 0.472, 0, powder(), 'cushion')
    a.box(0xfafcff, 0, 0.978, 0.147, 1.784, 0.147, 0.289, 0, powder(), 'cushion')
  } else {
    for (const dir of [-1, 1]) {
      const u = dir * 0.48
      a.put('pot', 0xd6ac49, u, -0.724, 0.316, 0.231, 0.124, 0.229, 0, 'foil')
      a.put('pole', 0xffe6bc, u, -0.587, 0.316, 0.159, 0.234, 0.157)
      a.put('berry', 0xffca4e, u, -0.411, 0.316, 0.072, 0.144, 0.078, [0, 0, -0.167 * dir], 'text', false)
    }
  }
}

export function foliage(a, x, y, z, s = 1, yaw = 0) {
  const b = a.at(x, y, z, yaw, s)
  b.put('hoop', 0x0d402b, 0, 0, 0, 0.882, 0.872, 0.884, 0, 'velvet')
  for (let j = 0; j < 21; j++) {
    const angle = (j * TAU) / 21
    const leaf = b.tilt(0, angle).at(0.391, 0, 0.064)
    sprig(leaf, j % 3 ? 0 : 3, 0, -0.158, 0.02, 0.437, 0.258, 0.472, [-1.42, 0, -0.299, 'ZXY'])
    if (j % 2 === 0) {
      leaf.put('berry', j % 4 ? 0xdc1726 : 0xfbb342, 0.054, 0.013, 0.081, 0.099, 0.098, 0.101, 0, 'foil')
      leaf.put('berry', 0x9b131f, 0.003, 0.059, 0.096, 0.071, 0.071, 0.081, 0, 'glaze')
    }
  }
  for (const s of [-1, 1]) {
    b.put('pot', 0xa70d2c, s * 0.136, -0.374, 0.153, 0.21, 0.23, 0.207, [0, 0, -s * 1.327], 'velvet')
    b.bar(0xc50f21, s * 0.111, -0.518, 0.109, 0.126, 0.369, 0.05, [0, 0, s * 0.532], 'velvet')
  }
  b.put('berry', 0xe32029, 0, -0.374, 0.193, 0.165, 0.122, 0.127, 0, 'glaze')
}
