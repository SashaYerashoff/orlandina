import * as T from 'three'
import { color, group, joinSeam, lerp, mesh, patch, sat, smooth, table, vec } from '../art/shape.js'
import { skinTone } from './skin.js'
import { peach } from './peach.js'
import { scalp } from './sphynx.js'
import { portraitDetail, reducedPatch } from './detail.js'

const { PI, sin, cos, max, sqrt, exp } = Math
const TAU = 2 * PI
const sq = (x) => x * x,
  bell = (x) => exp(-x * x),
  wide = (x) => exp(-sq(x * x))
const n = 72,
  m = 56
const pivot = vec(0.257, 0.207, 0.022)
const edge = color(skinTone),
  warm = color(0xffc7aa),
  rose = color(0xffad81),
  crimson = color(0x975151),
  walnut = color(0x71473e),
  depth = color(0x531818)

// Cross sections along a diagonal from the temporal lobe to the ear tip.
// Each traces the helix, the cartilage inside it and the convex back.
const section = [
  // distance, lateral bias, half width, depth of ridge, inclination, hollow, thickness
  [0.356, 0.172, 0.181, -0.082, 0.041, 0.189, 0.067],
  [0.471, 0.168, 0.192, -0.091, 0.056, 0.191, 0.057],
  [0.58, 0.155, 0.202, -0.094, 0.079, 0.186, 0.049],
  [0.754, 0.123, 0.181, -0.069, 0.071, 0.156, 0.036],
  [0.884, 0.098, 0.141, -0.043, 0.051, 0.126, 0.024],
  [0.978, 0.082, 0.093, -0.018, 0.038, 0.071, 0.018],
  [1.035, 0.081, 0.056, 0.002, 0.021, 0.023, 0.013],
  [1.049, 0.083, 0.031, 0.009, 0.012, 0.009, 0.008],
  [1.057, 0.084, 0, 0.013, 0, 0, 0],
]
function sectionAt(l) {
  const out = [1, 2, 3, 4, 5, 6].map((k) => table(section, l, k))
  const radius = sqrt(max(0, (1.057 - l) / 0.027))
  const cap = smooth((l - 0.986) / 0.052)
  out[1] = lerp(out[1], 0.061 * radius, cap)
  out[5] = lerp(out[5], 0.015 * radius, cap)
  return out
}
function channel(a, l, section) {
  const [shift, w, rim, tilt, bowl, thick] = section
  const k = -cos(a),
    q = sin(a)
  const root = smooth((0.827 - l) / 0.323)
  const notch = bell((l - 0.657 + 0.007 * q) / 0.019) * smooth((k - 0.787) / 0.168)
  const stem = l - 0.502
  const side = shift - 0.166 + w * (k + 0.117 * q * q * root) - 0.009 * notch
  const x = 0.318 + 0.468 * stem + 0.802 * side + 0.011 * smooth((l - 0.824) / 0.245)
  const y =
    0.312 +
    0.671 * stem -
    (0.174 + 0.101 * smooth(stem / 0.138)) * side +
    0.009 * bell((l - 0.566) / 0.073) * smooth(k / 0.611)
  const inner = smooth(q / 0.407)
  const helix = bell((q - 0.179) / 0.22)
  const basin = bell((l - 0.51) / 0.114) * bell((k - 0.176) / 0.414)
  const foot = wide((l - 0.492) / 0.178)
  const arc = k + 0.743 - 0.164 * (l - 0.469) - 0.085 * sin((l - 0.482) * 16)
  const anti = bell(arc / 0.117) * wide((l - 0.55) / 0.195)
  const hollow = bell((arc - 0.186) / 0.17) * wide((l - 0.541) / 0.227)
  const flap = k - 0.66 - 0.381 * (l - 0.512) + 0.077 * sin((l - 0.498) * 22)
  const lower = foot * bell(flap / 0.222)
  const low = foot * bell((flap + 0.24) / 0.116)
  const tragus = l - 0.514 + 0.039 * sin(k * 3.59) + 0.033 * k * k
  const arcus = bell(tragus / 0.028) * wide((k - 0.083) / 0.552)
  const wave = sin(64 * l + 4.1 * k + sin(k * 5) + 0.231 * sin(k * 7.7)) * bell((l - 0.473) / 0.136)
  const length = smooth((1.054 - l) / 0.077)
  const roll = bell(q / 0.43)
  const step = bell((q - 0.574) / 0.118)
  const upper = smooth((-k - 0.314) / 0.573) * smooth((0.987 - l) / 0.272)
  const rimWidth = 0.065 * roll * (1 - 0.357 * k) * smooth((1.057 - l) / 0.153)
  const membrane = thick + 0.064 * bowl
  let z =
    0.057 +
    0.125 * stem +
    rim +
    0.898 * tilt * k +
    bowl * q * q * (0.851 - 0.269 * root * inner) -
    q * (membrane + rimWidth * length)
  z += length * (0.011 * step - 0.017 * helix + 0.0021 * wave) * inner
  z += upper * (0.014 * step - 0.011 * bell((q - 0.362) / 0.174))
  z += 0.009 * notch
  z += inner * (-0.022 * anti + 0.011 * hollow - 0.051 * lower + 0.008 * low - 0.036 * arcus + 0.027 * basin)
  const pocket = bell((k - 0.89 + 0.067 * sin(39 * l)) / 0.125) * bell((l - 0.659) / 0.021) + notch * 0.784
  z += 0.006 * pocket * inner
  z += 0.006 * wave * (1 - inner)
  // Rolled leading edge, and the short broken ridge in front of the ear canal.
  const ledge = bell((q - 0.272) / 0.166) * smooth((1.057 - l) / 0.098)
  const cut = bell((l - 0.531 - 0.064 * k + 0.027 * sin(6.6 * k)) / 0.029) * wide((k - 0.09) / 0.515) * inner
  const lip = bell((l - 0.563 - 0.039 * k + 0.014 * sin(7 * k)) / 0.021) * wide((k - 0.134) / 0.51) * inner
  z += 0.021 * cut - 0.031 * lip - 0.014 * ledge
  const c = edge.clone().lerp(warm, 0.762 * helix)
  c.lerp(crimson, 0.947 * smooth((q - 0.153) / 0.382))
  c.lerp(rose, 0.739 * smooth((q - 0.537) / 0.427))
  c.lerp(depth, inner * sat(1.649 * basin + 0.766 * low + 0.58 * hollow + 0.881 * pocket))
  c.lerp(warm, inner * sat(0.346 * anti + 0.667 * lower + 0.652 * arcus))
  c.lerp(edge, smooth(-k / 0.7) * bell((q - 0.263) / 0.222))
  c.lerp(warm, upper * bell((q - 0.346) / 0.135) * 0.718)
  c.multiplyScalar(1 - 0.061 * foot * (wave + 1) * (1 - inner))
  const band = 0.611 * smooth((l - 0.701) / 0.34) + 0.323 * smooth((0.381 - q) / 0.541)
  c.lerp(walnut, band)
  c.multiplyScalar(1 - 0.68 * inner * basin)
  c.lerp(depth, 0.953 * cut)
  c.lerp(warm, 0.578 * lip + 0.193 * ledge)
  c.multiplyScalar(1 - 0.42 * cut - 0.098 * anti)
  return [x, y, z, c]
}

const boundary = 0.3125,
  anchor = 0.502
const startSection = sectionAt(anchor),
  nextSection = sectionAt(anchor + 0.008)
function ellipse(a, r) {
  const b = cos(a),
    c = sin(a)
  const cs = -0.057 + r * (0.442 * c + 0.292 * b * b + 0.161 * b)
  return scalp(cs, 0.211 + 0.133 * b * r)
}
const dl = ((1.057 - anchor) / (1 - boundary)) * PI * 0.5
function root(a, u, v) {
  const k = sin(a)
  const [x, y, z, c] = ellipse(a, 1)
  const end = channel(a, anchor, startSection)
  const start = ellipse(a, 0.968)
  const next = channel(a, anchor + 0.008, nextSection)
  const t = v / boundary
  const p = [x, y, z]
  const crown = smooth((cos(a) - 0.039) / 0.901)
  const fall = (sq(1 - t) * t * (0.613 - 0.557 * crown)) / 0.032
  const rise = (sq(t) * (1 - t) * dl * boundary * (0.588 - 0.422 * crown)) / 0.008
  for (let j = 0; j < 3; j++)
    p[j] = lerp(p[j], end[j], smooth(t)) - fall * (p[j] - start[j]) - rise * (next[j] - end[j])
  const high = smooth((cos(a) - 0.11) / 0.602)
  const fold = sin(12.1 * t + 1.611 * cos(a) * sin(a * 2) + 0.741 * k)
  p[0] +=
    ((0.005 * fold + 0.016) * (1 - 1.053 * crown) + 0.021 * wide((u - 0.247) / 0.116)) * sq(sin(PI * t)) +
    0.0078 * bell((t - 0.237) / 0.212) * smooth(t / 0.196) -
    0.0033 * (1 - smooth(t / 0.456))
  p[0] += 0.0117 * bell((t - 0.302) / 0.236) * smooth(t / 0.164) * wide((u - 0.188) / 0.064)
  p[1] += (0.009 * crown - 0.015 * smooth((-cos(a) - 0.33) / 0.493)) * sq(sin(t * PI))
  const merge = smooth((-k - 0.039) / 0.434) * smooth((cos(a) + 0.11) / 0.658)
  p[0] += 0.008 * merge * sq(sin(PI * t))
  p[1] += 0.008 * merge * sq(sin(PI * t))
  p[2] += 0.017 * merge * sq(sin(PI * t))
  c.lerp(end[3], smooth(t))
  const bank = smooth((t - 0.118) / 0.428)
  c.lerp(rose, bank * 0.713 * k * k * sq(sin(t * PI)) * smooth(k / 0.422))
  c.lerp(crimson, bank * 0.693 * sq(sin(t * PI)) * wide((u - 0.247) / 0.116))
  c.multiplyScalar(1 - 0.084 * bank * (1 - fold) * sq(sin(t * PI)))
  // Short, oblique fan of folds where the ear rolls down onto the temple.
  const rake = t + 0.103 * sin(a * 2 + 0.37) + 0.144 * sq(k)
  const near = smooth((cos(a) - 0.107) / 0.639)
  const behind = smooth(-k / 0.566)
  const lower = smooth((-cos(a) - 0.29) / 0.477)
  const open = smooth((t - 0.074) / 0.181) * (1 - smooth((t - 0.808) / 0.172))
  const top =
    bell((rake - 0.371) / 0.066) +
    0.847 * bell((rake - 0.609 - 0.051 * k) / 0.071) +
    0.863 * bell((rake - 0.825 + 0.037 * k) / 0.069)
  const back =
    bell((t - 0.319 - 0.078 * sin(a * 3)) / 0.064) + 0.762 * bell((t - 0.531 - 0.053 * sin(a * 2)) / 0.072)
  const foot = bell((rake - 0.513) / 0.092) + 0.56 * bell((rake - 0.278 + 0.13 * k) / 0.076)
  const ripple = open * (top * near + 0.789 * foot * lower + 0.731 * back * behind * (1 - near))
  p[0] += (0.0056 * near - 0.0021) * ripple
  p[1] -= 0.0057 * cos(a) * ripple * (1 - high)
  p[2] += 0.007 * k * ripple * (1 - high)
  c.multiplyScalar(1 - 0.189 * ripple)
  return [...p, c]
}
// Euler angles, fold-back flag, optional offset of the swivel axis.
const targets = [
  [0.105, 0.117, -0.095, 0],
  [0.011, 0.568, -0.032, 0, 0.084],
  [0.421, 0.011, -1.121, 1],
]
function blendAtRoot(geo) {
  const normals = geo.attributes.normal
  const surface = vec(),
    around = vec(),
    toPatch = vec()
  for (let i = 0; i <= n; i++) {
    const a = (TAU * i) / n
    const p = ellipse(a, 1)
    around.fromArray(ellipse(a + 0.001, 1)).sub(surface.fromArray(p))
    toPatch.fromArray(ellipse(a, 0.999)).sub(surface)
    const d = toPatch.cross(around).normalize()
    for (let j = 0; j <= 10; j++) {
      const k = j * (n + 1) + i
      surface
        .fromBufferAttribute(normals, k)
        .lerp(d, 1 - smooth((j - 1) / 8.6))
        .normalize()
      normals.setXYZ(k, surface.x, surface.y, surface.z)
    }
  }
}
function shell() {
  let l, shape
  const ear = patch(
    n,
    m,
    (u, v) => {
      if (v >= boundary && u === 0) {
        l = lerp(anchor, 1.057, sin(((v - boundary) / (1 - boundary)) * PI * 0.5))
        shape = sectionAt(l)
      }
      const a = TAU * u
      const [x, y, z, c] = v < boundary ? root(a, u, v) : channel(a, l, shape)
      const soft = bell((u - 0.136) / 0.064) * wide((v - 0.187) / 0.113)
      const helix =
        smooth((v - 0.067) / 0.284) * smooth((0.473 - v) / 0.135) * smooth((cos(a) - 0.24) / 0.562)
      const rear = bell((u - 0.881) / 0.049) * wide((v - 0.288) / 0.081)
      return [
        x - pivot.x + 0.023 * soft + 0.011 * rear + 0.008 * helix,
        y - pivot.y + 0.009 * soft + 0.007 * rear + 0.037 * helix,
        z - pivot.z - 0.009 * soft,
        c,
      ]
    },
    true,
    true,
  )
  blendAtRoot(ear)
  const { uv } = ear.attributes
  for (let i = 0; i < uv.count; i++) uv.setX(i, sin(TAU * uv.getX(i)))
  ear.morphAttributes.position = []
  ear.morphAttributes.normal = []
  const q = new T.Quaternion(),
    identity = new T.Quaternion()
  const p = vec(),
    rot = new T.Quaternion()
  for (const [x, y, z, back, axis = 0] of targets) {
    const pos = ear.attributes.position.clone()
    q.setFromEuler(new T.Euler(x, y, z))
    let step = -1
    for (let i = 0; i < pos.count; i++) {
      const v = uv.getY(i)
      const tip = smooth((v - 0.401) / 0.598)
      if (v !== step) {
        rot.slerpQuaternions(identity, q, smooth((v - 0.027) / (back ? 0.349 : 0.292)))
        step = v
      }
      p.fromBufferAttribute(pos, i)
      p.y -= back * tip * 0.047
      p.z += back * tip * 0.138
      const swivel = axis * smooth(v / 0.331)
      p.x -= swivel
      p.applyQuaternion(rot)
      p.x += swivel
      if (back) {
        // Flatten and taper the pinna without rotating its attachment.
        const stem = smooth(v / 0.278)
        p.y *= 1 - 0.308 * stem - 0.343 * tip
        p.y +=
          0.016 * tip + 0.024 * bell((v - 0.311) / 0.156) * stem - 0.011 * bell((v - 0.21) / 0.091) * stem
        p.x +=
          0.048 * bell((v - 0.294) / 0.31) * stem -
          0.096 * smooth((v - 0.279) / 0.491) +
          0.046 * smooth((v - 0.684) / 0.336)
      }
      pos.setXYZ(i, p.x, p.y, p.z)
    }
    const morph = new T.BufferGeometry()
    morph.setIndex(ear.index)
    morph.setAttribute('position', pos)
    morph.computeVertexNormals()
    joinSeam(morph, n, m)
    blendAtRoot(morph)
    ear.morphAttributes.position.push(pos)
    ear.morphAttributes.normal.push(morph.attributes.normal)
  }
  return ear
}
export function makeEars(parent) {
  const skin = peach('ear')
  skin.side = T.DoubleSide
  // The helix is a closed shell. Shadow from its back, so the shared
  // skin at the temple doesn't get a second speckled contact shadow.
  skin.shadowSide = T.BackSide
  const ear = shell()
  const ears = [-1, 1].map((s) => {
    const node = group(parent, s * pivot.x, pivot.y, pivot.z)
    node.scale.x = s
    const auricle = mesh(node, ear, skin)
    auricle.receiveShadow = false
    auricle.name = 'Orlandina.pinna.' + (s === 1 ? 'L' : 'R')
    return node
  })
  portraitDetail(
    ears.map((node) => node.children[0]),
    reducedPatch(n, m),
  )
  return ears
}

export function tipEar(node, s, t, alert, focus, earBack) {
  const flick = sin(7.82 * t + s * 1.713) * max(0, sin(t * 1.57 + s * 2.174)) ** 26
  const swivel = sin(2.773 * t + s * 0.804) * 0.018
  const w = node.children[0].morphTargetInfluences
  w[0] = (0.122 + 0.611 * (alert - 0.33) + 0.862 * flick) * (1 - earBack)
  w[1] = (0.041 + s * focus * 0.679 + swivel * 5 + 0.167 * flick) * (1 - earBack)
  w[2] = earBack
}
