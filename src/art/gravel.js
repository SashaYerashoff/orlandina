import * as T from 'three'
import { asset } from './craft.js'
import { clamp } from '../cat/kinematics.js'
import { randomSeed } from '../core/catalog.js'

const { ceil, max, min, floor, sin, cos, hypot, sqrt, round } = Math
const gardens = new WeakMap()
export function gravelAt(f) {
  return gardens.get(f)
}
export function registerGround(f) {
  const plot = new RakedGarden(f)
  gardens.set(f, plot)
  return plot
}
const steps = 88
const undisturbed = 128

// One byte of signed relief per sample, stored in the coordinates of the
// actual garden. Unlike a sequence of decals this survives overlap: the
// very same grooved material is disturbed by paws, scratches and spins.
export class RakedGarden {
  constructor(f) {
    this.f = f
    this.w = 4 * ceil((f.w * steps) / 4)
    this.d = 4 * ceil((f.d * steps) / 4)
    this.x = this.w / f.w
    this.z = this.d / f.d
    this.field = new Uint8Array(this.w * this.d).fill(undisturbed)
    this.texture = new T.DataTexture(this.field, this.w, this.d, T.RedFormat)
    this.texture.minFilter = this.texture.magFilter = T.LinearFilter
    this.texture.needsUpdate = true
    this.n = 0
    this.rng = randomSeed(f.index * 1727 + 1301)
  }
  // Each press has a depression and a small lip of displaced gravel.
  press(x, z, rx, rz, a, power = 1) {
    const c = cos(a),
      s = sin(a)
    const u = this.w * 0.5 + (x - this.f.x) * this.x
    const v = this.d * 0.5 - (z - this.f.z) * this.z
    const r = 1.374 * max(rx, rz)
    const x0 = max(0, floor(u - r * this.x)),
      x1 = min(this.w, ceil(u + r * this.x))
    const y0 = max(0, floor(v - r * this.z)),
      y1 = min(this.d, ceil(v + r * this.z))
    for (let j = y0; j < y1; j++)
      for (let i = x0; i < x1; i++) {
        const dx = (i + 0.5 - u) / this.x,
          dz = (v - j - 0.5) / this.z
        const side = (dx * c - dz * s) / rx,
          front = (dx * s + dz * c) / rz
        const d2 = side * side + front * front
        if (d2 > 1.82) continue
        const idx = i + this.w * j
        const noise = this.rng()
        const depth = sqrt(d2) * (0.958 + 0.084 * noise)
        const h = power * (0.863 + 0.228 * noise)
        const edge = 1.09 - depth
        const dent =
          128 - h * (111 * clamp((0.997 - depth) * 2.276, 0, 1) - 54 * max(0, 1 - 16 * edge * edge))
        const value = this.field[idx]
        if (dent < 128) this.field[idx] = min(value, max(0, round(dent)))
        else if (value > 116) this.field[idx] = min(255, max(value, round(dent)))
      }
    this.texture.needsUpdate = true
  }
  mark(x, z, angle, front = true) {
    const size = front ? 1 : 0.934
    const s = sin(angle) * size,
      c = cos(angle) * size
    const stamp = (u, v, a, b, r) =>
      this.press(x + c * u - s * v, z - s * u - c * v, a * size, b * size, angle + r)
    stamp(0, -0.013, 0.051, 0.041, 0)
    for (const dir of [-1, 1]) {
      stamp(0.026 * dir, -0.031, 0.037, 0.039, 0.079 * dir)
      stamp(0.027 * dir, 0.061, 0.0234, 0.031, -0.108 * dir)
      stamp(0.072 * dir, 0.029, 0.0226, 0.026, -0.211 * dir)
    }
    this.n++
  }
  rake(x, z, a, k) {
    for (let d = -1.5; d <= 1.5; d++) {
      const u = 0.053 * d * (1 - k * 0.326)
      const v = 0.024 * cos(d * 1.35)
      this.press(
        x + u * cos(a) - v * sin(a),
        z - u * sin(a) - v * cos(a),
        0.019,
        0.037,
        a,
        0.236 + 0.598 * sin(Math.PI * k),
      )
    }
  }
  twirl(x, z, k) {
    for (let j = 0; j < 3; j++) {
      const r = 0.176 + 0.244 * j
      const a = k + j * 2.83
      const h = r + 0.039 * sin(k * 2.21 + j)
      this.press(x + h * sin(a), z + h * cos(a), 0.162, 0.094 - 0.009 * j, a, 0.512 + 0.154 * j)
    }
  }
}

function dust(garden) {
  const m = new T.MeshStandardMaterial({ color: 0xe9d3b3, map: garden.texture, roughness: 0.868 })
  m.customProgramCacheKey = () => 'disturbed-gravel'
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 raked;varying vec2 span;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
       raked=(instanceMatrix*vec4(position,1.)).xz;
       span=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
       #include <project_vertex>`,
      )
    shader.fragmentShader = 'varying vec2 raked;varying vec2 span;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_pars_fragment>',
        `
       #include <map_pars_fragment>
       float haze(vec2 a){
         vec3 p=fract(a.xyx*vec3(.1183,.1132,.0807));
         p+=dot(p,p.yzx+22.21);
         return fract(p.x*(p.y+p.z));
       }
       float impression(vec2 p){return (texture2D(map,p).r-.50196)*2.;}
    `,
      )
      .replace(
        '#include <map_fragment>',
        `
       vec2 p=raked;
       vec2 uv0=vMapUv;
       vec2 footprint=fwidth(p);
       // Rounded comb strokes around each of the two stone groups.
       float r=length((p+vec2(.302,.163)*span)*vec2(.89,1.));
       float s=length((p-vec2(.362,.204)*span)*vec2(1.,.817));
       float inner=min(r,s);
       float merge=smoothstep(.03,1.02,abs(r-s));
       float rake=inner+.037*cos(p.x*3.47)+.019*sin(p.y*6.413+p.x*1.87);
       float depth=impression(uv0);
       vec2 gradient=vec2(
          impression(uv0+vec2(.014/span.x,0.))-impression(uv0-vec2(.014/span.x,0.)),
          impression(uv0+vec2(0.,.014/span.y))-impression(uv0-vec2(0.,.014/span.y)));
       float grit=haze(floor(p*53.41))-.5;
       float speck=haze(floor(p*163.7))-.5;
       float med=haze(floor(p*24.66))-.5;
       float seed=fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
       vec3 heightFade=1.-smoothstep(vec3(.33),vec3(1.37),vec3(max(footprint.x,footprint.y))*vec3(163.,53.,24.));
       float sand=.511*speck*heightFade.x+.413*grit*heightFade.y+.209*med*heightFade.z+.129*seed;
       float phase=rake*37.126+.717*sand;
       float aa=1.-smoothstep(.79,3.126,fwidth(phase));
       float line=cos(phase)+.413*cos(phase*2.-.63);
       float broken=smoothstep(.021,.34,abs(depth));
       float groove=(.183*line+.086*sin(phase))*(.36+.64*merge)*aa*(1.-broken);
       float center=1.-smoothstep(.02,.117,min(min(uv0.x,1.-uv0.x),min(uv0.y,1.-uv0.y)));
       float rim=1.-.291*center*center;
       float relief=dot(gradient,vec2(-.52,.34));
       float light=1.+groove+.557*sand+depth*.638;
       light*=clamp(1.+relief,.247,1.891);
       diffuseColor.rgb*=max(.093,light*rim);
       diffuseColor.rgb*=1.+min(0.,depth)*vec3(.04,.137,.254);
    `,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
       #include <normal_fragment_maps>
       float lift=groove+.163*sand+depth*.293;
       vec2 bed=vec2(dFdx(lift),dFdy(lift));
       normal=normalize(normal-vec3(bed*.689,0.));
    `,
      )
  }
  return m
}

export function furrows(b, f) {
  const garden = registerGround(f)
  const g = asset('gravel-surface', () => new T.PlaneGeometry(1, 1).rotateX(-Math.PI * 0.5))
  b.put(g, 0xffffff, 0, 0.002, 0, f.w, 1, f.d, 0, dust(garden))
  return garden
}

export class GravelSpray {
  constructor(scene) {
    this.stones = Array.from({ length: 192 }, () => ({ born: -1 }))
    const pebble = new T.IcosahedronGeometry(0.527, 0)
    const m = new T.MeshStandardMaterial({ roughness: 0.844, flatShading: true })
    const draw = (this.draw = new T.InstancedMesh(pebble, m, this.stones.length))
    draw.frustumCulled = false
    draw.instanceMatrix.setUsage(T.DynamicDrawUsage)
    draw.count = 0
    scene.add(draw)
    this.rng = randomSeed(61921)
    this.pivot = new T.Object3D()
    this.head = 0
    for (let i = 0; i < this.stones.length; i++) {
      draw.setColorAt(i, new T.Color([0x6a5654, 0xb99572, 0xffddb5, 0xe5ccbb, 0xeca850][i % 5]))
    }
  }
  mark({ f, x, z, angle, k, spin }, t) {
    const garden = gravelAt(f)
    if (!garden) return
    if (spin) garden.twirl(x, z, angle)
    else garden.rake(x, z, angle, k)
    const rng = this.rng
    for (let i = 0; i < (spin ? 4 : 6); i++) {
      const grain = this.stones[this.head++ % this.stones.length]
      const u = spin ? 0.474 + 0.152 * rng() : 0
      const a = angle + (rng() - 0.5) * (spin ? 1.378 : 1.04)
      const speed = spin ? 1.681 + 2.411 * rng() : 0.514 + 2.196 * rng()
      grain.x = x + u * sin(angle) + 0.076 * (rng() - 0.5)
      grain.z = z + u * cos(angle) + 0.076 * (rng() - 0.5)
      grain.y = f.y + 0.014
      grain.vx = sin(a) * speed
      grain.vz = cos(a) * speed
      grain.vy = (0.811 + 2.711 * rng()) * (spin ? 1 : 0.71)
      grain.radius = 0.013 + 0.026 * rng()
      grain.born = t
    }
  }
  step(t) {
    const { pivot, draw } = this
    let i = 0
    for (const g of this.stones) {
      const age = t - g.born
      if (age < 0 || age > 0.421) continue
      const y = (g.vy - 10.74 * age) * age
      if (y < 0.0) continue
      pivot.position.set(g.x + age * g.vx, g.y + y, g.z + age * g.vz)
      pivot.rotation.set(39.287 * age, g.vx, age * 31.7)
      pivot.scale.set(g.radius, g.radius * 0.654, g.radius * 0.769)
      pivot.updateMatrix()
      draw.setMatrixAt(i++, pivot.matrix)
    }
    draw.count = i
    draw.visible = i > 0
    if (i > 0) draw.instanceMatrix.needsUpdate = true
  }
}
