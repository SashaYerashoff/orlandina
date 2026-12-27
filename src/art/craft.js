import { beveledBox } from './bevel.js'
import { assetURL } from '../core/assets.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { color, group, mesh, patch, standard, sweep, vec } from './shape.js'
import { randomSeed } from '../core/catalog.js'

export const TAU = Math.PI * 2
const { cos, sin, PI } = Math
const pending = new Map(),
  assets = new Map()
export function tex(name) {
  if (!assets.has(name)) {
    let done
    pending.set(name, new Promise((r) => (done = r)))
    const t = new T.TextureLoader().load(
      assetURL('art/' + name + '.webp'),
      () => done(true),
      undefined,
      () => done(false),
    )
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 8
    assets.set(name, t)
  }
  return assets.get(name)
}
export async function preload(names, gl) {
  for (const name of names) tex(name)
  const ready = await Promise.all(names.map((n) => pending.get(n)))
  if (gl) for (const [i, name] of names.entries()) if (ready[i]) gl.initTexture(tex(name))
  return ready
}
export function decal(
  parent,
  map,
  w,
  h,
  x,
  y,
  z,
  { tile = -1, repeat, rot = [0, 0, 0], glow = 0.06, unlit = false, alpha = 1 } = {},
) {
  let texture = typeof map === 'string' ? tex(map) : map
  const g = new T.PlaneGeometry(w, h)
  if (tile >= 0) {
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(
        i,
        0.005 + uv.getX(i) * 0.49 + (tile % 2) * 0.5,
        0.005 + uv.getY(i) * 0.49 + (tile < 2 ? 0.5 : 0),
      )
    }
  }
  if (repeat) {
    const source = texture
    texture = texture.clone()
    texture.wrapS = texture.wrapT = T.RepeatWrapping
    texture.repeat.set(repeat[0], repeat[1])
    if (!source.image)
      pending.get(map).then(() => {
        texture.image = source.image
        texture.needsUpdate = true
      })
  }
  const params = { map: texture, transparent: alpha < 1, opacity: alpha, side: T.DoubleSide }
  const mat = unlit
    ? new T.MeshBasicMaterial({ ...params, toneMapped: false })
    : standard(0xffffff, {
        ...params,
        roughness: 0.72,
        emissiveMap: texture,
        emissive: 0xffffff,
        emissiveIntensity: glow,
      })
  const obj = mesh(parent, g, mat, x, y, z)
  obj.rotation.set(...rot)
  obj.castShadow = false
  return obj
}
const shared = new Map()
export function asset(key, make) {
  if (!shared.has(key)) {
    const resource = make()
    resource.userData.shared = true
    if (!resource.name) resource.name = key
    shared.set(key, resource)
  }
  return shared.get(key)
}
function kiln(key, mat) {
  // Fine coherent grain over local object coordinates, independent of the
  // light source. Instance translations vary the pattern between boards.
  const family = key === 'oak' ? 0 : key === 'stone' ? 1 : key === 'velvet' ? 2 : 3
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vForm;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
     vForm=position;
     #ifdef USE_INSTANCING
       vForm+=vec3(instanceMatrix[3].xz,instanceMatrix[3].y)*.73;
     #endif
     #include <project_vertex>`,
      )
    shader.fragmentShader = 'varying vec3 vForm;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
     #include <color_fragment>
     vec3 P=vForm;
     float grain=fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     ${
       family === 0
         ? `
     float swirl=sin(P.x*5.+sin(P.y*14.))+.38*sin(P.x*16.+P.z*4.);
     float val=(P.z+P.y)*63.+swirl;
     float waves=.055*sin(val)+.047*cos(val*2.35+swirl)+.052*sin(val*.49+swirl*.42);
     diffuseColor.rgb*=1.+waves+.072*(grain-.5);`
         : family === 1
           ? `
     diffuseColor.rgb*=1.+.038*sin(P.x*31.+P.y*17.)*sin(P.y*18.-P.z*27.)+.11*(grain-.5);`
           : family === 2
             ? `
     diffuseColor.rgb*=1.+.055*sin(P.x*62.)*sin(P.y*147.)+.114*(grain-.5);`
             : `
     diffuseColor.rgb*=1.+.08*(grain-.5);`
     }
   `,
    )
  }
  mat.customProgramCacheKey = () => key
  return mat
}
export function finish(key = 'paint') {
  if (typeof key !== 'string') return key
  return asset('material' + key, () => {
    switch (key) {
      case 'glaze':
        return standard(0xffffff, { roughness: 0.22, metalness: 0.065 })
      case 'bronze':
        return standard(0xffffff, { roughness: 0.36, metalness: 0.54 })
      case 'foil':
        return standard(0xffffff, { roughness: 0.24, metalness: 0.32 })
      case 'text':
        return new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
      case 'bulb':
        return new T.MeshBasicMaterial({ color: 0xffffff })
      case 'oak':
      case 'stone':
      case 'velvet':
      case 'snow':
        return kiln(key, standard(0xffffff, { roughness: key === 'oak' ? 0.5 : 0.84 }))
      default:
        return standard(0xffffff)
    }
  })
}
const greenLeaf = () =>
  patch(
    5,
    7,
    (u, v) => {
      const out = sin(v * PI) ** 0.7 * (u - 0.5)
      return [out, 0.026 * cos(v * PI) - 0.12 * abs2(out) - 0.16 * (v - 0.5) ** 2, v - 0.5]
    },
    true,
  )
function abs2(x) {
  return Math.sqrt(x * x)
}
export function geometry(key) {
  if (typeof key !== 'string') return key
  const result = asset('shape' + key, () => {
    switch (key) {
      case 'block':
        return new RoundedBoxGeometry(1, 1, 1, 1, 0.047)
      case 'cushion':
        return new RoundedBoxGeometry(1, 1, 1, 3, 0.24)
      case 'inlay':
        return beveledBox(0.012)
      case 'ball':
        return new T.SphereGeometry(0.5, 16, 12)
      case 'berry':
        return new T.SphereGeometry(0.5, 9, 6)
      case 'leaf':
        return greenLeaf()
      case 'pole':
        return new T.CylinderGeometry(0.5, 0.5, 1, 12)
      case 'pot':
        return new T.CylinderGeometry(0.5, 0.383, 1, 16)
      case 'coin':
        return new T.CylinderGeometry(0.5, 0.5, 1, 24)
      case 'hoop':
        return new T.TorusGeometry(0.45, 0.05, 7, 32)
      case 'ring':
        return new T.TorusGeometry(0.474, 0.026, 6, 24)
      case 'sprig':
        return new T.ConeGeometry(0.5, 1, 11)
      case 'slab':
        return new T.BoxGeometry(1, 1, 1)
      case 'paper':
        return new T.PlaneGeometry(1, 1)
      default:
        throw Error('Missing shape ' + key)
    }
  })
  result.userData.unit = key
  return result
}
const q = new T.Quaternion(),
  e = new T.Euler(),
  pos = vec(),
  dims = vec(),
  upp = vec(0, 1, 0),
  temp = vec(),
  rgb = color(0)
const matrix = new T.Matrix4()
export class Craft {
  constructor(parent, x = 0, y = 0, z = 0) {
    this.node = group(parent, x, y, z)
    this.groups = new Map()
    this.transform = null
  }
  at(x = 0, y = 0, z = 0, yaw = 0, scale = 1) {
    const child = Object.create(this)
    const local = new T.Matrix4().compose(
      vec(x, y, z),
      new T.Quaternion().setFromAxisAngle(upp, yaw),
      typeof scale === 'number' ? vec(scale, scale, scale) : vec(...scale),
    )
    child.transform = this.transform ? this.transform.clone().multiply(local) : local
    return child
  }
  tilt(pitch, roll = 0, stretch = 1) {
    const child = Object.create(this)
    const local = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, 0, roll, 'XZY'))
    if (stretch !== 1) local.scale(vec(1, 1, stretch))
    child.transform = this.transform ? this.transform.clone().multiply(local) : local
    return child
  }
  put(shape, c, x, y, z, w, h, d, r = 0, kind = 'paint', shadow = true) {
    const g = geometry(shape),
      m = finish(kind)
    const id = g.id + '-' + m.id + '-' + (shadow ? 1 : 0)
    let draw = this.groups.get(id)
    if (!draw) {
      draw = { g, m, shadow, items: [] }
      this.groups.set(id, draw)
    }
    const a = Array.isArray(r)
      ? q.setFromEuler(e.set(r[0], r[1], r[2], r[3] || 'YXZ'))
      : typeof r === 'number'
        ? q.setFromAxisAngle(upp, r)
        : r
    matrix.compose(pos.set(x, y, z), a, dims.set(w, h, d))
    if (this.transform) matrix.premultiply(this.transform)
    draw.items.push({ mat: matrix.clone(), color: c })
    return this
  }
  box(c, x, y, z, w, h, d, r = 0, m = 'paint', k = 'block') {
    return this.put(k, c, x, y, z, w, h, d, r, m)
  }
  ball(c, x, y, z, w, h = w, d = w, r = 0, m = 'paint') {
    return this.put('ball', c, x, y, z, w, h, d, r, m)
  }
  bar(c, x, y, z, w, h, d, r = 0, m = 'oak') {
    return this.put('inlay', c, x, y, z, w, h, d, r, m)
  }
  post(c, a, b, width, m = 'paint', square = false) {
    const diff = temp.set(...b).sub(pos.set(...a))
    const len = diff.length()
    const mid = pos.addScaledVector(diff, 0.5)
    return this.put(
      square ? 'inlay' : 'pole',
      c,
      mid.x,
      mid.y,
      mid.z,
      width,
      len,
      width,
      q.setFromUnitVectors(upp, diff.normalize()),
      m,
    )
  }
  bake() {
    for (const { g, m, shadow, items } of this.groups.values()) {
      const obj = new T.InstancedMesh(g, m, items.length)
      for (let i = 0; i < items.length; i++) {
        const { mat, color: c } = items[i]
        obj.setMatrixAt(i, mat)
        obj.setColorAt(i, rgb.set(c))
      }
      obj.castShadow = shadow
      obj.receiveShadow = true
      this.node.add(obj)
    }
    this.groups.clear()
    return this.node
  }
}
export function cord(parent, c, points, width, segments = 24) {
  const mat = typeof c === 'number' ? standard(c) : c
  return mesh(parent, sweep(points, width, segments, 7), mat)
}
export function turned(profile, n = 18) {
  return new T.LatheGeometry(
    profile.map((p) => new T.Vector2(...p)),
    n,
  )
}
export function softSpot(parent, w, h, x, y, z, opacity = 0.39, shade = 0x291223) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { opacity: { value: opacity }, shade: { value: color(shade) } },
    vertexShader:
      'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform vec3 shade;uniform float opacity;
     void main(){vec2 p=v-.5;float a=dot(p,p);gl_FragColor=vec4(shade,opacity*(exp(-14.*a)-exp(-3.5))*(1.-smoothstep(.19,.25,a)));
     #include <colorspace_fragment>
     }`,
  })
  const ob = mesh(parent, geometry('paper'), mat, x, y, z)
  ob.rotation.x = -PI / 2
  ob.scale.set(w, h, 1)
  ob.castShadow = ob.receiveShadow = false
  return ob
}
export function halo(parent, x, y, z, tint, size, opacity = 0.43) {
  const map = asset('flare', () => {
    const n = 96,
      buffer = new Uint8Array(n * n * 4)
    for (let i = 0; i < n * n; i++) {
      const x = ((i % n) + 0.5) / n - 0.5,
        y = (Math.floor(i / n) + 0.5) / n - 0.5
      const f = Math.max(0, 1 - 2 * Math.hypot(x, y))
      buffer.set([255, 255, 255, Math.round((f ** 2 * 0.73 + f ** 8 * 0.27) * 255)], i * 4)
    }
    const t = new T.DataTexture(buffer, n, n)
    t.minFilter = t.magFilter = T.LinearFilter
    t.needsUpdate = true
    return t
  })
  const mat = new T.SpriteMaterial({
    map,
    color: tint,
    blending: T.AdditiveBlending,
    opacity,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  const s = new T.Sprite(mat)
  s.position.set(x, y, z)
  s.scale.setScalar(size)
  parent.add(s)
  return s
}
export function cleanup(root) {
  const geometries = new Set(),
    mats = new Set()
  root.traverse((n) => {
    if (n.isInstancedMesh) n.dispose()
    if (n.isSkinnedMesh) n.skeleton?.dispose()
    if (n.geometry && !n.geometry.userData.shared && !n.isSprite) geometries.add(n.geometry)
    if (n.material && !n.material.userData.shared) mats.add(n.material)
  })
  for (const g of geometries) g.dispose()
  for (const mat of mats) {
    if (mat.map && !Array.from(assets.values()).includes(mat.map) && !mat.map.userData.shared)
      mat.map.dispose()
    mat.dispose()
  }
  root.removeFromParent()
}
