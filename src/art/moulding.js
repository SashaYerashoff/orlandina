import * as T from 'three'
import { asset } from './craft.js'
import { standard, vec } from './shape.js'

const { PI, sin, cos, min, max } = Math
function rings(profile, n, sample) {
  const positions = [],
    indices = [],
    normals = [],
    tints = []
  const push = (p, normal, value) => {
    positions.push(...p)
    normals.push(...normal)
    tints.push(value, value, value)
  }
  for (const [k, row] of profile.entries()) {
    for (let i = 0; i < n; i++) {
      sample(i, row, push)
      if (k === 0) continue
      const a = (k - 1) * n + i,
        b = (k - 1) * n + ((i + 1) % n)
      indices.push(a, a + n, b, b, a + n, b + n)
    }
  }
  for (const end of [0, 1]) {
    const offset = end ? (profile.length - 1) * n : 0
    const centre = positions.length / 3
    const y = positions[offset * 3 + 1]
    push([0, y, 0], [0, end ? -1 : 1, 0], tints[offset * 3])
    for (let j = 0; j < n; j++) {
      const a = offset + j,
        b = offset + ((j + 1) % n)
      if (end) indices.push(centre, b, a)
      else indices.push(centre, a, b)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  for (const [key, a] of [
    ['position', positions],
    ['normal', normals],
    ['color', tints],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(a, 3))
  geo.computeBoundingSphere()
  return geo
}

// Cross-section of a hollow piece: soft top corners, vertical sides,
// a thin rolled rim, then a recessed ceiling with baked ambient shade.
export function mould() {
  return asset('injection moulded brick', () =>
    rings(
      [
        [0.5, 0.027, 0.02, PI * 0.5, 1.012],
        [0.489, 0.006, 0.034, 0.687, 1.09],
        [0.457, 0, 0.043, 0, 1],
        [-0.457, 0, 0.043, 0, 0.969],
        [-0.493, 0.009, 0.032, -0.713, 1.032],
        [-0.5, 0.022, 0.023, -PI * 0.5, 1.064],
        [-0.5, 0.076, 0.023, -PI * 0.5, 1.029],
        [-0.482, 0.086, 0.011, -PI, 0.752],
        [0.301, 0.086, 0.011, -PI, 0.269],
        [0.324, 0.102, 0.017, -PI * 0.5, 0.34],
      ],
      12,
      (i, [y, inset, r, a, ao], add) => {
        const face = Math.floor(i / 3)
        const b = face * PI * 0.5 + (i % 3) * PI * 0.25
        const centre = 0.5 - r - inset
        const x = (face < 2 ? centre : -centre) + r * sin(b)
        const z = (face === 0 || face === 3 ? centre : -centre) + r * cos(b)
        add([x, y, z], [sin(b) * cos(a), sin(a), cos(b) * cos(a)], ao)
      },
    ),
  )
}
export function socket() {
  return asset('clutch tube', () =>
    rings(
      [
        [0.327, 0.356, 0, 0.36],
        [-0.446, 0.356, 0, 0.811],
        [-0.47, 0.348, -1.571, 1.066],
        [-0.47, 0.266, -1.571, 1.011],
        [-0.421, 0.261, -PI, 0.543],
        [0.304, 0.261, -PI, 0.124],
      ],
      9,
      (i, [y, r, a, ao], add) => {
        const b = (i * PI * 2) / 9
        add([r * sin(b), y, r * cos(b)], [sin(b) * cos(a), sin(a), cos(b) * cos(a)], ao)
      },
    ),
  )
}
export function sockets({ w, d, h }) {
  const points = []
  if (min(w, d) < 0.56 || h < 0.145) return points
  const cols = max(1, min(6, Math.floor(w + 0.12) - 1))
  const rows = max(1, min(6, Math.floor(d + 0.12) - 1))
  const dx = min(1, (w * 0.811) / cols),
    dz = min(1, (d * 0.811) / rows)
  for (let x = 0; x < cols; x++)
    for (let z = 0; z < rows; z++) {
      const p = vec((x - (cols - 1) * 0.5) * dx, 0, (z - (rows - 1) * 0.5) * dz)
      p.span = min(dx, dz)
      points.push(p)
    }
  return points
}

// Broad soft window reflected in the coat, independent of the camera cut.
// All four sets share the same finish and two instanced batches per set
// for the hollow shells and the internal tubes.
export function gloss(tinted) {
  const mat = standard(0xffffff, { vertexColors: tinted, roughness: 0.278, metalness: 0.049 })
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
       vec3 eye=normalize(vViewPosition);
       vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
       vec2 p=ray.xy/max(.24,-ray.z)-vec2(.397,.44);
       float windowLight=(1.-smoothstep(.163,.645,abs(p.x)))*(1.-smoothstep(.217,.741,abs(p.y)));
       windowLight*=smoothstep(.023,.658,-ray.z)*(.831+.083*cos(p.x*21.)+.062*cos(p.y*18.));
       float rim=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
       float fill=pow(max(0.,dot(ray,vec3(-.657,.736,-.15))),8.);
       float weight=.132+.417*rim;
       #ifdef USE_COLOR
         weight*=.384+.616*clamp(max(vColor.r,max(vColor.g,vColor.b))*1.516,0.,1.);
       #endif
       outgoingLight+=weight*(vec3(1.,.823,.552)*windowLight+vec3(.681,.742,1.)*fill*.65)+.034*rim;
       #include <opaque_fragment>`,
    )
  }
  return mat
}

// The outer silhouette alone is needed by depth-only passes. Append a
// second range of indices to the same buffer, sharing the instance data
// and vertex transforms. Three.js calls both hooks for each light.
function appendHull(g, proxy) {
  const first = g.index.count,
    count = proxy.index.count
  const offset = g.attributes.position.count
  const indices = Array.from(g.index.array)
  for (const i of proxy.index.array) indices.push(i + offset)
  for (const [name, attr] of Object.entries(g.attributes)) {
    const out = new Float32Array(attr.array.length + proxy.attributes.position.count * attr.itemSize)
    out.set(attr.array)
    if (proxy.attributes[name]) out.set(proxy.attributes[name].array, attr.array.length)
    else if (name === 'color') out.fill(0.923, attr.array.length)
    g.setAttribute(name, new T.BufferAttribute(out, attr.itemSize))
  }
  g.setIndex(indices)
  g.userData.hull = { first, count }
  g.setDrawRange(0, first)
  proxy.dispose()
  return g
}
export function shadowHull(pool, cap = false) {
  const g = pool.geometry
  if (!g.userData.hull) {
    const proxy = cap
      ? new T.CylinderGeometry(0.278, 0.298, 0.153, 6, 1, false).translate(0, 0.0765, 0)
      : new T.BoxGeometry(0.993, 0.993, 0.993)
    appendHull(g, proxy)
  }
  const { first, count } = g.userData.hull
  pool.onBeforeShadow = () => g.setDrawRange(first, count)
  pool.onAfterShadow = () => g.setDrawRange(0, first)
}
