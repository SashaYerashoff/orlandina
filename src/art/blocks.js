import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { mesh, group, standard, vec, color } from './shape.js'
import { sets, chamber } from './sets.js'
import { fittings } from './miniatures.js'
import { mould, socket, sockets, gloss, shadowHull } from './moulding.js'

let unit, stud, flat, studMid, studFull
function kit() {
  if (!unit) {
    unit = new RoundedBoxGeometry(1, 1, 1, 1, 0.058)
    const curve = [
      [0.304, 0],
      [0.302, 0.122],
      [0.272, 0.162],
      [0, 0.163],
    ].map(([x, y]) => new T.Vector2(x, y))
    stud = new T.LatheGeometry(curve, 12)
    studMid = new T.LatheGeometry(curve, 7)
    studFull = stud.clone()
    flat = new RoundedBoxGeometry(1, 1, 1, 1, 0.035)
    for (const geo of [unit, stud, flat, studMid, studFull]) geo.userData.shared = true
  }
}
// A builder for draws of hundreds of parts. Studs share a second instanced
// buffer, so waiting, collecting and destruction use the same local transforms.
const zAxis = vec(0, 0, 1),
  rolling = new T.Quaternion()
const yAxis = vec(0, 1, 0),
  identity = new T.Quaternion(),
  m = new T.Matrix4(),
  tmp = vec(),
  sz = vec()
const rgb = color(0xffffff),
  q = new T.Quaternion()
function batch(parent, geometry, mat, n) {
  const pool = new T.InstancedMesh(geometry, mat, n)
  pool.count = 0
  pool.frustumCulled = false
  pool.castShadow = pool.receiveShadow = true
  pool.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(pool)
  return pool
}
function layout(part, i, spec, detail) {
  const { w, h, d, x, y, z, c, stud: hasStud, r } = part
  const caps = []
  const nx = Math.min(8, Math.floor(w + 0.12))
  const nz = Math.min(7, Math.floor(d + 0.12))
  const top = y + h
  // Only cull a stud for the static display. It becomes visible if a build breaks up.
  if (hasStud)
    for (let a = 0; a < nx; a++)
      for (let b = 0; b < nz; b++) {
        const dx = a - (nx - 1) * 0.5
        const dz = b - (nz - 1) * 0.5
        if (
          detail === 'display' &&
          spec.some(
            (obj, k) =>
              k !== i &&
              Math.abs(obj.y - top) < 0.05 &&
              Math.abs(x + dx - obj.x) <= obj.w * 0.5 - 0.14 &&
              Math.abs(z + dz - obj.z) <= obj.d * 0.5 - 0.14,
          )
        )
          continue
        caps.push(vec(dx, h * 0.49, dz))
      }
  return { x, y: y + h / 2, z, c, w, h, d, r, caps, pins: detail === 'full' ? sockets(part) : null }
}
export function assembly(parent, id, { detail = 'display', built, side = 1 } = {}) {
  kit()
  const root = group(parent)
  root.name = 'model-' + id
  const data = sets[id].map((p, i, arr) => layout(p, i, arr, detail))
  const trim = fittings(root, id, sets[id], data)
  const full = detail === 'full'
  const material = full ? gloss(true) : standard(0xffffff, { roughness: 0.31, metalness: 0.065 })
  const base = batch(root, full ? mould() : detail === 'display' ? flat : unit, material, data.length)
  const caps = batch(
    root,
    full ? studFull : studMid,
    full ? gloss(false) : material,
    data.reduce((a, b) => a + b.caps.length, 0),
  )
  const tubes = full
    ? batch(
        root,
        socket(),
        material,
        data.reduce((a, b) => a + b.pins.length, 0),
      )
    : null
  // The outside walls already cast the shadow of the tubes.
  if (tubes) {
    tubes.castShadow = false
    shadowHull(base)
    shadowHull(caps, true)
  }
  const batches = tubes ? [base, caps, tubes] : [base, caps]
  const positive = new T.Quaternion(),
    loc = vec(),
    cap = vec()
  function start() {
    for (const o of batches) o.count = 0
    trim?.start()
  }
  function draw(n, position, rotation = identity, size = 1, applyColor = true) {
    if (size < 0.005) return
    const { w, h, d, c, caps: tips, pins, core } = data[n]
    trim?.draw(n, position, rotation, size)
    sz.set(w * 0.986, h * 0.984, d * 0.986).multiplyScalar(size)
    if (core) sz.set(sz.x * core[0], sz.y * core[1], sz.z * core[2])
    m.compose(position, rotation, sz)
    base.setMatrixAt(base.count, m)
    if (applyColor) base.setColorAt(base.count, rgb.setHex(c))
    base.count++
    if (tubes)
      for (const origin of pins) {
        cap.copy(origin).multiplyScalar(size).applyQuaternion(rotation).add(position)
        sz.set(origin.span, h * 0.984, origin.span).multiplyScalar(size)
        tubes.setMatrixAt(tubes.count, m.compose(cap, rotation, sz))
        if (applyColor) tubes.setColorAt(tubes.count, rgb)
        tubes.count++
      }
    if (tips.length) {
      sz.setScalar(size)
      for (const origin of tips) {
        cap.copy(origin).multiplyScalar(size).applyQuaternion(rotation).add(position)
        caps.setMatrixAt(caps.count, m.compose(cap, rotation, sz))
        if (applyColor) caps.setColorAt(caps.count, rgb)
        caps.count++
      }
    }
  }
  function finish(recolor = true) {
    trim?.finish()
    for (const o of batches) {
      o.instanceMatrix.needsUpdate = true
      if (recolor && o.instanceColor) o.instanceColor.needsUpdate = true
    }
  }
  function build(count, opening = count >= data.length ? 1 : 0, motion) {
    start()
    for (let i = 0; i < Math.min(data.length, Math.ceil(count)); i++) {
      const spec = sets[id][i]
      let p = spec.gate ? { ...data[i], ...chamber(spec, opening) } : data[i]
      if (motion) p = motion(spec, p)
      const factor = Math.min(1, count - i)
      loc.set(p.x, p.y + (1 - factor) * 1.3, p.z)
      positive.setFromAxisAngle(yAxis, p.r)
      if (p.roll) positive.multiply(rolling.setFromAxisAngle(zAxis, p.roll))
      draw(i, loc, positive, factor)
    }
    finish()
  }
  root.scale.setScalar(side / 24)
  build(built ?? data.length)
  return { root, base, caps, tubes, trim, data, start, draw, finish, build, material }
}

export function allSeasons(parent, side) {
  const root = group(parent)
  const entries = []
  for (let i = 0; i < 4; i++) {
    const build = assembly(root, i, { side: side * 0.499, detail: 'full' })
    build.root.position.set(
      ((i % 2) - 0.5) * side * 0.5,
      Math.floor(i / 2) * side * 0.162,
      (0.5 - Math.floor(i / 2)) * side * 0.388,
    )
    entries.push(build)
  }
  return { root, entries }
}

// The pickup silhouette is readable even when its height is just a few pixels.
const bricks = new Map()
export function brickGeometry(w = 3, d = 2, h = 1.16) {
  kit()
  const key = [w, d, h].join()
  if (!bricks.has(key)) {
    const parts = [unit.clone().scale(w, h, d)]
    for (let i = 0; i < w; i++)
      for (let j = 0; j < d; j++)
        parts.push(
          stud
            .toNonIndexed()
            .scale(1, 1.51, 1)
            .translate(i - (w - 1) * 0.5, h * 0.493, j - (d - 1) * 0.5),
        )
    bricks.set(key, mergeGeometries(parts))
    bricks.get(key).userData.shared = true
    for (const g of parts) g.dispose()
  }
  return bricks.get(key)
}
export function brick(parent, tint, s = 0.18, x = 0, y = 0, z = 0) {
  const part = mesh(parent, brickGeometry(), standard(tint, { roughness: 0.285, metalness: 0.086 }), x, y, z)
  part.scale.setScalar(s)
  return part
}
