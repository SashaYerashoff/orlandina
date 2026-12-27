import * as T from 'three'
import { asset } from './craft.js'
import { beveledBox } from './bevel.js'
import { color, standard, mesh, sweep, vec } from './shape.js'
import { seasons } from './ornaments.js'

// Small castings belong to a real brick. Each vertex stores its owner's
// position in the build order. The GPU follows exactly the same transform
// for the shelf, assembly sequence, physics recording and rewind.
const box = beveledBox(0.092),
  ball = new T.SphereGeometry(0.5, 9, 6)
const drum = new T.CylinderGeometry(0.5, 0.5, 1, 12)
const pot = new T.CylinderGeometry(0.5, 0.378, 1, 12)
const cone = new T.CylinderGeometry(0.071, 0.5, 1, 9)
const ring = new T.TorusGeometry(0.44, 0.06, 5, 12)
const gem = new T.OctahedronGeometry(0.5)
const diamond = new T.CylinderGeometry(0.143, 0.5, 1, 4).rotateY(Math.PI / 4)
const flakes = new T.DodecahedronGeometry(0.5)
const rgb = color(0),
  temp = vec(),
  dims = vec(),
  quat = new T.Quaternion(),
  euler = new T.Euler()
const xfm = new T.Matrix4(),
  normal = new T.Matrix3()

function parts(id, spec) {
  const position = [],
    colors = [],
    normals = [],
    owner = [],
    index = []
  const scales = [],
    spans = []
  let slot = 0
  function add(g, tint, x, y, z, w, h = w, d = w, r = 0) {
    const c = rgb.set(tint)
    const offset = position.length / 3
    if (Array.isArray(r)) euler.set(r[0], r[1], r[2], r[3] ?? 'YXZ')
    else euler.set(0, r, 0, 'YXZ')
    xfm.compose(temp.set(x, y, z), quat.setFromEuler(euler), dims.set(w, h, d))
    normal.getNormalMatrix(xfm)
    const a = g.attributes
    for (let i = 0; i < a.position.count; i++) {
      temp.fromBufferAttribute(a.position, i).applyMatrix4(xfm)
      position.push(temp.x, temp.y, temp.z)
      temp.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal)
      normals.push(temp.x, temp.y, temp.z)
      colors.push(c.r, c.g, c.b)
      owner.push(slot)
    }
    if (g.index) {
      for (const n of g.index.array) index.push(n + offset)
    } else {
      for (let i = 0; i < a.position.count; i++) index.push(i + offset)
    }
  }
  const m = {}
  for (const [name, geo] of Object.entries({ box, ball, drum, pot, cone, ring, gem, diamond, flakes })) {
    m[name] = add.bind(null, geo)
  }
  m.line = (tint, points, w, n = 9, sides = 5) => {
    const g = sweep(points, w * 0.5, n, sides)
    add(g, tint, 0, 0, 0, 1)
    g.dispose()
  }
  m.shape = add
  // A custom mould can fully enclose its attachment brick. Keep that
  // core and its original slot even then, so counts and savings do not change.
  m.core = (x = 0.45, y = 0.45, z = 0.45) => (scales[slot] = [x, y, z])
  for (const [k, item] of spec.entries()) {
    if (!item.mark) continue
    slot = k
    const a = position.length
    seasons(m, id, item)
    let rr = 0
    for (let i = a; i < position.length; i += 3)
      rr = Math.max(rr, position[i] ** 2 + position[i + 1] ** 2 + position[i + 2] ** 2)
    if (rr) spans[slot] = { begin: a, end: position.length, radius: Math.sqrt(rr) }
  }
  const g = new T.BufferGeometry()
  g.setIndex(index)
  for (const [key, data] of [
    ['position', position],
    ['normal', normals],
    ['color', colors],
    ['slot', owner],
  ]) {
    g.setAttribute(key, new T.Float32BufferAttribute(data, key === 'slot' ? 1 : 3))
  }
  g.userData.cores = scales
  g.userData.spans = spans
  return g
}

const follow = `
  attribute float slot;
  uniform highp sampler2D pieceMotion;
  vec3 spinPart(vec3 v,vec4 q){
     return v + 2. * cross(q.xyz,cross(q.xyz,v)+v*q.w);
  }
`
function attach(mat, table) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.pieceMotion = { value: table }
    shader.vertexShader =
      follow +
      shader.vertexShader
        .replace(
          'void main() {',
          `void main() {
         vec4 pieceP=texelFetch(pieceMotion,ivec2(0,int(slot)),0);
         vec4 pieceQ=texelFetch(pieceMotion,ivec2(1,int(slot)),0);`,
        )
        .replace(
          '#include <beginnormal_vertex>',
          `
        #include <beginnormal_vertex>
        objectNormal=spinPart(objectNormal,pieceQ);`,
        )
        .replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        transformed=pieceP.xyz+spinPart(transformed,pieceQ)*pieceP.w;`,
        )
  }
  mat.customProgramCacheKey = () => 'inlaid:2'
}

export function fittings(parent, id, spec, data) {
  const g = asset('ornaments:' + id, () => parts(id, spec))
  if (!g.index.count) return null
  const cores = g.userData.cores
  for (const [i, s] of cores.entries()) {
    if (!s) continue
    data[i].core = s
    data[i].caps.length = 0
    if (data[i].pins) data[i].pins.length = 0
  }
  const buf = new Float32Array(spec.length * 8)
  const table = new T.DataTexture(buf, 2, spec.length, T.RGBAFormat, T.FloatType)
  table.magFilter = table.minFilter = T.NearestFilter
  table.generateMipmaps = false
  const surface = standard(0xffffff, { vertexColors: true, metalness: 0.117, roughness: 0.32 })
  const detail = mesh(parent, g, surface)
  detail.name = 'Fine pieces'
  detail.frustumCulled = false
  const depth = (detail.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }))
  attach(surface, table)
  attach(depth, table)
  surface.addEventListener('dispose', () => {
    table.dispose()
    depth.dispose()
  })
  return {
    detail,
    buf,
    support(j, q, height = 0) {
      // A petal can extend past its owner's collision box. Test the actual
      // vertices only if their bounding sphere can still reach the boards.
      const part = g.userData.spans[j]
      if (!part || height >= part.radius) return height
      const { x, y, z, w } = q
      const nx = -2 * (x * y + z * w),
        ny = 2 * (x * x + z * z) - 1,
        nz = -2 * (y * z - x * w)
      const a = g.attributes.position.array
      for (let i = part.begin; i < part.end; i += 3) {
        height = Math.max(height, nx * a[i] + ny * a[i + 1] + nz * a[i + 2])
      }
      return height
    },
    start() {
      buf.fill(0)
    },
    draw(j, p, q, s) {
      if (!spec[j].mark) return
      const i = j * 8
      buf[i] = p.x
      buf[i + 1] = p.y
      buf[i + 2] = p.z
      buf[i + 3] = s
      buf[i + 4] = q.x
      buf[i + 5] = q.y
      buf[i + 6] = q.z
      buf[i + 7] = q.w
    },
    finish() {
      table.needsUpdate = true
    },
  }
}
