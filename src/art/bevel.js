import * as T from 'three'

// One vertex on each of the three faces that meet at every corner.
// Matching face normals on the chamfers give beams a soft specular edge.
// This convex hull is closed and uses exactly 44 triangles at any radius.
export function beveledBox(r) {
  const verts = [],
    normals = [],
    uv = [],
    indices = []
  const axis = (bits, i) => (bits & (1 << i) ? 1 : -1)
  for (let corner = 0; corner < 8; corner++) {
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        verts.push(axis(corner, j) * (j === i ? 0.5 : 0.5 - r))
        normals.push(j === i ? axis(corner, j) : 0)
      }
      uv.push(0.5 + 0.5 * axis(corner, (i + 1) % 3), 0.5 + 0.5 * axis(corner, (i + 2) % 3))
    }
  }
  const one = new T.Vector3(),
    two = new T.Vector3(),
    three = new T.Vector3()
  function tri(a, b, c) {
    one.fromArray(verts, 3 * a)
    two.fromArray(verts, 3 * b).sub(one)
    three.fromArray(verts, 3 * c).sub(one)
    if (one.dot(two.cross(three)) > 0) indices.push(a, b, c)
    else indices.push(a, c, b)
  }
  const quad = (a, b, c, d) => {
    tri(a, b, c)
    tri(a, c, d)
  }
  for (let n = 0; n < 8; n++) {
    tri(3 * n, 3 * n + 1, 3 * n + 2)
    for (let i = 0; i < 3; i++) {
      if (!(n & (1 << i))) {
        const end = n + (1 << i)
        const u = (i + 1) % 3,
          v = (i + 2) % 3
        quad(n * 3 + u, n * 3 + v, end * 3 + v, end * 3 + u)
      }
    }
  }
  for (let i = 0; i < 3; i++) {
    const u = 1 << ((i + 1) % 3),
      v = 1 << ((i + 2) % 3)
    for (let j = 0; j < 2; j++) {
      const start = (j << i) * 3 + i
      quad(start, start + 3 * u, start + 3 * (u + v), start + 3 * v)
    }
  }
  const g = new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return g
}
