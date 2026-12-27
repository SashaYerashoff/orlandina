import * as T from 'three'
import { asset, tex } from './craft.js'
import { distant } from './detail.js'
import { color, vec } from './shape.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, sqrt, PI } = Math
const clock = { value: 0 }
export function windThroughTrees(t) {
  clock.value = t
}

// A spray is a shallow bowl of leaves, pitched differently on each side of
// the branch, with a clustered volume inside. Each tree reuses a few sprays.
// The normal field is continuous across the individual curls of the canopy.
function sprays(style, full, light = false) {
  return asset('spray-' + style + '-' + full + '-' + light, () => {
    const rng = randomSeed(9423 + style * 1973)
    const points = [],
      normals = [],
      tints = [],
      uv = [],
      indices = []
    const maple = style === 2
    const n = maple ? (full ? 21 : 11) : full ? 24 : 13
    const rows = light ? 2 : full ? 4 : 3
    for (let i = 0; i < n; i++) {
      const y = 0.986 - ((i + 0.1) / n) * 1.953
      const a = i * 2.399963 + rng() * 0.423
      const r = sqrt(1 - y * y)
      const normal = vec(r * sin(a), y, r * cos(a))
      const right = vec(cos(a), 0, -sin(a))
      const up = vec().crossVectors(normal, right)
      const roll = (rng() - 0.5) * (maple ? 3.467 : 1.967)
      right.applyAxisAngle(normal, roll)
      up.applyAxisAngle(normal, roll)
      const tile = style === 0 && i % 7 === 0 ? 1 : style === 1 && i % 4 === 0 ? 0 : style
      const pitch = 0.264 + rng() * 0.326
      const scale = (full ? 0.384 : 0.517) * (0.694 + rng() * 0.726)
      const mid = maple
        ? vec(
            0.544 * sin(a) * r * (0.58 + 0.46 * rng()),
            0.263 * y + 0.127 * cos(a * 3.1),
            0.406 * cos(a) * r,
          )
        : null
      const pitchAxis = maple ? vec(cos(a), 0, -sin(a)) : null
      const stem = maple ? vec(sin(a), 0.781 * y + 0.52 * sin(i * 8.373), cos(a)).normalize() : null
      const rollAxis = maple ? vec().crossVectors(stem, pitchAxis).normalize() : null
      if (maple) {
        stem.applyAxisAngle(rollAxis, roll)
        pitchAxis.applyAxisAngle(rollAxis, roll)
      }
      const hue = color([0xffe6dc, 0xffeeee, 0xfff1de, 0xeaffb0][tile]).multiplyScalar(
        (0.881 + y * 0.287) * (0.826 + 0.317 * rng()),
      )
      const seed = points.length / 3
      for (let j = 0; j <= rows; j++)
        for (let k = 0; k <= rows; k++) {
          const u = k / rows,
            v = j / rows
          const du = scale * (u - 0.5),
            dv = scale * (v - 0.5)
          const shape = (du * du + dv * dv) / scale
          const weight = 0.98 - 0.77 * shape + 0.119 * cos(du * 11 + dv * 4)
          const arc = pitch + 0.058 - 0.694 * shape + 0.021 * cos(5.18 * u + 11 * v + i)
          const q = maple
            ? mid
                .clone()
                .addScaledVector(stem, dv * 1.166)
                .addScaledVector(pitchAxis, du * 1.324)
            : normal.clone().multiplyScalar(arc).addScaledVector(right, du).addScaledVector(up, dv)
          if (maple) q.y += 0.046 - (du * du + dv * dv) * 0.552 + 0.017 * cos(11 * u + 7 * v)
          q.y -= 0.036 * sin(u * PI) * sin(v * PI)
          const m = maple
            ? rollAxis.clone().addScaledVector(q, 0.41).addScaledVector(normal, 0.238).normalize()
            : normal.clone().multiplyScalar(0.69).add(q).addScaledVector(up, 0.17).normalize()
          points.push(q.x, q.y * (maple ? 0.653 : 1), q.z)
          normals.push(m.x, m.y, m.z)
          tints.push(hue.r * weight, hue.g * weight, hue.b * weight)
          uv.push((tile % 2) * 0.5 + 0.013 + u * 0.474, (tile < 2 ? 0.5 : 0) + 0.013 + v * 0.474)
          if (k < rows && j < rows) {
            const idx = seed + j * (rows + 1) + k
            indices.push(idx, idx + 1, idx + rows + 1, idx + rows + 1, idx + 1, idx + rows + 2)
          }
        }
    }
    const geo = new T.BufferGeometry()
    geo.setIndex(indices)
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    if (!light) distant(geo, sprays(style, full, true), sprays(style, false, true), true)
    return geo
  })
}
export function leaves(autumn) {
  return asset('wind-in-branches/' + autumn, () => {
    const mat = new T.MeshStandardMaterial({
      roughness: 0.837,
      vertexColors: true,
      map: tex('orchard'),
      alphaTest: 0.571,
      side: T.DoubleSide,
      shadowSide: T.FrontSide,
    })
    mat.customProgramCacheKey = () => (autumn ? 'copper-leaves' : 'summer-leaves')
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.elapsed = clock
      shader.vertexShader =
        'uniform float elapsed;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          #ifdef USE_INSTANCING
            vec3 centre=instanceMatrix[3].xyz;
            vec3 breeze=centre+position;
            float a=elapsed*1.27+breeze.x*2.73+breeze.z*3.726;
            float b=elapsed*1.92+position.y*4.876+centre.z*2.77;
            transformed.x+=.0147*sin(a)+.008*sin(b);
            transformed.z+=.0089*cos(a*.74+b*1.24);
            transformed.y+=.007*sin(a*1.176-b*.54);
          #endif
          #include <project_vertex>`,
        )
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <alphatest_fragment>',
          `
             diffuseColor.a*=smoothstep(1.998,3.859,vViewPosition.z);
             #include <alphatest_fragment>`,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `
             #include <normal_fragment_begin>
             normal=normalize(normal+vec3(0.,.39,.12));`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
             #include <emissivemap_fragment>
             totalEmissiveRadiance+=diffuseColor.rgb*${autumn ? 'vec3(.541,.33,.173)' : 'vec3(.118,.089,.073)'};`,
        )
    }
    return mat
  })
}
export function foliage(b, tile, x, y, z, w, h, d, yaw = 0, detail = true, c = 0xffffff) {
  b.put(sprays(tile, detail), c, x, y, z, w, h, d, yaw, leaves(tile === 2), false)
}
