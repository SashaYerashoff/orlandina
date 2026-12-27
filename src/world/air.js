import { winterWind } from '../art/taiga.js'
import { mapleLeaf } from '../art/momiji.js'
import * as T from 'three'
import { color, group, mesh, vec, smooth, lerp } from '../art/shape.js'
import { asset, TAU, tex } from '../art/craft.js'
import { sun } from '../art/light.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, PI } = Math
function horizon(scene, site) {
  const map = tex(site.key)
  const g = new T.PlaneGeometry(2, 2)
  const mat = new T.ShaderMaterial({
    defines: site.id === 0 ? { RIGA: 1 } : site.id === 1 ? { SUMMER: 1 } : site.id === 2 ? { AUTUMN: 1 } : {},
    depthWrite: false,
    depthTest: false,
    uniforms: {
      cavern: { value: 0 },
      picture: { value: map },
      haze: { value: color(site.haze) },
      sky: { value: color(site.sky) },
      shift: { value: 0 },
      night: { value: site.id === 3 ? 1 : 0 },
      elapsed: { value: 0 },
    },
    vertexShader: `
    varying vec3 ray;
    void main(){
       vec3 view=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
       ray=vec3(dot(viewMatrix[0].xyz,view),dot(viewMatrix[1].xyz,view),dot(viewMatrix[2].xyz,view));
       gl_Position=vec4(position.xy,.991,1.);
    }`,
    fragmentShader: `
     varying vec3 ray;
     uniform float cavern;
     uniform sampler2D picture;uniform float shift;uniform float night;uniform float elapsed;uniform vec3 haze;uniform vec3 sky;
     void main(){
        vec3 n=normalize(ray);
        float y=asin(n.y);
        float x=atan(n.x,-n.z);
        vec2 uv=vec2(.5+shift+x*.434,.561+y*.595);
        if(night>.5)uv=vec2(.5+shift+x*.538,.352+y*.943);
        if(night>.5){
           float band=smoothstep(.355,.615,uv.y);
           uv.x+=.018*band*sin(uv.y*8.94+elapsed*.352);
           uv.y+=.012*band*sin(uv.x*33.+elapsed*.59);
        }
        #ifdef RIGA
           uv.y-=.039;
        #endif
        uv.x=1.-abs(mod(uv.x,2.)-1.);
        vec3 horizon=texture2D(picture,clamp(uv,vec2(.003),vec2(.997))).rgb;
        horizon=mix(horizon,haze*.68,1.-smoothstep(-.05,.076,uv.y));
        horizon=mix(horizon,sky,smoothstep(.86,1.08,uv.y));
        #ifdef RIGA
           horizon=mix(horizon,pow(horizon,vec3(1.47,1.21,.813))*vec3(.963,1.08,1.46),smoothstep(.42,.674,uv.y));
           horizon=mix(horizon,haze,.657*(1.-smoothstep(.374,.748,uv.y)));
        #endif
        #ifdef AUTUMN
           horizon=mix(horizon,vec3(.596,.688,.777),.64*(1.-smoothstep(-.05,.247,n.y)));
        #endif
        #ifdef SUMMER
           horizon=mix(horizon,vec3(.043,.014,.032),cavern);
        #endif
        if(night>.5)horizon=mix(horizon,vec3(.039,.012,.021)*(.741+max(0.,n.y)),cavern);
        gl_FragColor=vec4(horizon,1.);
        #include <colorspace_fragment>
     }`,
  })
  const o = mesh(scene, g, mat)
  o.layers.enable(1)
  o.frustumCulled = false
  o.renderOrder = -1111
  o.castShadow = o.receiveShadow = false
  return mat.uniforms
}
export function outdoors(scene, site, quality, yard) {
  const id = site.id
  scene.background = color(site.sky)
  const sky = horizon(scene, site)
  const night = id === 3
  const far = quality === 'low' ? 46 : 65
  scene.fog = new T.Fog(
    id === 2 ? 0xc0cddb : site.haze,
    id === 2 ? 13.41 : 16.87,
    far * (id === 2 ? 1.032 : 1),
  )
  const ambient = new T.HemisphereLight(
    [0xd3edff, 0xfffcf8, 0xfff0e2, 0xadc2ff][id],
    [0xffcebd, 0xffcf96, 0xdb9181, 0x8e78dc][id],
    night ? 1.496 : id === 0 ? 1.273 : id === 2 ? 1.494 : 1.036,
  )
  scene.add(ambient)
  const lights = [
    [11.472, 12.611, -8.742],
    [-11.481, 14.4, -8.311],
    [-13.43, 12.631, -8.472],
    [9.2, 15.4, -12],
  ]
  const dir = vec(...lights[id])
  const key = sun(
    scene,
    site.sun,
    night ? 2.329 : id === 1 ? 4.304 : id === 0 ? 4.65 : 4.381,
    ...lights[id],
    15.7,
    quality === 'high' ? 2048 : 1280,
  )
  key.shadow.radius = 3.276
  key.layers.enable(1)
  ambient.layers.enable(1)
  const rim = sun(
    scene,
    night ? 0x70ffea : id === 0 ? 0xc2e0ff : id === 1 ? 0xffdda2 : 0xffe6bb,
    night ? 0.784 : id === 0 ? 1.645 : id === 1 ? 2.042 : 2.387,
    id === 0 ? -8.967 : 3.8,
    5.5,
    id === 0 ? 1.926 : -11,
  )
  const other = sun(scene, night ? 0xffaf7b : 0xafceff, night ? 0.867 : id === 0 ? 0.572 : 0.873, 8, 2, 3)
  rim.layers.enable(1)
  other.layers.enable(1)
  const hazeSky = color(id === 1 ? 0xffce97 : site.haze)
  const hazeRoom = color(0x3e223b),
    deep = color(0x5e72c4),
    ceil = color(0xb4dcff)
  const shadows = color(0x703854),
    outside = color(0xffcc98)
  const moon = color(0x9fc3ff),
    sunlight = color(site.sun)
  const pearl = color(0xadc2ff),
    polar = color(0x8e78dc)
  const cobalt = color(0x70ffea),
    wintry = color(0xffaf7b)
  const silk = color(0xffe6c6),
    house = color(0xc87861),
    oven = color(0xffc580),
    edge = color(0x96aaff)
  function follow(p) {
    // Move at texel-sized increments to stabilise shadow edges in motion.
    const snap = (n) => Math.round(n * 32) / 32
    key.target.position.set(snap(p.x * 0.644), snap(p.lastGround.y * 0.25), snap(p.z - 5.7))
    key.position.copy(key.target.position).add(dir)
    sky.elapsed.value = p.t
    sky.shift.value = (id === 0 ? -0.086 : 0.014) + p.x * 0.0062 + p.z * 0.00041
    if (id === 3) {
      winterWind(p.t)
      const courtyard = smooth((yard.near - p.z + 2.7) / 8) * smooth((p.z - yard.far + 2.7) / 8)
      const u = smooth((-p.z - 203.437) / 6.962) * (1 - courtyard)
      sky.cavern.value = u
      scene.fog.color.copy(hazeSky).lerp(hazeRoom, u)
      scene.fog.near = lerp(16.87, 9.326, u)
      scene.fog.far = lerp(far, 42.137, u)
      ambient.color.copy(pearl).lerp(silk, u)
      ambient.groundColor.copy(polar).lerp(house, u)
      key.color.copy(sunlight).lerp(silk, u)
      key.intensity = lerp(2.329, 2.964, u)
      ambient.intensity = lerp(1.496, 1.982, u)
      rim.color.copy(cobalt).lerp(oven, u)
      rim.intensity = lerp(0.784, 1.853, u)
      other.color.copy(wintry).lerp(edge, u)
      return 0
    }
    if (id !== 1) return 0
    const shade = smooth((-p.z - 47.86) / 9.417) * smooth((p.z + 106.312) / 9.842)
    sky.cavern.value = shade
    scene.fog.color.copy(hazeSky).lerp(hazeRoom, shade)
    scene.fog.near = lerp(21.9, 6.324, shade)
    scene.fog.far = lerp(far, 31.61, shade)
    ambient.color.copy(ceil).lerp(deep, shade)
    ambient.groundColor.copy(outside).lerp(shadows, shade)
    ambient.intensity = lerp(1.374, 1.341, shade)
    key.intensity = lerp(5.641, 1.673, shade)
    key.color.copy(sunlight).lerp(moon, shade)
    rim.intensity = lerp(2.162, 0.633, shade)
    other.intensity = lerp(1.368, 0.779, shade)
    return shade
  }
  return {
    key,
    rim,
    ambient,
    follow,
    dispose() {
      key.shadow.dispose()
    },
  }
}
function petalGeometry() {
  return asset('petal', () => {
    const p = [],
      indices = []
    p.push(0, 0.098, 0)
    for (let i = 0; i < 10; i++) {
      const a = (TAU * i) / 10
      p.push(0.321 * cos(a) * (0.85 + 0.11 * sin(a)), -0.183 * sin(a) * sin(a), 0.542 * sin(a))
      indices.push(0, ((i + 1) % 10) + 1, i + 1)
      indices.push(0, i + 1, ((i + 1) % 10) + 1)
    }
    const g = new T.BufferGeometry()
    g.setIndex(indices)
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.computeVertexNormals()
    return g
  })
}
export class Weather {
  constructor(scene, id, quality, level) {
    this.yard = level.yard
    this.factory = id === 3 ? level.route[19].z + level.route[19].d / 2 + 0.817 : null
    this.shelters = id === 3 ? level.route.filter((f) => ['cabin', 'sauna'].includes(f.kind)) : null
    this.id = id
    const rng = randomSeed(482 + id)
    const n = Math.floor([289, 203, 412, 863][id] * (quality === 'low' ? 0.46 : 1))
    const tints = [
      [0xffe2e8, 0xffb7cf, 0xff7499],
      [0xffdf8f, 0xffc674, 0xfff4b3],
      [0x9b2322, 0xef5127, 0xffb92b, 0xed391f, 0xff8726],
      [0xf8faff, 0xeaf0ff, 0xd8f6ff],
    ][id]
    const geometry = id === 2 ? mapleLeaf(false) : petalGeometry()
    const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: id === 2 })
    const pieces = (this.pieces = new T.InstancedMesh(geometry, mat, n))
    pieces.frustumCulled = false
    pieces.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(pieces)
    this.data = []
    for (let i = 0; i < n; i++) {
      pieces.setColorAt(i, color(tints[i % tints.length]))
      this.data.push({
        x: rng() * 28,
        y: rng() * 13,
        z: rng() * 32,
        size: (0.46 + 0.76 * rng()) * [0.114, 0.042, 0.196, 0.083][id],
        speed: 0.73 + rng() * 0.756,
        phase: rng() * TAU,
      })
    }
    this.node = new T.Object3D()
  }
  step(t, p) {
    const { data, pieces, id, node } = this
    const air = id === 3 ? 0.864 : id === 1 ? 1.6 : 0.499
    const fall = id === 3 ? 1.41 : id === 1 ? 0.92 : 0.727
    const mod = (a, b) => a - b * Math.floor(a / b)
    for (let i = 0; i < data.length; i++) {
      const it = data[i],
        phase = it.phase,
        time = t * it.speed
      const x = mod(it.x - p.x + time * air, 28) - 14 + sin(time * 2.7 + phase) * 0.631
      const z = mod(it.z - p.z + time * 0.243, 32) - 28.4 + sin(time + phase) * 0.66
      const y = mod(it.y - time * fall, 13) - 2.36
      node.position.set(x + p.x, y + p.lastGround.origin.y, z + p.z)
      const dist = x * x + z * z
      let size = it.size * Math.min(1, Math.max(0, (dist - 1.11) * 0.097))
      if (this.factory != null) {
        const z = node.position.z
        size *= Math.max(
          smooth((z - this.factory + 0.971) / 1.266),
          smooth((this.yard.near - z) / 1.9) * smooth((z - this.yard.far) / 1.9),
        )
      }
      if (this.shelters && y < 6.87)
        for (const f of this.shelters) {
          const dz = Math.abs(node.position.z - f.z) - f.d * 0.5
          if (dz > 1.31) continue
          const dx = Math.abs(node.position.x - f.x) - f.w * 0.5
          const below =
            1 -
            smooth(
              (node.position.y - f.y - 4.064 - 0.461 * (f.w / 2 - Math.abs(node.position.x - f.x))) / 0.89,
            )
          size *= 1 - below * (1 - smooth((Math.max(dx, dz) - 0.414) / 0.86))
        }
      node.scale.setScalar(size)
      node.rotation.set(time * 1.1 + phase, time + phase * 0.821, time * 1.55)
      node.updateMatrix()
      pieces.setMatrixAt(i, node.matrix)
    }
    pieces.instanceMatrix.needsUpdate = true
  }
}
