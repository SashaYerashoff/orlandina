import * as T from 'three'
import { asset, Craft, halo, TAU } from '../art/craft.js'
import { color, group, lerp, mesh, patch, sat, smooth, standard, vec } from '../art/shape.js'
import { turnCount } from '../play/spool.js'
const { sin, cos, hypot, PI, max, min, abs, pow } = Math

export const linen = 0xffe6bd
const selvedge = 0xd4a974
export function weave() {
  return asset('Royal linen', () => {
    const mat = standard(0xffffff, { vertexColors: true, side: T.DoubleSide, roughness: 0.932 })
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec2 yarn;\n' +
        shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n yarn=uv;')
      shader.fragmentShader =
        'varying vec2 yarn;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          vec2 n = yarn*vec2(16.0,198.0);
          vec2 sh = 1.-smoothstep(vec2(.23),vec2(.65),fwidth(n));
          float edge=min(yarn.x,1.-yarn.x);
          float strands=.077*sin(n.x*6.28318+sin(n.y*.28)*.36)*sh.x+
              .059*sin(6.28318*n.y)*sh.y+.021*sin(n.y*.27+n.x);
          float seam=1.-smoothstep(.005,.011,abs(edge-.057));
          diffuseColor.rgb*=1.+strands-.16*seam;
       `,
        )
    }
    mat.customProgramCacheKey = () => 'woven pharaoh/2'
    return mat
  })
}
const dark = color(selvedge),
  bright = color(0xffefda)
function fibres(u, v, k = 0) {
  const a = abs(2 * u - 1)
  const b = 0.854 - 0.511 * pow(a, 6) + 0.06 * sin(17 * v + k)
  return dark
    .clone()
    .lerp(bright, b)
    .multiplyScalar(1 - 0.17 * pow(a, 8))
}

// The linen is a shallow convex tape. Each turn overlaps the preceding
// edge and projects slightly farther than the layer underneath it.
export function strip(n, sample, k = 0) {
  return patch(10, n, (u, v) => {
    const a = sample(u, v)
    return [a[0], a[1], a[2], fibres(u, v, k)]
  })
}
export function winding(parent, n, fn, k) {
  const g = strip(n, fn, k)
  return mesh(parent, g, weave())
}
export function swathe(parent, x, y, z, w, h, d, turns, tilt = 0, offset = 0.13) {
  return winding(parent, Math.ceil(32 * turns), (u, v) => {
    const a = TAU * turns * v
    const width = h / (turns + 1)
    const b = y + h * (v - 0.5) + width * (u - v) * 1.18
    const r = 1 + 0.029 * sin(u * PI) + 0.013 * sin(a * 2.117)
    return [x + sin(a) * w * r, b + tilt * cos(a + offset), z + cos(a) * d * r]
  })
}

const widths = [0.34, 0.411, 0.421],
  depths = [0.28, 0.315, 0.327],
  heights = [0.535, 0.724, 0.915]
export function loop(k, u, v) {
  const s = k === 1 ? -1 : 1
  const a = 0.748 * s + v * TAU * turnCount * s
  const y = heights[k] + 0.234 * (u - 0.5) + 0.058 * (v - 0.5) + 0.026 * sin(a * 1.93 + k)
  const r =
    0.009 * sin(u * PI) + 0.048 * sin(PI * y - 0.434) + 0.006 * cos(4 * a) - 0.017 - 0.017 * v + 0.009 * k
  return [(widths[k] + r) * sin(a), y, (depths[k] + r) * cos(a)]
}
function layer(parent, k) {
  const n = 132
  const cloth = winding(parent, n, (u, v) => loop(k, u, v), k)
  let last = -1
  // Slide the first visible cross-section along the continuous helix.
  // Full, unpeeled rows do not need to be updated every frame.
  return (hp, rope) => {
    const peel = hp === k + 1 && rope ? rope.turn : hp > k ? 0 : 1
    cloth.visible = peel < 0.999
    if (!cloth.visible || peel === last) return
    const g = cloth.geometry
    const pos = g.attributes.position
    const start = Math.floor(peel * n)
    if (last >= 0) {
      const old = Math.floor(last * n)
      for (let j = 0; j <= 10; j++) pos.setXYZ(old * 11 + j, ...loop(k, j / 10, old / n))
    }
    for (let j = 0; j <= 10; j++) pos.setXYZ(start * 11 + j, ...loop(k, j / 10, peel))
    pos.needsUpdate = true
    g.setDrawRange(start * 60, (n - start) * 60)
    last = peel
  }
}
export function wrappings(parent) {
  const layers = widths.map((_, k) => layer(parent, k))
  return (b) => {
    for (const update of layers) update(b.hp, b.rope)
  }
}
const pale = 0xffdd9d,
  brass = 0xffb634,
  glass = 0x1ac4c3
function clasp(parent) {
  const b = new Craft(parent)
  b.put('ring', brass, 0, 0.03, 0, 0.349, 0.357, 0.511, 0, 'foil')
  b.put('ring', pale, 0, 0.028, 0.017, 0.302, 0.309, 0.46, 0, 'foil')
  for (const s of [-1, 1]) {
    b.ball(brass, s * 0.119, 0.111, 0.006, 0.097, 0.083, 0.086, 0, 'foil')
    b.ball(glass, s * 0.119, 0.111, 0.034, 0.057, 0.063, 0.071, 0, 'glaze')
  }
  b.box(brass, 0, 0.183, 0, 0.223, 0.118, 0.089, 0, 'foil', 'cushion')
  b.box(glass, 0, 0.181, 0.036, 0.161, 0.071, 0.061, 0, 'glaze', 'cushion')
  return b.bake()
}

export function bitePoint(cat, out = vec()) {
  const { node, grip } = cat.face
  return node.localToWorld(out.copy(grip))
}
const n = 68
export function liveStrip(scene, torso) {
  const g = strip(n, () => [0, 0, 0])
  const cloth = mesh(scene, g, weave())
  cloth.frustumCulled = false
  const border = halo(scene, 0, 0, 0, 0xffdb4d, 1.321, 0.529)
  const tip = clasp(scene)
  const a = vec(),
    c = vec(),
    jaw = vec(),
    pt = vec(),
    w = vec(),
    tangent = vec(),
    across = vec(),
    up = vec(0, 1, 0)
  const rows = Array.from({ length: n + 1 }, () => vec())
  const rec = { cloth, tip, start: a, end: c, mouth: jaw, update }
  function update(b, t, p, cat) {
    const r = b.rope
    const held = r?.held
    const released = r?.until >= 0.727
    const visible = !!r && (r.until ?? 0) < 0.967
    cloth.visible = visible
    tip.visible = border.visible = visible && !held && !released
    if (!visible) return
    const fade = 1 - smooth((r.until - 0.742) / 0.226 || 0)
    const taut = held ? r.tension : 0
    const opening = smooth(r.age / 0.219)
    const close = smooth(r.age / 0.117)
    const direction = r.side
    const join = loop(b.hp - 1, 0.5, r.turn)
    torso.localToWorld(a.fromArray(join))
    if (held || released) {
      if (cat) bitePoint(cat, jaw)
      else jaw.set(p.x - 0.747 * sin(p.yaw), p.y + 0.851, p.z - 0.747 * cos(p.yaw))
      c.set(r.catchX, b.base + 0.32, r.catchZ).lerp(jaw, close)
    } else c.set(r.x, b.base + 0.439 + 0.077 * sin(4 * t), r.z).lerp(a, 1 - opening)
    const length = hypot(a.x - c.x, a.z - c.z)
    const dx = (c.x - a.x) / max(0.002, length),
      dz = (c.z - a.z) / max(0.002, length)
    const loose = held ? 0.139 + 0.872 * (1 - taut) : 0.616
    const run = r.until ?? 0
    const sail = sin(PI * run) ** 2
    for (let j = 0; j <= n; j++) {
      const v = j / n,
        q = sin(v * PI)
      const row = rows[j].lerpVectors(a, c, v)
      const s = (1 - v) ** 3 * min(1, length / 0.464)
      const flank =
        direction * (0.376 * loose * sin(7 * v - t * 4.11) * q + 0.79 * sail * q * sin(12 * v - 12 * run))
      const hinge = sin(min(1, v * 3.79) * PI) * s
      row.x += dz * flank + hinge * sin(b.yaw + 1.273 * direction) * 0.494
      row.z -= dx * flank - hinge * cos(b.yaw + 1.273 * direction) * 0.494
      const drape =
        0.133 * (1 - taut) * sin(11 * v - t * 4.31) - loose + 0.668 * sail * sin(v * 10 - t * 18.116)
      row.y = max(b.base + 0.104, row.y + q * drape)
      if (released) {
        const f = 1 - fade
        row.y += 0.871 * f * v
        row.x += dz * direction * f * v * 1.43
        row.z -= dx * direction * f * v * 1.43
      }
    }
    // Keep GPU vertices near the origin even after a long journey downriver.
    cloth.position.z = b.arena.z
    const pos = g.attributes.position
    for (let j = 0; j <= n; j++) {
      const v = j / n
      tangent.subVectors(rows[min(n, j + 1)], rows[max(0, j - 1)]).normalize()
      across.crossVectors(tangent, up).normalize()
      const angle =
        0.414 * sin(t * 5 + v * 8) + sail * 1.68 * sin(6 * v + run * 5) + 0.716 * (1 - smooth(v / 0.374))
      const roll = angle * (1 - (held ? smooth((v - 0.67) / 0.33) : 0))
      w.copy(across).applyAxisAngle(tangent, roll)
      const width =
        0.301 *
        fade *
        (held ? 1 - 0.899 * smooth((v - 0.732) / 0.258) : 1 - 0.414 * smooth((v - 0.712) / 0.288))
      for (let k = 0; k <= 10; k++) {
        pt.copy(rows[j]).addScaledVector(w, width * (k / 10 - 0.5))
        pt.y += 0.012 * sin((k / 10) * PI) * sin(v * PI)
        pos.setXYZ(11 * j + k, pt.x, pt.y, pt.z - cloth.position.z)
      }
    }
    pos.needsUpdate = true
    g.computeVertexNormals()
    if (tip.visible) {
      tip.position.copy(c)
      tip.position.y -= 0.162
      tip.rotation.y = sin(t * 3) * 0.361
      border.position.copy(c)
    }
  }
  return rec
}
