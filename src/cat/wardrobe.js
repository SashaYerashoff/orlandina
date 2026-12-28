import { faience } from './faience.js'
import { assetURL } from '../core/assets.js'
import * as T from 'three'
import { color, group, mesh, patch, standard, sweep, table, vec } from '../art/shape.js'
import { asset, Craft, TAU, turned, halo, softSpot } from '../art/craft.js'
import { makeSkinGeometry } from './skin.js'
import { helmetShape } from './head.js'

const { sin, cos, PI } = Math
const flax = 0xffd683,
  navy = 0x182444,
  ink = 0x251a36,
  cream = 0xffefca,
  cardinal = 0xbb1234,
  mint = 0x429e9c,
  ice = 0x79ddef,
  copper = 0xcd7f37
const hues = {
  sailor: [0x142752, 0xfff9e3, 0xdf1829],
  sweater: [0x03638c, 0x45c0ce, cream],
  festive: [0xb8092a, 0xe83939, 0xffe6c6],
  blanket: [0xb1123a, 0x135559, 0xe9a52d],
  towel: [0xf6d589, 0x02808b, 0xffeed9],
  cosmic: [0x14182b, 0x313d5b, 0x48d4e4],
}
const mode = { sweater: 0, festive: 1, blanket: 2, towel: 3, cosmic: 4, sailor: 5 }
let loading
export function outfitData() {
  return (loading ??= Promise.all(
    ['jersey', 'wrap'].map(async (name) => {
      const response = await fetch(assetURL('art/' + name + '.skin'))
      if (!response.ok) throw Error('Не удалось загрузить костюмы')
      const g = makeSkinGeometry(await response.arrayBuffer(), true)
      g.userData.shared = true
      return g
    }),
  ))
}

function knit(id) {
  const [main, yarn, trim] = hues[id]
  return asset('suit-' + id, () => {
    const mat = standard(0xffffff, {
      roughness: id === 'cosmic' ? 0.304 : 0.862,
      metalness: id === 'cosmic' ? 0.278 : 0,
    })
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'attribute float hem; varying vec3 vThread; varying float vBorder;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
        vThread=position;
        vBorder=hem;
        #include <project_vertex>`,
        )
      shader.fragmentShader =
        `
        varying vec3 vThread;
        varying float vBorder;
        uniform vec3 mainYarn;
        uniform vec3 patternYarn;
        uniform vec3 trimYarn;
        float column(float x,float edge){
           float w=clamp(fwidth(x)*.63,.011,.11);
           return smoothstep(edge-w,edge+w,x);
        }
        float repeatStripe(float x,float width){return 1.-column(abs(fract(x)-.5),width);}
        float flake(vec2 p){
           vec2 v=abs(p);
           v=vec2(max(v.x,v.y),min(v.x,v.y));
           float spoke=1.-column(v.y,.024);
           float twig=1.-column(abs(v.y-v.x+.187),.03);
           float diag=(1.-column(v.x-v.y,.029))*(1.-column(v.x,.216));
           return max(max(spoke,twig)*(1.-column(v.x,.286)),diag);
        }
     ` + shader.fragmentShader
      shader.uniforms.mainYarn = { value: color(main) }
      shader.uniforms.patternYarn = { value: color(yarn) }
      shader.uniforms.trimYarn = { value: color(trim) }
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        vec3 p=vThread;
        float angle=atan(p.x, p.y-1.047)/6.28318530718;
        float side=angle*5.;
        float along=(p.z+.246)*2.537;
        vec2 loop=vec2(side*16.,p.z*61.44);
        float stitch=fract(loop.x);
        float rim=vBorder;
        float light=sin(6.2831*(loop.y-.91*abs(stitch-.5)))*.091+cos(6.2831*stitch)*.086;
        float smoothWeave=1.-smoothstep(.48,1.3,length(fwidth(loop)));
        vec3 yarn=mainYarn;
        #if SUIT == 1
          float band=max(max(repeatStripe(along+.136,.024),repeatStripe(along-.136,.024)),repeatStripe(along,.051));
          float fl=flake(vec2(fract(side+.5)-.5,fract(along+.5)-.5));
          float bead=(1.-column(length(vec2(fract(side)-.5,fract(along+.5)-.5)),.057));
          yarn=mix(mainYarn,patternYarn*.831,band);
          yarn=mix(yarn,trimYarn,max(max(fl,bead),repeatStripe(along,.019))*.967);
        #elif SUIT == 0
          float h=abs(fract(along+.173)-.5);
          float chain=abs(fract(side*1.6)-.5)*.49;
          float d=abs(chain-h);
          yarn=mix(mainYarn,patternYarn,1.-column(d,.054));
          yarn=mix(yarn,trimYarn,1.-column(h+chain,.071));
          yarn=mix(yarn,trimYarn,repeatStripe(along+.638,.019));
        #elif SUIT == 2
          vec2 uv=vec2(side*1.19,p.z*4.366);
          float top=repeatStripe(uv.x,.246),cross=repeatStripe(uv.y,.204);
          yarn=mix(mainYarn,patternYarn,.511*top+.362*cross);
          yarn=mix(yarn,mainYarn*.173,top*cross);
          yarn=mix(yarn,trimYarn,max(repeatStripe(uv.x-.236,.019),repeatStripe(uv.y-.236,.014)));
          yarn=mix(yarn,trimYarn,max(repeatStripe(uv.x+.371,.014),repeatStripe(uv.y+.371,.024))*.64);
        #elif SUIT == 5
          // Breton stripes, red collar and a stitched anchor over the shoulders.
          float stripe=repeatStripe(p.z*5.96,.28);
          float seam=smoothstep(.85,.892,p.y);
          float chest=1.-smoothstep(-.769,-.747,p.z);
          float scarf=1.-column(1.026+abs(p.x)*1.082-p.y,0.);
          yarn=mix(mainYarn,patternYarn,max(mix(1.,stripe,seam),chest));
          yarn=mix(yarn,trimYarn,scarf*(1.-smoothstep(-.71,-.673,p.z)));
          if(p.y>1.17){
            vec2 patchUV=vec2(p.x*1.14,p.z+.144);
            float r=length(patchUV);
            yarn=mix(yarn,trimYarn,1.-column(r,.169));
            yarn=mix(yarn,vec3(1.,.616,.128),1.-column(abs(r-.149),.011));
            float shank=max(abs(patchUV.x)-.013,abs(patchUV.y-.013)-.088);
            float crossbar=max(abs(patchUV.x)-.074,abs(patchUV.y+.025)-.012);
            float arc=max(abs(length(patchUV-vec2(0.,-.014))-.104)-.014,.028-patchUV.y);
            float eye=abs(length(patchUV+vec2(0.,.079))-.027)-.012;
            float anchor=min(min(eye,shank),min(arc,crossbar));
            yarn=mix(yarn,patternYarn,1.-smoothstep(-.007,.007,anchor));
          }
        #elif SUIT == 3
          yarn=mix(trimYarn,mainYarn,repeatStripe(p.z*6.79,.366));
          yarn=mix(yarn,patternYarn,max(repeatStripe(p.z*2.186-.19,.077),repeatStripe(p.z*2.186-.061,.028)));
          yarn=mix(yarn,patternYarn,1.-column(abs(rim-.123),.021));
        #else
          float cell=column(abs(sin(p.z*31.416)),.61);
          yarn=mix(mainYarn,patternYarn,.326*cell+.235);
          yarn=mix(yarn,trimYarn,repeatStripe(rim*5.7-.279,.017));
        #endif
        #if SUIT == 1 || SUIT == 0
          if(p.y<.881) {
             float band=repeatStripe(p.y*8.15,.071)+repeatStripe(p.y*8.15+.18,.042);
             yarn=mix(mainYarn,trimYarn,band*.82);
          }
        #endif
        if(rim<.08){
           float cable=sin((p.x+p.z*1.18+p.y)*204.);
           float hemDetail=1.-smoothstep(.26,2.1,fwidth(cable));
           vec3 ribbing=mainYarn*(.84+.172*cable*hemDetail);
           #if SUIT == 5
             if(p.z<-.31 && p.y>1.27) ribbing=trimYarn*(.84+.172*cable*hemDetail);
             yarn=rim>.043&&rim<.059?patternYarn:ribbing;
           #else
             yarn=rim>.057&&rim<.069?trimYarn:ribbing;
           #endif
        }else yarn*=1.+light*smoothWeave;
        diffuseColor.rgb*=yarn;
     `,
      )
    }
    mat.defines = { ...mat.defines, SUIT: mode[id] }
    mat.customProgramCacheKey = () => 'fabric-' + id
    return mat
  })
}

function beanie(parent) {
  const root = group(parent, 0, 0.261, 0.008)
  const b = new Craft(root)
  const shell = asset('pompom-hat', () =>
    turned(
      [
        [0.201, 0.017],
        [0.23, 0],
        [0.263, 0.059],
        [0.249, 0.14],
        [0.216, 0.196],
        [0.193, 0.269],
        [0.142, 0.347],
        [0.086, 0.377],
        [0.012, 0.393],
      ],
      34,
    ),
  )
  b.put(shell, cardinal, 0, 0, 0, 1.07, 1, 1.201, 0, 'velvet')
  b.put('hoop', 0xaf1832, 0, 0.069, 0, 0.611, 0.706, 1.338, [PI / 2, 0, 0], 'velvet')
  for (let j = 0; j < 39; j++) {
    const a = (TAU * j) / 39
    b.put(
      'berry',
      j % 3 === 0 ? 0xcf2e3d : 0xd92532,
      0.289 * sin(a),
      0.068,
      0.339 * cos(a),
      0.033,
      0.092,
      0.032,
      [0, a, 0.063],
      'velvet',
    )
  }
  for (const v of [0.167, 0.246]) {
    const s = v < 0.2 ? 0.534 : 0.45
    b.put('ring', cream, 0, v, 0, s, s + 0.081, 0.418, [PI / 2, 0, 0], 'velvet')
  }
  for (let j = 0; j < 15; j++) {
    const a = (j * TAU) / 15
    b.put('berry', cream, 0.231 * sin(a), 0.204, 0.262 * cos(a), 0.048, 0.042, 0.05, 0, 'velvet')
  }
  b.bake()
  const pom = new Craft(root, 0, 0.388, 0)
  pom.ball(cream, 0, 0.032, 0, 0.207, 0.196, 0.183, 0, 'velvet')
  for (let i = 0; i < 38; i++) {
    const a = i * 2.399,
      h = (i * 2) / 38 - 1,
      r = Math.sqrt(1 - h * h)
    pom.put(
      'berry',
      i % 3 === 0 ? 0xeed8bb : cream,
      0.079 * r * sin(a),
      0.039 + 0.081 * h,
      0.077 * r * cos(a),
      0.059,
      0.063,
      0.071,
      0,
      'velvet',
    )
  }
  pom.bake()
  root.rotation.set(-0.043, 0, 0.131)
  return {
    root,
    pose(t, moving, air) {
      pom.node.rotation.z = 0.51 * sin(t * 7.297) * (0.112 + 0.792 * moving + 0.441 * air)
      root.rotation.z = 0.131 + 0.063 * moving * sin(t * 8)
    },
  }
}

function bucketHat(parent) {
  const root = group(parent, 0.019, 0.287, 0.012)
  root.rotation.set(0.02, -0.158, 0.046)
  const b = new Craft(root)
  const cap = asset('summer-crown', () =>
    turned(
      [
        [0.238, 0],
        [0.263, 0.033],
        [0.242, 0.108],
        [0.207, 0.194],
        [0.182, 0.229],
        [0.148, 0.237],
        [0.072, 0.226],
        [0.001, 0.212],
      ],
      34,
    ),
  )
  const brim = asset('summer-brim', () =>
    patch(
      59,
      7,
      (u, v) => {
        const a = u * TAU
        // Narrow the sides at the ear openings so the mobile pinnae remain free.
        const r = 0.243 + v * (0.154 - 0.1 * Math.abs(sin(a)) ** 4)
        return [
          sin(a) * r,
          -0.017 * v + 0.037 * sin(3 * a + 0.76) * v ** 2 + 0.053 * Math.cos(a * 2) * v ** 2 + 0.028,
          cos(a) * r * 1.081,
        ]
      },
      false,
      true,
    ),
  )
  const woven = asset('wheat-fabric', () => standard(0xffda83, { side: T.DoubleSide, roughness: 0.863 }))
  b.put(brim, 0xffffff, 0, 0, 0, 1.08, 1, 1.108, 0, woven)
  b.put(cap, flax, 0, 0, 0, 1.116, 1, 1.21, 0, 'velvet')
  b.put('hoop', mint, 0, 0.079, 0, 0.589, 0.663, 0.766, [PI / 2, 0, 0], 'velvet')
  b.put('ring', cream, 0, 0.119, 0, 0.556, 0.612, 0.314, [PI / 2, 0, 0])
  for (let i = 0; i < 7; i++) {
    const a = (TAU * i) / 7
    b.ball(
      cream,
      0.126 + 0.041 * sin(a),
      0.096 + 0.039 * cos(a),
      -0.303,
      0.031,
      0.061,
      0.041,
      [0, -0.343, -a],
      'velvet',
    )
  }
  b.ball(0xeb7321, 0.127, 0.096, -0.322, 0.052, 0.054, 0.047)
  b.bake()
  return { root }
}
function sailorCap(parent) {
  const root = group(parent, 0.019, 0.287, -0.026)
  root.rotation.set(-0.088, -0.079, -0.131)
  const b = new Craft(root)
  const crown = asset('sailor-crown', () =>
    turned(
      [
        [0.179, 0.042],
        [0.243, 0.046],
        [0.282, 0.097],
        [0.306, 0.143],
        [0.317, 0.183],
        [0.311, 0.205],
        [0.286, 0.223],
        [0.151, 0.247],
        [0.002, 0.252],
      ],
      36,
    ),
  )
  b.put(crown, 0xfffcf1, 0, 0, 0, 0.933, 1, 1.121, 0, 'velvet')
  b.put('coin', navy, 0, 0.046, 0, 0.497, 0.104, 0.579, 0, 'velvet')
  b.ball(0x10224b, 0, 0.012, -0.203, 0.538, 0.065, 0.431, [0.123, 0, 0], 'glaze')
  b.put('ring', flax, 0, 0.072, 0, 0.533, 0.623, 0.323, [PI / 2, 0, 0], 'foil')
  b.put('ring', cardinal, 0, 0.098, 0, 0.541, 0.648, 0.311, [PI / 2, 0, 0], 'velvet')
  const badge = b.at(0, 0.122, -0.327).tilt(-0.394)
  badge.put('coin', flax, 0, 0, 0, 0.159, 0.023, 0.159, [PI / 2, 0, 0], 'foil')
  badge.put('coin', navy, 0, 0, -0.013, 0.129, 0.027, 0.129, [PI / 2, 0, 0])
  badge.box(flax, 0, 0, -0.034, 0.015, 0.087, 0.015)
  badge.box(flax, 0, 0.011, -0.034, 0.066, 0.012, 0.015)
  for (const s of [-1, 1]) {
    badge.post(flax, [0, -0.039, -0.034], [s * 0.039, -0.016, -0.034], 0.013)
    b.ball(flax, s * 0.209, 0.053, -0.173, 0.042, 0.042, 0.049, 0, 'foil')
  }
  b.ball(navy, 0, 0.254, 0, 0.082, 0.038, 0.082)
  b.bake()
  return { root }
}

function captain(parent) {
  const root = group(parent)
  const b = new Craft(root)
  const shapes = helmetShape()
  const shell = asset('captain-dome', () => shapes.shell)
  const outer = asset('captain-enamel', () =>
    standard(0x15213c, { side: T.DoubleSide, roughness: 0.201, metalness: 0.412 }),
  )
  b.put(shell, 0xffffff, 0, 0, 0, 1, 1, 1, 0, outer)
  for (const s of [-1, 1]) {
    b.put('coin', ink, 0.382 * s, 0.018, 0.02, 0.262, 0.113, 0.269, [0, 0, PI / 2], 'bronze')
    b.put('coin', copper, 0.441 * s, 0.021, 0.022, 0.211, 0.026, 0.213, [0, 0, PI / 2], 'foil')
    b.put('coin', navy, 0.463 * s, 0.021, 0.021, 0.177, 0.042, 0.177, [0, 0, PI / 2])
    b.put('berry', ice, 0.492 * s, 0.026, 0.021, 0.024, 0.041, 0.129, 0, 'text')
  }
  b.put(
    asset('helm-ridge', () => shapes.ridge),
    ice,
    0,
    0,
    0,
    1,
    1,
    1,
    0,
    'text',
  )
  b.put(
    asset('helm-lining', () => shapes.rim),
    copper,
    0,
    0,
    0,
    1,
    1,
    1,
    0,
    'foil',
  )
  b.bake()
  return { root }
}
function mantle(cat) {
  const root = group(cat.root)
  const cape = patch(
    24,
    36,
    (u, v) => [u, 0, v, Math.abs(u - 0.5) > 0.432 || v > 0.93 ? color(0xcf8d42) : color(0x293364)],
    true,
  )
  const cloth = mesh(
    root,
    cape,
    standard(0xffffff, { vertexColors: true, roughness: 0.49, side: T.DoubleSide }),
  )
  cloth.frustumCulled = false
  const origin = vec(),
    tip = vec()
  const rot = new T.Quaternion()
  return {
    root,
    pose(t, moving, air) {
      const p = cape.attributes.position
      for (let i = 0; i < p.count; i++) {
        const w = (i % 25) / 12 - 1,
          v = Math.floor(i / 25) / 36
        const wind = 0.143 * moving + 0.234 * air
        const reach = 0.991 + 0.237 * w * w
        const z = -0.487 + v * reach
        const [a, b] = z < cat.lumbar.bindPoint.z ? [cat.rib, cat.lumbar] : [cat.lumbar, cat.hips]
        const k = T.MathUtils.clamp((z - a.bindPoint.z) / (b.bindPoint.z - a.bindPoint.z), 0, 1)
        origin.copy(a.center).lerp(b.center, k)
        rot.copy(a.frame).slerp(b.frame, k)
        const lift = v * v * wind * (1 + sin(t * 12 - v * 3.1 + w * 1.91))
        const pleats = 0.022 * cos(w * 15.7079) * (0.182 + 0.82 * v)
        const y = 0.386 - 0.466 * w * w + pleats + lift + 0.044 * Math.abs(w) * wind
        const width = 0.381 + 0.086 * v + 0.067 * wind
        const x = width * sin(1.335 * w) + 0.029 * v * v * sin(t * 6.6 - 2 * v)
        const frameZ = T.MathUtils.lerp(a.bindPoint.z, b.bindPoint.z, k)
        tip
          .set(x, y, z - frameZ)
          .applyQuaternion(rot)
          .add(origin)
        p.setXYZ(i, tip.x, tip.y, tip.z)
      }
      p.needsUpdate = true
      cape.computeVertexNormals()
    },
  }
}

export class Wardrobe {
  constructor(cat, fabrics) {
    this.cat = cat
    this.fabrics = fabrics
    this.owned = new Map()
    this.id = ''
    this.live = []
  }
  make(id) {
    const cat = this.cat
    const set = []
    if (id === 'sun') set.push(...faience(cat))
    if (id === 'hat') set.push(beanie(cat.head))
    if (id === 'sailor') set.push(sailorCap(cat.head))
    if (id === 'panama') set.push(bucketHat(cat.head))
    if (hues[id]) {
      const full = id === 'blanket' || id === 'towel'
      const root = new T.SkinnedMesh(this.fabrics[full ? 1 : 0], knit(id))
      root.bind(cat.skeleton, cat.skin.bindMatrix)
      root.frustumCulled = false
      root.castShadow = root.receiveShadow = true
      cat.root.add(root)
      set.push({ root })
    }
    if (id === 'cosmic') set.push(captain(cat.head), mantle(cat))
    return set
  }
  wear(id) {
    if (id === this.id) return
    for (const piece of this.live) piece.root.visible = false
    this.id = id || ''
    if (!this.owned.has(this.id)) this.owned.set(this.id, this.make(this.id))
    this.live = this.owned.get(this.id)
    for (const piece of this.live) {
      piece.root.visible = true
      piece.root.traverse((n) => {
        if (n.isGroup) n.renderOrder = this.cat.root.renderOrder
      })
    }
  }
  pose(t, moving, air) {
    for (const g of this.live) g.pose?.(t, moving, air)
  }
}

function miniature(parent, id) {
  if (id === 'hat' || id === 'panama') {
    const node = group(parent, 0, -0.483, 0)
    node.scale.setScalar(1.412)
    return (id === 'hat' ? beanie : bucketHat)(node)
  }
  if (id === 'cosmic') {
    const node = group(parent)
    node.rotation.y = PI
    node.scale.setScalar(0.977)
    return captain(node)
  }
  const [base, yarn, trim] = hues[id]
  const b = new Craft(parent)
  const button = 0xf7b964
  if (id === 'blanket' || id === 'towel') {
    b.box(base, 0, 0, 0, 0.701, 0.676, 0.326, 0, 'velvet', 'cushion')
    for (let i = 0; i < 5; i++) {
      b.bar(i % 2 ? trim : yarn, 0, (i - 2) * 0.116, 0.164, 0.616, 0.059, 0.013, 0, 'velvet')
      if (id === 'blanket') b.bar(yarn, (i - 2) * 0.124, 0, 0.172, 0.037, 0.657, 0.024, 0, 'velvet')
    }
    for (let i = 0; i < 10; i++)
      b.put('pole', trim, (i - 4.5) * 0.064, -0.351, 0.079, 0.031, 0.173, 0.032, 0, 'velvet')
  } else {
    const body = asset('preview-knits', () =>
      turned(
        [
          [0, -0.351],
          [0.269, -0.352],
          [0.26, -0.161],
          [0.231, -0.028],
          [0.314, 0.173],
          [0.251, 0.239],
          [0.165, 0.291],
          [0.146, 0.372],
          [0.001, 0.371],
        ],
        17,
      ),
    )
    b.put(body, base, 0, -0.053, 0, 1, 1, 0.536, 0, 'velvet')
    b.put('pole', trim, 0, 0.291, 0, 0.324, 0.078, 0.199, 0, 'velvet')
    for (const s of [-1, 1]) {
      b.put('pole', base, s * 0.305, -0.041, 0, 0.187, 0.494, 0.179, [0, 0, s * 0.457], 'velvet')
      b.put('pole', trim, s * 0.417, -0.222, 0, 0.192, 0.086, 0.181, [0, 0, s * 0.469], 'velvet')
    }
    b.put('coin', yarn, 0, -0.208, 0, 0.556, 0.083, 0.301, 0, 'velvet')
    b.put('coin', trim, 0, -0.292, 0, 0.561, 0.053, 0.31, 0, 'velvet')
    for (let j = 0; j < 4; j++) b.bar(trim, 0, 0.024, 0.159, 0.039, 0.334, 0.036, [0, 0, (PI * j) / 4])
  }
  const hook = asset('hook', () =>
    sweep(
      [
        [0, 0.263, 0],
        [0, 0.381, 0],
        [0.073, 0.468, 0],
        [0.013, 0.544, 0],
        [-0.079, 0.508, 0],
      ],
      0.023,
      11,
      7,
    ),
  )
  b.put(hook, button, 0, 0.011, 0, 1, 1, 1, 0, 'foil')
  return { root: b.bake() }
}
export function displayOutfit(node, m) {
  const d = group(node)
  const object = miniature(d, m.name)
  const light = halo(d, 0, 0.037, 0, 0xffcf56, 1.571, 0.69)
  softSpot(node, 1.61, 1.598, 0, 0.067, 0, 0.534)
  const base = new Craft(node)
  base.put('coin', 0xa51c38, 0, 0.051, 0, 0.931, 0.103, 0.929, 0, 'velvet')
  base.put('ring', 0xfebb43, 0, 0.094, 0, 0.934, 0.934, 0.657, [PI * 0.5, 0, 0], 'foil')
  base.bake()
  return (t) => {
    d.position.y = 0.912 + 0.107 * sin(t * 3.822)
    d.rotation.set(0.064, 0.528 * sin(t * 2.661), 0.06 * cos(t * 3.241))
    light.material.opacity = 0.363 + 0.141 * sin(t * 3.212)
    object.pose?.(t, 0.27, 0)
  }
}
