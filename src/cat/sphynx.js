// The front of the head faces -Z. These are local coordinates in the
// skull frame. The chin at rest, bite and tip of the nose have to agree
// with grooming, carrying a thread and resting on the ground.
import { BufferAttribute, BufferGeometry } from 'three'
import { color, smooth, table, lerp, vec, joinSeam } from '../art/shape.js'
import { neckNormals, skinTone } from './skin.js'

const { abs, exp, sin, cos, sqrt, PI } = Math
const sq = (x) => x * x
const bell = (x) => exp(-x * x)
const wide = (x) => exp(-sq(x * x))
const profile = [
  // height, width to one cheek, sagittal front before detail, occiput
  [-0.316, 0.002, -0.339, -0.337],
  [-0.308, 0.068, -0.389, -0.224],
  [-0.291, 0.11, -0.428, -0.067],
  [-0.269, 0.143, -0.437, 0.064],
  [-0.232, 0.188, -0.431, 0.144],
  [-0.193, 0.246, -0.408, 0.208],
  [-0.143, 0.283, -0.373, 0.258],
  [-0.085, 0.322, -0.34, 0.302],
  [-0.024, 0.356, -0.316, 0.346],
  [0.032, 0.367, -0.307, 0.3585],
  [0.09, 0.366, -0.301, 0.35],
  [0.151, 0.355, -0.301, 0.34],
  [0.214, 0.334, -0.291, 0.315],
  [0.268, 0.308, -0.266, 0.288],
  [0.318, 0.239, -0.207, 0.235],
  [0.354, 0.162, -0.134, 0.164],
  [0.376, 0.074, -0.056, 0.089],
  [0.382, 0.002, 0.014, 0.017],
]

// A limbal cap tipped slightly outwards. The sculpt, lids and both optical
// layers use this one surface, including during a blink.
export const lens = {
  x: 0.206,
  y: 0.054,
  z: -0.317,
  slopeX: 0.685,
  slopeY: -0.023,
  radius: 0.194,
  stretchSq: 1.28,
}
export function cornea(x, y) {
  const u = x - lens.x,
    v = y - lens.y
  const r2 = (lens.stretchSq * sq(u) + sq(v)) / sq(lens.radius)
  return lens.z + lens.slopeX * u + lens.slopeY * v + lens.radius * (1 - sqrt(Math.max(0.044, 1 - r2)))
}

function plane(x, y) {
  // The nasal plane, from the shallow stop to the leather of the nose.
  const taper = 0.075 + 0.076 * smooth((y + 0.191) / 0.329)
  const bridge =
    (0.076 + 0.047 * smooth((0.093 - y) / 0.212)) *
    Math.exp(-sq(x / taper) * (0.45 + 0.55 * sq(x / taper))) *
    smooth((0.289 - y) / 0.148) *
    smooth((y + 0.268) / 0.108)
  const pad = 0.031 * bell((x - 0.107) / 0.063) * bell((y + 0.177) / 0.085)
  const cheek = 0.038 * bell((x - 0.24) / 0.138) * bell((y + 0.021 - 0.178 * (x - 0.222)) / 0.082)
  const brow = 0.024 * bell((x - 0.19) / 0.142) * bell((y - 0.183 - 0.068 * (x - 0.22)) / 0.085)
  const chin = 0.035 * bell((y + 0.28) / 0.026) * bell(x / 0.094)
  return -bridge - pad - cheek - brow - chin
}

// Work in signed distance from a crease. Each fold casts a narrow soft
// shadow on one side and rolls into a broader plane on the other.
function roll(d, w) {
  const k = d / w
  return 0.69 * bell(k * 0.96) - 0.82 * bell((k - 1.6) * 0.624) - 0.265 * bell((k + 1.49) * 0.839)
}
function expression(x, y) {
  // Parallel central pleats fork and splay towards the ear roots.
  const center = x - 0.007 - 0.04 * sq(y - 0.22) + 0.0021 * sin(47 * y)
  const inner = x - 0.032 - 0.109 * (y - 0.132) - 0.115 * sq(y - 0.18) + 0.0023 * sin(38 * y)
  const curve = x - 0.067 - 0.172 * (y - 0.184) - 0.162 * sq(y - 0.19) + 0.0035 * sin(37 * y)
  const bend = 0.033 * sin((x - 0.061) * 12.7) + 0.019 * smooth((x - 0.086) / 0.111)
  const arc = y + 0.131 * (x - 0.1) - 0.232 + bend + 0.004 * sin(39 * x)
  const nose = bell((y - 0.188) / 0.127)
  const fan = smooth((x - 0.062) / 0.065) * wide((x - 0.094) / 0.148)
  const side = wide((x - 0.227) / 0.133)
  const hollow = y + 0.002 - 0.257 * (x - 0.149) - 2.46 * sq(x - 0.138)
  const fold = y + 0.128 + 0.259 * (x - 0.201) - 1.21 * sq(x - 0.213)
  const corner = y + 0.173 + 0.39 * (x - 0.182) - 2.46 * sq(x - 0.182)
  return (
    0.0079 * roll(center, 0.0061) * nose +
    0.0212 * roll(inner, 0.0082) * nose * smooth(x / 0.021) +
    0.0184 * roll(curve, 0.0087) * bell((y - 0.207) / 0.108) * smooth(x / 0.036) +
    fan *
      (0.0116 * roll(arc, 0.011) +
        0.0132 * roll(arc - 0.034, 0.0101) +
        0.0129 * roll(arc - 0.069, 0.0106) +
        0.012 * roll(arc - 0.106, 0.012)) +
    side * (0.0051 * roll(hollow, 0.014) + 0.0053 * roll(hollow + 0.036, 0.013)) +
    wide((x - 0.215) / 0.116) * (0.0158 * roll(fold, 0.0118) + 0.013 * roll(corner, 0.0111))
  )
}

// The same three displacement fields drive the brow and the outer
// banks of the eyelids. A closure, an alert look and a snarl each pull
// in a different direction. The optical surface remains still.
export function muscles(x, y) {
  x = abs(x)
  const weight = smooth((0.378 - x) / 0.091) * smooth((0.348 - y) / 0.071) * smooth((y + 0.178) / 0.075)
  if (!weight) return [0, 0, 0]
  const nose = y - 0.031 + 0.142 * x + 0.017 * sin(28 * x)
  const nasal = wide(x / 0.082)
  const brow = wide((x - 0.153) / 0.197) * smooth((y - 0.062) / 0.105)
  const orbit = bell((x - 0.193) / 0.151) * bell((y - 0.152) / 0.076)
  const frown = bell((x - 0.088) / 0.096) * bell((y - 0.111) / 0.073)
  const cheek = y + 0.098 - 0.17 * (x - 0.188) - 0.948 * sq(x - 0.163)
  const arch = wide((x - 0.219) / 0.127)
  const base = expression(x, y)
  const lift =
    (expression(x, y - 0.028) * 0.819 - base) * brow -
    0.0084 * orbit -
    0.013 * bell((y - 0.244) / 0.108) * bell((x - 0.195) / 0.149)
  const sigh =
    -0.019 * arch * bell(cheek / 0.053) +
    0.013 * arch * roll(cheek + 0.038, 0.011) +
    0.009 * roll(y + 0.142 - 0.187 * x, 0.013) * bell((x - 0.214) / 0.156) -
    0.297 * base * brow
  const gather =
    -0.028 * frown -
    0.013 * wide(x / 0.107) * bell(nose / 0.124) +
    nasal *
      (0.007 * roll(nose - 0.053, 0.014) +
        0.009 * roll(nose + 0.008, 0.014) +
        0.006 * roll(nose + 0.059, 0.013)) +
    0.014 *
      roll(x - 0.048 - 0.558 * (y - 0.132) - 0.913 * sq(y - 0.131), 0.012) *
      bell((y - 0.176) / 0.079) *
      smooth(x / 0.043) +
    brow * (0.654 * expression(x, y + 0.018) - 0.584 * base) +
    0.013 * arch * roll(cheek + 0.023, 0.014) +
    0.014 * roll(y + 0.137 - 0.33 * (x - 0.156), 0.014) * wide((x - 0.174) / 0.147)
  return [lift * weight, sigh * weight, gather * weight]
}
const mouthCenter = 0.4989585774363178
// The central bridge runs straight out from the forehead, with a slight
// convex rise above the nose. The leather is flush with that line.
const bridgeKnots = [
  [-0.271, -0.476],
  [-0.249, -mouthCenter],
  [-0.222, -0.516],
  [-0.186, -0.535],
  [-0.163, -0.539],
  [-0.139, -0.532],
  [-0.091, -0.51],
  [-0.026, -0.48],
  [0.041, -0.442],
  [0.102, -0.403],
  [0.187, -0.352],
  [0.254, -0.282],
  [0.305, -0.225],
]
function ridge(y) {
  return table(bridgeKnots, y, 1)
}
function relief(x, y) {
  const z = plane(x, y)
  return y < -0.223 ? z : z + expression(x, y) * smooth((y + 0.223) / 0.034)
}
function form(x, y, cs, front, back) {
  const regular = lerp(back, front, (cs + 1) * 0.5)
  if (cs <= 0) return regular
  x = abs(x)
  let z = regular + relief(x, y) * smooth(cs / 0.421)
  if (y < -0.067 && x < 0.229) {
    // Slim pads follow the maxilla, with a gentle break behind them.
    const radial = sq((x - 0.057) / 0.093) + sq((y + 0.208 - 0.22 * (x - 0.077)) / 0.076)
    const pad = -0.496 + 0.051 * radial + 0.017 * sq(radial)
    const union = Math.min(z, pad) - sq(Math.max(0.032 - abs(z - pad), 0)) / (4 * 0.032)
    z = lerp(z, union, smooth(cs / 0.589) * smooth((0.195 - x) / 0.062))
    z += 0.008 * roll(y + 0.274 - 0.007 * bell(x / 0.026), 0.009) * bell((x - 0.082) / 0.057)
    z +=
      0.0091 *
      roll(y + 0.226 - 0.473 * (x - 0.118) - 3.114 * sq(x - 0.16), 0.0094) *
      bell((x - 0.152) / 0.036)
  }
  if (y > -0.271 && y < 0.301) {
    // The sides of the bridge run from the nostrils up to the medial
    // corners of the eyes. Keep the centre broad all the way to the brow.
    const wedge = 0.061 + 0.077 * smooth((y + 0.179) / 0.291)
    const width = wedge - 0.033 * smooth((-y - 0.151) / 0.076)
    const u = x / width
    const exact = ridge(y) + (0.006 + 0.008 * smooth((y + 0.135) / 0.16)) * sq(u)
    const strength = smooth((y + 0.271) / 0.022) * smooth((0.29 - y) / 0.154)
    const shape = 1 - smooth((u - 0.496) / 0.865)
    z = lerp(z, exact, strength * shape)
  }
  if (y > -0.124 && y < 0.251 && x < 0.377) {
    const r = sq((x - 0.193) / 0.103) + sq((y - 0.056 - 0.189 * (x - 0.193)) / 0.094)
    // Keep the sockets outside the nasal bones. A circular recess here
    // would cut a waist into the bridge directly between the eyes.
    const inner = 0.041 + 0.037 * smooth((y + 0.072) / 0.153)
    const medial = smooth((x - inner) / (0.11 - inner))
    const depth = smooth((2.29 - r) / 1.642) * medial
    if (depth > 0) z = lerp(z, cornea(x, y) + 0.016, depth)
  }
  return z
}
export function front(x, y) {
  const w = table(profile, y, 1)
  return form(x, y, sqrt(Math.max(0, 1 - sq(x / w))), table(profile, y, 2), table(profile, y, 3))
}
const apricot = color(0xfac7ad),
  coral = color(0xc17e76),
  tea = color(0x97805f),
  blush = color(0x945145)
export function tint(x, y, cs = 1) {
  const c = color(skinTone)
  if (cs <= 0) return c
  x = abs(x)
  const k = smooth(cs / 0.473)
  const whisker = bell((y + 0.215) / 0.103) * wide(x / 0.198)
  const cheek = bell((x - 0.257) / 0.105) * bell((y + 0.054) / 0.081)
  const orbit = bell((x - 0.182) / 0.139) * bell((y - 0.089 - 0.29 * (x - 0.18)) / 0.112)
  const bridge = bell(x / 0.054) * bell((y + 0.114) / 0.108)
  c.lerp(apricot, 0.742 * k * whisker)
  c.lerp(coral, k * cheek * 0.506)
  c.lerp(tea, k * bridge * 0.716)
  c.lerp(blush, k * orbit * 0.397)
  const arch = y - 0.125 - 0.096 * (1 - bell((x - 0.026) / 0.098)) + 1.68 * sq(x - 0.178)
  const brow = wide((x - 0.174) / 0.127) * bell(arch / 0.047)
  const crease = smooth((y - 0.095) / 0.053) * bell((x - 0.114) / 0.133) * expression(x, y)
  const highlights = bell((x - 0.079) / 0.091) * bell((y + 0.177) / 0.093)
  c.multiplyScalar(1 + k * (0.045 * highlights - 0.124 * orbit - 0.071 * brow - 12.13 * crease))
  return c
}

// The skin moves out over the ear root and tucks in above the
// zygomatic arch. Work around the side, including behind the ear.
function temple(x, y, z, c) {
  const ax = abs(x)
  const dz = z - 0.042
  const dy = y - 0.202 - 0.116 * dz
  const distance = sqrt(sq(dz * 0.957) + sq(dy * 1.133))
  const gate = smooth((ax - 0.198) / 0.127) * smooth((0.347 - distance) / 0.082)
  if (gate === 0) return x
  const line = distance - 0.159 + 0.006 * sin(21 * dy + 8 * dz) + 0.004 * cos(31 * dz)
  const curl = roll(line, 0.024)
  const joint =
    0.008 * wide(distance / 0.192) - 0.004 * curl - 0.007 * roll(line - 0.055 + 0.013 * sin(17 * dz), 0.022)
  const shade = bell((line + 0.009) / 0.032)
  c?.multiplyScalar(1 - gate * (0.159 * shade + 0.106 * bell(distance / 0.197)))
  return x + Math.sign(x) * gate * joint
}
export function scalp(cs, y) {
  let x = sqrt(1 - cs * cs) * table(profile, y, 1)
  const z = form(x, y, cs, table(profile, y, 2), table(profile, y, 3))
  const sk = tint(x, y, cs)
  x = temple(x, y, z, sk)
  return [x, y, z, sk]
}
const lipY = -0.249,
  jawRows = 20,
  mouthRings = 22,
  maskRows = 102
const cols = 148,
  rows = jawRows + mouthRings + maskRows
function lipPath(a) {
  const u = Math.min(1, a / 0.657)
  return -0.0107 * sin(PI * u * 0.977) - 0.0027 * smooth(u / 0.136) + 0.0054 * smooth((u - 0.55) / 0.45)
}
const contour = color(0x753038),
  innerLip = color(0xc6615f),
  crease = color(0x511725)
const cavity = color(0x52111c)
const tongueColor = color(0xfc757b)

function lining(f, k) {
  const margin = f - 0.39 + 0.198 * sq(k / 0.442)
  const tongue = smooth((f - 0.076) / 0.078) * smooth((0.198 - margin) / 0.236) * wide(k / 0.362)
  const c = innerLip.clone()
  c.lerp(crease, smooth(f / 0.109))
  c.lerp(cavity, smooth((f - 0.076) / 0.423))
  c.lerp(tongueColor, tongue)
  c.multiplyScalar(1 - tongue * (0.362 * smooth((f - 0.183) / 0.294) + 0.319 * bell(k / 0.038)))
  const crest = bell((f - 0.213 + 0.106 * sq(k / 0.182)) / 0.041) * bell((k - 0.105) / 0.07)
  c.lerp(apricot, 0.39 * tongue * crest)
  c.lerp(contour, smooth((f - 0.761) / 0.229))
  return c
}

// The lip contour is a full ring of the head. Between its two banks we
// unfold a recessed, continuous oral cavity. Behind the corners the rings
// coincide. A hiss raises the centre of the snout and draws the corners
// downwards, making a different mouth shape from the open-mouthed chirp.
function curve(a, b, c, d, t) {
  const s = 1 - t
  return a * s * s * s + 3 * b * s * s * t + 3 * c * s * t * t + d * t * t * t
}
function jawline(sx, cs, t, hiss, rim) {
  const k = abs(sx)
  const [x, y, z] = rim
  const coat = smooth((cs - 0.001) / 0.946)
  const pivotY = hiss ? -0.385 : -0.416
  const pivotZ = hiss ? -0.312 : -0.291
  const middleX = lerp(0.129, 0.139 + 0.036 * hiss, coat) * sx
  const jawX = curve(x, middleX, (0.113 + 0.014 * hiss) * sx, 0.002 * sx, t)
  const jawY = curve(y, lerp(-0.292, pivotY + 0.041, coat), pivotY, pivotY, t)
  const under = 0.032 * bell(k / 0.406) * coat
  const middleZ = lerp(
    0.789 * z - 0.054,
    -0.063 - (0.332 + 0.018 * hiss) * cs - under,
    smooth((cs - 0.21) / 0.608),
  )
  const jawZ = curve(z, middleZ, pivotZ - 0.116 * cs + 0.031 * (1 - coat), pivotZ - 0.002 * cs, t)
  return [jawX, jawY, jawZ]
}

// Allocate extra rings only across the mouth. The rest of the head
// stays a regular mesh, with a single weld along the back of the skull.
const half = cols / 2
const meridians = Array.from({ length: half + 1 }, (_, i) => {
  const a = (i / half) * PI
  const phi = a - 0.532 * sin(a)
  const cs = cos(phi),
    sx = sin(phi),
    k = abs(sx)
  const face = smooth((cs - 0.076) / 0.513)
  const corner = face * smooth((0.694 - k) / 0.224)
  const arch = face * Math.max(0, 1 - (k / 0.596) ** 2.41) ** 0.701
  const grin = face * Math.max(0, 1 - (k / 0.562) ** 2.372) ** 1.132
  const cheek = smooth((0.824 - cs) / 0.122)
  const lip = smooth((cs - 0.051) / 0.416) * smooth((0.714 - k) / 0.108)
  return { cs, sx, k, face, corner, arch, grin, cheek, lip }
})
const span = 2 * Math.ceil(meridians.findIndex((m) => m.cheek === 1) / 2)
const upperRow = jawRows + mouthRings
const fullRows = rows - mouthRings + 1
const regularCount = (cols + 1) * (fullRows + 1)
const vertexCount = regularCount + (2 * span + 1) * (mouthRings - 1)
const narrow = (j) => j > jawRows && j < upperRow
function index(i, j) {
  if (narrow(j)) return regularCount + (j - jawRows - 1) * (2 * span + 1) + span + i - half
  return (j >= upperRow ? j - mouthRings + 1 : j) * (cols + 1) + i
}
function grid(step) {
  const idx = []
  for (let j = 0; j < rows; j += step) {
    const w = j >= jawRows && j < upperRow ? span : half
    for (let i = half - w; i < half + w; i += step) {
      const a = index(i, j),
        b = index(i, j + step)
      idx.push(a, b, a + step, b, b + step, a + step)
    }
  }
  return idx
}
function height(j) {
  return j < jawRows
    ? lerp(profile[0][0], lipY, j / jawRows)
    : lerp(lipY, 0.382, Math.max(0, j - upperRow) / maskRows)
}
function portrait(i, j, jaw, hiss, rim) {
  const { cs, sx, k, face, corner, arch, grin } = meridians[i]
  const lower = j < jawRows
  if (lower && (jaw || hiss)) {
    rim[i] ??= portrait(i, jawRows, jaw, hiss)
    return jawline(sx, cs, 1 - j / jawRows, hiss, rim[i])
  }
  const h = height(j)
  const dx = lipPath(k) * smooth((h + 0.327) / 0.057) * smooth((-0.128 - h) / 0.097) * face
  const y = h + dx
  let x = sx * table(profile, y, 1)
  const z = form(x, y, cs, table(profile, y, 2), table(profile, y, 3))
  const sk = jaw || hiss ? null : tint(x, y, cs)
  // Concavity between the whisker pad and cheekbone.
  x -= 0.009 * bell((y + 0.147 - 0.148 * (x - 0.19)) / 0.054) * bell((z + 0.242) / 0.121) * smooth(x / 0.163)
  x -= 0.005 * bell((y + 0.224) / 0.051) * bell((z + 0.168) / 0.19) * smooth(x / 0.166)
  if (h > -0.19) x = temple(x, y, z, sk)
  // Two loose creases run diagonally behind the corners of the mouth.
  // Fade them before the join to the neck and the animated lip.
  const fold = y + 0.197 + 0.41 * (z + 0.244) - 0.004 * sin(z * 31)
  const pleat =
    (roll(fold, 0.011) + 0.81 * roll(fold + 0.035, 0.012)) * wide((z + 0.216) / 0.167) * smooth(x / 0.172)
  x -= 0.008 * pleat
  sk?.multiplyScalar(1 - 0.119 * pleat)
  // The lip turns under the whisker pad and trails off into the cheek.
  // Curve the skin behind the hinge without widening the opening.
  if (h < -0.15 && z < -0.18) {
    const run = z + 0.45
    const cut =
      y +
      0.246 -
      0.061 * run -
      0.007 * smooth((run - 0.061) / 0.076) +
      0.009 * smooth((run - 0.149) / 0.054) +
      0.009 * smooth((-run - 0.002) / 0.021)
    const length = smooth((x - 0.071) / 0.037) * smooth((run + 0.026) / 0.021) * smooth((0.246 - run) / 0.105)
    x -= 0.0067 * length * roll(cut, 0.0096) * (1 - 0.664 * jaw - 0.69 * hiss)
    sk?.multiplyScalar(1 - length * (0.293 * bell(cut / 0.0064) + 0.144 * bell((cut + 0.005) / 0.019)))
  }
  if (h > -0.031) return [x, y, z, sk]

  const atMouth = smooth((0.043 - abs(h - lipY)) / 0.033)
  const pad = smooth((0.079 - abs(h - lipY)) / 0.079) * arch
  const draw = face * smooth((1.014 - k) / 0.396)
  const fan = Math.min(1, k / 0.631)
  const droop = draw * (-0.309 - 0.034 * fan ** 2.316 + 0.013 * smooth((fan - 0.836) / 0.155) - y)
  const gape = draw * 0.096 * Math.max(0, 1 - fan ** 2.253) ** 0.793
  const snarl = droop + gape
  const bridge = smooth((-0.042 - h) / 0.135) * bell(x / 0.098) * face
  const grimace = lerp(snarl, 0.024 * bridge, smooth((h - lipY) / 0.119))
  const lift = pad * jaw * (0.0032 + 0.018 * sq(k / 0.59)) + hiss * grimace
  const spread = 0.0038 * corner * atMouth
  const lowerLipY = y - spread - jaw * grin * (0.111 + 0.643 * dx) + hiss * droop
  const chin = 0.011 * bell((h + 0.298) / 0.017) * bell(x / 0.087) * face
  const turn = smooth((k - 0.242) / 0.415)
  const intoCheek = draw * (0.098 * jaw + 0.092 * hiss) * turn
  const lowerLipZ =
    z + 0.0043 * atMouth * corner - chin + draw * (1 - turn) * (0.071 * jaw + 0.044 * hiss) + intoCheek
  const purse = 0.113 * hiss * draw * turn
  const lowerLipX = x * (1 + (0.062 * hiss - 0.036 * jaw) * grin - purse)
  const upperLipX = x * (1 - purse * smooth((-0.11 - h) / 0.133))
  const upperLipZ =
    z -
    0.0023 * pad -
    0.002 * hiss * arch * bell((y + 0.19) / 0.054) +
    intoCheek * smooth((-0.143 - h) / 0.106)
  if (lower || j > jawRows + mouthRings) {
    sk?.lerp(innerLip, 0.267 * atMouth * corner)
    if (lower) {
      const roll = bell((h - lipY + 0.011) / 0.007) * arch
      return [lowerLipX, lowerLipY, lowerLipZ - 0.003 * roll, sk]
    }
    return [upperLipX, y + lift, upperLipZ, sk]
  }
  // Rim, tongue bed, deep fold, upper lip.
  const f = (j - jawRows) / mouthRings
  const curve = sin(PI * f)
  const outY = lerp(lowerLipY, y + lift, f)
  const outX = lerp(lowerLipX, upperLipX, f)
  const tongue = bell((f - 0.263 + 0.112 * sq(k / 0.539)) / 0.187) * wide(k / 0.451)
  const ridge = 1 - 0.091 * bell(k / 0.067)
  const recess =
    arch *
    (0.0014 * curve +
      (jaw + hiss * 0.926) * (0.094 * curve ** 0.889 - 0.041 * tongue * ridge * smooth(f / 0.227)))
  const outZ = lerp(lowerLipZ, upperLipZ, f) + recess
  const effect = corner * (0.662 + 0.338 * smooth(Math.min(f, 1 - f) / 0.082))
  return [outX, outY, outZ, sk?.lerp(lining(f, k), effect)]
}
// The mouth rings collapse to a single parallel on the sides and
// back of the jaw. Give that shared outline a single shading normal.
function softenCheek(geo) {
  const lower = jawRows,
    upper = upperRow
  const p = geo.attributes.position
  const pick = (col, row) => vec().fromBufferAttribute(p, index(col, row))
  const v = vec(),
    q = vec()
  for (let i = 0; i <= cols; i++) {
    const blend = meridians[abs(i - half)].cheek
    if (!blend) continue
    const bottom = pick(i, lower - 8),
      rim = pick(i, lower - 3)
    const pad = pick(i, upper + 3),
      cheek = pick(i, upper + 8)
    for (let j = lower - 7; j < upper + 8; j++) {
      const t = j < lower ? (j - lower + 8) / 16 : 0.5 + Math.max(0, j - upper) / 16
      if (narrow(j) && abs(i - half) > span) continue
      const ix = index(i, j)
      for (const k of ['x', 'y', 'z']) v[k] = curve(bottom[k], rim[k], pad[k], cheek[k], t)
      q.fromBufferAttribute(p, ix).lerp(v, blend)
      p.setXYZ(ix, q.x, q.y, q.z)
    }
  }
  geo.computeVertexNormals()
  joinSeam(geo, cols, fullRows)
}
function lipSeam(geo) {
  const { normal, uv } = geo.attributes
  const p = vec(),
    q = vec()
  for (let i = 0; i <= cols; i++) {
    const lip = meridians[abs(i - half)].lip
    p.fromBufferAttribute(normal, index(i, jawRows))
    q.fromBufferAttribute(normal, index(i, upperRow))
    p.add(q).normalize()
    for (let j = 0; j <= mouthRings; j++) {
      if (j > 0 && j < mouthRings && abs(i - half) > span) continue
      const ix = index(i, jawRows + j)
      uv?.setXY(ix, lip, j / mouthRings)
      q.fromBufferAttribute(normal, ix)
        .lerp(p, 1 - lip)
        .normalize()
      normal.setXYZ(ix, q.x, q.y, q.z)
    }
  }
}
function addMuscles(head) {
  const p = head.attributes.position
  const poses = Array.from({ length: 3 }, () => p.clone())
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const mask = smooth((-z - 0.069) / 0.133)
    if (!mask || y < -0.18 || y > 0.351) continue
    const spread = muscles(x, y)
    for (let j = 0; j < 3; j++) poses[j].setZ(i, z + spread[j] * mask)
  }
  const restNormal = head.attributes.normal
  for (const position of poses) {
    head.setAttribute('position', position)
    head.deleteAttribute('normal')
    head.computeVertexNormals()
    joinSeam(head, cols, fullRows)
    lipSeam(head)
    head.morphAttributes.position.push(position)
    head.morphAttributes.normal.push(head.attributes.normal)
  }
  head.setAttribute('position', p)
  head.setAttribute('normal', restNormal)
}
export function sphynx() {
  const triangles = new BufferAttribute(new Uint16Array(grid(1)), 1)
  const buffer = (n) => new BufferAttribute(new Float32Array(vertexCount * n), n)
  const uv = buffer(2),
    colors = buffer(3)
  for (let i = index(0, upperRow + 1); i < regularCount; i++) uv.setY(i, 1)
  function sculpt(jaw, hiss, rest) {
    const rim = []
    const geo = new BufferGeometry()
    const p = rest ? rest.attributes.position.clone() : buffer(3)
    geo.setAttribute('position', p)
    geo.setIndex(triangles)
    if (!rest) {
      geo.setAttribute('color', colors)
      geo.setAttribute('uv', uv)
    }
    for (let j = 0; j <= rows; j++) {
      if (rest && height(j) > -0.031) break
      const w = narrow(j) ? span : half
      for (let i = 0; i <= w; i++) {
        const [x, h, z, c] = portrait(i, j, jaw, hiss, rim)
        // The narrow mandible turns up into the throat behind the chin.
        const chin = 0.022 * bell((z + 0.192) / 0.11)
        const throat = 0.034 * bell((z - 0.048) / 0.128) * wide(x / 0.182)
        const y = h + (chin - throat) * smooth((-0.031 - h) / 0.223) * (1 - jaw * 0.6 - hiss * 0.58)
        const a = index(half + i, j),
          b = index(half - i, j)
        p.setXYZ(a, x, y, z)
        p.setXYZ(b, -x, y, z)
        if (!rest) {
          colors.setXYZ(a, c.r, c.g, c.b)
          colors.setXYZ(b, c.r, c.g, c.b)
        }
      }
    }
    softenCheek(geo)
    lipSeam(geo)
    return geo
  }
  const head = sculpt(0, 0)
  const open = sculpt(1, 0, head),
    hiss = sculpt(0, 1, head)
  for (const key of ['position', 'normal'])
    head.morphAttributes[key] = [open.attributes[key], hiss.attributes[key]]
  addMuscles(head)
  neckNormals(head, true)
  return { head, front, coarse: grid(2) }
}
