import * as T from 'three'

export const vec = (x, y, z) => new T.Vector3(x, y, z)
export const color = (x) => new T.Color(x)
export const lerp = (a, b, t) => a + (b - a) * t
export const sat = (x) => Math.min(1, Math.max(0, x))
export const smooth = (x) => sat(x) ** 2 * (3 - 2 * sat(x))
export function mesh(parent, g, m, x = 0, y = 0, z = 0) {
  const piece = new T.Mesh(g, m)
  piece.position.set(x, y, z)
  piece.castShadow = piece.receiveShadow = true
  if (parent) parent.add(piece)
  return piece
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  if (parent) parent.add(g)
  return g
}

// Parametric patches. An optional color channel can carry baked shading.
export function patch(cols, rows, sample, flip = false, seam = false) {
  const g = new T.BufferGeometry()
  const p = [],
    uv = [],
    rgb = [],
    idx = []
  for (let y = 0; y <= rows; y++) {
    for (let x = 0; x <= cols; x++) {
      const u = x / cols,
        v = y / rows
      const [px, py, pz, c] = sample(u, v)
      p.push(px, py, pz)
      if (c) rgb.push(c.r, c.g, c.b)
      uv.push(u, v)
      if (x < cols && y < rows) {
        const i = y * (cols + 1) + x,
          j = i + cols + 1
        if (flip) idx.push(i, j, i + 1, j, j + 1, i + 1)
        else idx.push(i, i + 1, j, j, i + 1, j + 1)
      }
    }
  }
  g.setIndex(idx)
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  if (rgb.length) g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.computeVertexNormals()
  if (seam) joinSeam(g, cols, rows)
  return g
}
export function joinSeam(g, cols, rows) {
  const n = g.attributes.normal
  const v = vec(),
    w = vec()
  for (let i = 0; i <= rows; i++) {
    const a = i * (cols + 1),
      b = a + cols
    v.fromBufferAttribute(n, a).add(w.fromBufferAttribute(n, b)).normalize()
    n.setXYZ(a, v.x, v.y, v.z)
    n.setXYZ(b, v.x, v.y, v.z)
  }
}

// Parallel transport a frame along a spine. A profile controls the radius.
export function sweep(points, radius, steps = 24, sides = 8, closed = false) {
  const curve = new T.CatmullRomCurve3(
    points.map((p) => (p.isVector3 ? p : vec(...p))),
    closed,
  )
  const { normals, binormals } = curve.computeFrenetFrames(steps, closed)
  const verts = curve.getSpacedPoints(steps)
  return patch(
    sides,
    steps,
    (u, v) => {
      const i = Math.round(v * steps)
      const a = u * Math.PI * 2
      const r = typeof radius === 'function' ? radius(v) : radius
      const p = verts[i]
        .clone()
        .addScaledVector(normals[i], Math.cos(a) * r)
        .addScaledVector(binormals[i], Math.sin(a) * r)
      return p.toArray()
    },
    false,
    true,
  )
}

export function sphere(parent, mat, radii, pos = [0, 0, 0], resolution = 24) {
  const ball = new T.SphereGeometry(1, resolution, Math.ceil(resolution * 0.67))
  ball.scale(...radii)
  return mesh(parent, ball, mat, ...pos)
}
export function standard(tint, options = {}) {
  return new T.MeshStandardMaterial({ color: tint, roughness: 0.65, ...options })
}

export function table(keys, y, axis) {
  let i = 0
  while (i < keys.length - 2 && keys[i + 1][0] < y) i++
  const prev = keys[Math.max(0, i - 1)],
    a = keys[i],
    b = keys[i + 1],
    next = keys[Math.min(i + 2, keys.length - 1)]
  const range = b[0] - a[0],
    t = sat((y - a[0]) / range)
  const da = ((b[axis] - prev[axis]) / (b[0] - prev[0])) * range
  const db = ((next[axis] - a[axis]) / (next[0] - a[0])) * range
  return lerp(a[axis], b[axis], t * t * (3 - 2 * t)) + t * (1 - t) * (da * (1 - t) - db * t)
}
