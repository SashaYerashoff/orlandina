import { orlandina } from './orlandina.js'
import { muzzle } from './muzzle.js'
import * as T from 'three'
import {
  color,
  group,
  lerp,
  mesh,
  patch,
  sat,
  smooth,
  sphere,
  standard,
  sweep,
  table,
  vec,
} from '../art/shape.js'
import { skinSurface, skinTone } from './skin.js'
import { makeEye } from './eyes.js'

const { sin, cos, pow, exp, PI, abs, sqrt } = Math
const TAU = 2 * PI
const tabby = [
  // height, half width, frontal plane, occipital plane
  [-0.352, 0.002, -0.22, -0.218],
  [-0.335, 0.092, -0.316, -0.077],
  [-0.288, 0.15, -0.405, 0.088],
  [-0.222, 0.217, -0.444, 0.19],
  [-0.154, 0.268, -0.429, 0.26],
  [-0.09, 0.361, -0.349, 0.3],
  [-0.023, 0.391, -0.32, 0.338],
  [0.061, 0.384, -0.31, 0.353],
  [0.126, 0.374, -0.311, 0.36],
  [0.23, 0.342, -0.284, 0.319],
  [0.305, 0.257, -0.226, 0.267],
  [0.345, 0.191, -0.159, 0.205],
  [0.363, 0.134, -0.116, 0.152],
  [0.374, 0.087, -0.071, 0.103],
  [0.379, 0.053, -0.031, 0.066],
  [0.382, 0.003, 0.013, 0.018],
]
const sq = (x) => x * x
const bell = (x) => exp(-x * x)
export function faceShape(maz, stone = false) {
  const sections = tabby.map(([y, w, f, b]) =>
    maz
      ? [y * 1.01, w + 0.082 * bell((y + 0.14) / 0.237), f * 0.84 - 0.049 * bell(y / 0.32), b * 1.04]
      : [y, w, f, b],
  )
  if (maz)
    sections.splice(
      0,
      sections.length,
      [-0.369, 0.003, -0.166, -0.16],
      [-0.35, 0.143, -0.301, -0.037],
      [-0.298, 0.287, -0.386, 0.144],
      [-0.231, 0.387, -0.417, 0.249],
      [-0.163, 0.452, -0.429, 0.315],
      [-0.095, 0.477, -0.404, 0.352],
      [-0.021, 0.468, -0.37, 0.367],
      [0.082, 0.442, -0.353, 0.366],
      [0.172, 0.414, -0.316, 0.337],
      [0.24, 0.375, -0.26, 0.312],
      [0.31, 0.295, -0.198, 0.25],
      [0.357, 0.211, -0.13, 0.185],
      [0.385, 0.12, -0.071, 0.102],
      [0.4, 0.01, 0.004, 0.014],
    )
  function wrinkle(x, y, h, width, freq) {
    const mask = bell(sq((x - 0.043) / width))
    const t = (y - h + 0.032 * sq((x - 0.071) / 0.191) + 0.007 * sin(x * freq)) / 0.012
    return mask * (0.011 * bell(t) - 0.0083 * bell((t + 1.36) / 1.52))
  }
  function delta(x, y) {
    x = abs(x)
    const bridge = (maz ? 0.018 : 0.078) * bell(x / 0.063) * bell((y + 0.119) / 0.216)
    const pad =
      (maz ? 0.077 : 0.058) *
      bell((x - (maz ? 0.112 : 0.103)) / (maz ? 0.113 : 0.085)) *
      bell((y + (maz ? 0.15 : 0.205)) / (maz ? 0.098 : 0.072))
    const brow = 0.03 * bell((x - 0.178) / 0.118) * bell((y - 0.143 - 0.062 * (x - 0.2)) / 0.046)
    const cheek = 0.029 * bell((x - 0.24) / 0.111) * bell((y + 0.095 - 0.248 * (x - 0.2)) / 0.047)
    let off = -bridge - pad - brow - cheek
    if (!maz) {
      const temple = bell(sq((x - 0.262) / 0.13))
      const rising = y - 0.106 - 0.27 * x + 0.6 * sq(x - 0.256)
      off +=
        wrinkle(x, y, 0.206, 0.203, 29) + wrinkle(x, y, 0.256, 0.218, 28) + wrinkle(x, y, 0.301, 0.188, 28)
      off += 0.014 * bell((x - 0.047 - 0.54 * (y - 0.116)) / 0.012) * bell((y - 0.137) / 0.077)
      off -= 0.014 * bell((x - 0.062 - 0.658 * (y - 0.119)) / 0.031) * bell((y - 0.135) / 0.07)
      off += 0.0092 * bell((rising + 0.032) / 0.0087) * temple
      off -= 0.008 * bell((rising + 0.018) / 0.011) * temple
      const pouch = y + 0.109 - 0.597 * (x - 0.177) + 2.71 * sq(x - 0.25)
      off += 0.0068 * bell(pouch / 0.009) * bell((x - 0.256) / 0.09)
      off -= 0.009 * bell((pouch + 0.015) / 0.014) * bell((x - 0.256) / 0.094)
    }
    return off
  }
  function compute(x, y, cs, front, back) {
    return lerp(back, front, (cs + 1) * 0.5) + delta(x, y) * smooth(cs / 0.34)
  }
  function front(x, y) {
    const width = table(sections, y, 1)
    return compute(x, y, sqrt(Math.max(0, 1 - sq(x / width))), table(sections, y, 2), table(sections, y, 3))
  }
  const pitch = maz ? 0xb7a3b8 : skinTone,
    inner = maz ? 0xf5dbcf : 0xffd0b1
  const head = patch(
    stone ? 80 : maz ? 112 : 144,
    stone ? 64 : maz ? 92 : 118,
    (u, v) => {
      const a = TAU * (u - 0.5),
        cs = cos(a)
      const y = lerp(sections[0][0], sections.at(-1)[0], v)
      const x = sin(a) * table(sections, y, 1)
      const z = compute(x, y, cs, table(sections, y, 2), table(sections, y, 3))
      const col = color(stone ? 0xfffdfa : pitch)
      if (stone) {
        if (cs > 0) {
          const orbit = bell((abs(x) - 0.159) / 0.142) * bell((y + 0.003 - 0.31 * (abs(x) - 0.169)) / 0.081)
          col.multiplyScalar(1 - 0.337 * orbit - 0.183 * bell((y + 0.217) / 0.04) * bell(x / 0.069))
        }
        return [x, y, z, col]
      }
      if (cs > 0) {
        const chin = bell((y + 0.227) / 0.101) * bell(x / 0.216)
        col.lerp(color(inner), chin * 0.89)
        col.lerp(
          color(maz ? 0xa5869b : 0xfe8076),
          bell((abs(x) - 0.253) / 0.095) * bell((y + 0.086) / 0.067) * 0.36,
        )
        const noseTint = bell((y + 0.089) / 0.11) * bell(x / 0.055)
        if (maz) {
          const mask = bell((y + 0.156) / 0.103) * bell(x / 0.268)
          col.lerp(color(0xf4d9ce), mask * 0.611)
          const lid = bell((abs(x) - 0.212) / 0.113) * bell((y - 0.126 - 0.211 * (abs(x) - 0.2)) / 0.081)
          col.multiplyScalar(1 - 0.219 * lid + 0.084 * bell((y - 0.238) / 0.093))
        } else {
          col.lerp(color(0xb7a276), noseTint * 0.719)
          const top = bell((y - 0.117 - 0.38 * (abs(x) - 0.161)) / 0.041) * bell((abs(x) - 0.182) / 0.139)
          const low = bell((y + 0.069 - 0.24 * (abs(x) - 0.167)) / 0.051) * bell((abs(x) - 0.2) / 0.115)
          col.lerp(color(0xda736b), 0.477 * top + 0.352 * low)
          // The skin between the eye and the nose creases into the inner brow.
          const furrow = bell((abs(x) - 0.041 - 0.53 * (y - 0.106)) / 0.013) * bell((y - 0.143) / 0.067)
          col.multiplyScalar(1 - 0.128 * furrow)
        }
        const occl = bell((abs(x) - 0.166) / 0.12) * bell((y - 0.012) / 0.088)
        col.multiplyScalar(1 - 0.31 * occl)
      }
      return [x, y, z, col]
    },
    true,
    true,
  )
  return { head, front }
}
export function makeEar(parent, s, maz, stone = false) {
  const node = group(parent, (maz ? 0.192 : 0.177) * s, maz ? 0.218 : 0.093, maz ? -0.034 : 0.007)
  // Two lobes of the helix and the inner concha sweep into a continuous rim.
  const path = new T.CatmullRomCurve3(
    [
      vec(-0.103, -0.063, -0.015),
      vec(-0.078, 0.202, -0.025),
      vec(0.043, 0.444, 0.01),
      vec(0.196, 0.572, 0.063),
      vec(0.273, 0.607, 0.082),
      vec(0.302, 0.54, 0.092),
      vec(0.324, 0.36, 0.065),
      vec(0.312, 0.189, 0.037),
      vec(0.259, 0.056, -0.014),
      vec(0.132, -0.099, -0.005),
      vec(0.01, -0.13, -0.014),
    ],
    true,
  )
  const center = vec(0.135, 0.171, 0.0)
  const rings = [
    [0, 0.001, 0.169, 0],
    [0.12, 0.51, 0.154, 0],
    [0.26, 0.883, 0.089, 0],
    [0.36, 0.974, 0.042, 0],
    [0.41, 1, 0.009, 1],
    [0.465, 0.984, -0.026, 1],
    [0.506, 0.932, -0.05, 1],
    [0.55, 0.88, -0.033, 2],
    [0.6, 0.81, 0.005, 3],
    [0.74, 0.643, 0.04, 4],
    [0.89, 0.3, 0.087, 4],
    [1, 0.001, 0.115, 5],
  ]
  const colors = (
    maz
      ? [0xc8b4c6, 0xe1cdd3, 0xba8e9a, 0xb17486, 0xd18e94, 0x966170]
      : [skinTone, 0xffc4a4, 0xf59387, 0xcd615d, 0xff8879, 0xac474a]
  ).map(color)
  const shape = patch(
    stone ? 36 : maz ? 54 : 72,
    stone ? 24 : maz ? 34 : 49,
    (u, v) => {
      const border = path.getPointAt(u)
      const p = center.clone().lerp(border, table(rings, v, 1))
      const c = Math.min(5, Math.max(0, table(rings, v, 3)))
      const skin = colors[Math.floor(c)].clone().lerp(colors[Math.min(Math.ceil(c), 5)], c % 1)
      const f = smooth((v - 0.59) / 0.12) * smooth((0.97 - v) / 0.11)
      const ridge = bell((p.y - 0.038 - 0.075 * sin(16 * p.x)) / 0.019)
      p.z += table(rings, v, 2) - 0.026 * f * ridge
      if (v > 0.55) skin.lerp(colors[1], f * (0.37 * ridge + 0.25 * sat(p.y * 2)))
      if (!maz) {
        const hem = bell((p.y + 0.019 - 0.157 * sq((p.x - 0.131) / 0.14)) / 0.069) * f
        const hollow = bell(sq((p.y - 0.282) / 0.301)) * f
        const pleats = sin(p.x * 23 + p.y * 17)
        p.z += 0.017 * hem * pleats - 0.011 * hollow * bell((p.x - 0.137 + 0.035 * sin(11 * p.y)) / 0.029)
        skin.lerp(colors[3], hem * 0.52)
        skin.lerp(colors[1], 0.276 * sat(2.51 * p.y) * hollow)
      }
      if (stone)
        skin.copy(color(0xffefd7)).lerp(color(0xb94428), smooth((v - 0.5) / 0.4) * (0.972 - 0.21 * ridge))
      return [s * p.x, p.y, p.z, skin]
    },
    s === 1,
    true,
  )
  const earMat =
    maz || stone ? standard(0xffffff, { vertexColors: true, roughness: 0.846 }) : skinSurface(true, true)
  earMat.side = T.DoubleSide
  mesh(node, shape, earMat).receiveShadow = false
  if (maz) node.scale.set(0.722, 0.551, 0.746)
  else node.scale.set(1.14, 1.132, 1.0)
  return node
}

function nose(parent, front, maz) {
  const y = maz ? -0.082 : -0.166,
    z = front(0, y) + 0.003
  const profile = [
    [-0.048, 0.001, 0.016],
    [-0.037, 0.019, 0.026],
    [-0.018, 0.034, 0.034],
    [0.002, 0.06, 0.036],
    [0.023, 0.068, 0.029],
    [0.036, 0.051, 0.011],
    [0.04, 0.001, 0.004],
  ]
  const body = patch(
    44,
    23,
    (u, v) => {
      const t = (u - 0.5) * TAU
      const h = lerp(-0.048, 0.04, v)
      const w = table(profile, h, 1)
      const x = w * sin(t) * (maz ? 0.813 : 1)
      const outline = Math.max(
        smooth((abs(v - 0.546) - 0.314) / 0.135),
        smooth((abs(sin(t)) - 0.864) / 0.123),
      )
      const tint = color(maz ? 0xc77d7e : 0xfe8186).lerp(color(0x702c3e), outline * (maz ? 0.62 : 0.813))
      const arc = 0.0103 * (x / 0.06) ** 2
      return [x, y + h * (maz ? 0.876 : 1) + arc, z - cos(t) * table(profile, h, 2) + 0.18 * abs(x), tint]
    },
    true,
    true,
  )
  mesh(parent, body, standard(0xffffff, { vertexColors: true, roughness: 0.37 }))
  for (const s of [-1, 1]) {
    const nostril = sphere(
      parent,
      standard(0x672932),
      [0.0124, 0.006, 0.0037],
      [s * (maz ? 0.033 : 0.036), y + 0.001, z - (maz ? 0.026 : 0.021)],
      16,
    )
    nostril.rotation.z = s * 0.61
    nostril.rotation.y = -s * 0.32
  }
  return [y, z]
}
export function makeHead(parent, { maz = false } = {}) {
  if (!maz) return orlandina(parent)
  const node = group(parent)
  const { head, front } = faceShape(maz)
  const mat = skinSurface(true)
  const skull = mesh(node, head, mat)
  const [ny, nz] = nose(node, front, maz)
  const mouth = muzzle(node, skull, front, ny, nz, maz)
  const midY = ny - (maz ? 0.069 : 0.083)
  const along = (x, y) => [x, y, front(abs(x), y) - 0.0018]
  const eyes = [],
    ears = []
  for (const s of [-1, 1]) {
    eyes.push(makeEye(node, s, front, maz))
    ears.push(makeEar(node, s, maz))
    for (let i = 0; i < 3; i++) {
      const x = s * ((maz ? 0.102 : 0.084) + i * 0.021),
        y = midY + 0.023 + (i === 1 ? 0.018 : 0)
      const dot = sphere(node, standard(maz ? 0x927c8a : 0xbf7665), [0.004, 0.0045, 0.0045], along(x, y), 8)
      if (maz) {
        const p = dot.position
        const reach = 0.604 + i * 0.02
        mesh(
          node,
          sweep(
            [
              p,
              vec(s * 0.269, p.y + 0.011 - i * 0.011, p.z - 0.034),
              vec(s * 0.423, p.y + 0.012 - i * 0.039, p.z - 0.049),
              vec(s * reach, p.y - 0.015 - i * 0.061, p.z - 0.012),
            ],
            (t) => 0.0028 * (1 - t) + 0.00047,
            14,
            5,
          ),
          standard(0xffeddf),
        )
      }
    }
  }
  function pose({
    t = 0,
    blink = 0,
    alert = 0.26,
    focus = 0,
    pitch = 0,
    pleasure = 0,
    earBack = 0,
    light = 1,
    call = 0,
    hiss = 0,
    curl = 0,
  } = {}) {
    const openness = 1 - sat(blink)
    eyes.forEach((f, i) => {
      f(openness, alert, sat(0.23 + alert * 0.61), focus, pitch)
      const s = i ? 1 : -1
      const flick = Math.sin(6 * t + 1.72 * i) * Math.pow(Math.max(0, Math.sin(t * 1.43 + 2.7 * i)), 23)
      ears[i].rotation.set(
        0.04 + flick * 0.18 + earBack * 0.69,
        ((maz ? 0.13 : -0.24) + focus * 0.13) * s,
        ((maz ? -0.039 : -0.24) - 0.065 * alert - 0.87 * earBack - 0.137 * flick) * s,
      )
    })
    mouth(call, hiss, pleasure, curl)
  }
  pose()
  return {
    node,
    ears,
    pose,
    nose: vec(0, ny - 0.013, nz - 0.033),
    grip: vec(0, midY - 0.017, front(0, midY) - 0.009),
  }
}

// Use the same skull cross-sections as the face. The visor stays above the
// moving eyelids, and the crown extends around the backs of the ears.
export function helmetShape() {
  const profile = (u, v) => {
    const a = TAU * (u - 0.5),
      front = cos(a)
    const start = -0.137 + 0.333 * smooth((front + 0.411) * 1.672) + 0.027 * smooth(front)
    const y = lerp(start, 0.414, Math.sin(v * 1.561))
    const r = y * 0.912
    const x = sin(a) * table(tabby, r, 1)
    const z = lerp(table(tabby, r, 3), table(tabby, r, 2), (front + 1) * 0.5)
    const radius = 1.135 + 0.019 * bell(v / 0.07)
    return [x * radius, y, z * radius - 0.024 * front * bell((y - 0.24) / 0.11)]
  }
  const rim = Array.from({ length: 80 }, (_, i) => profile(i / 80, 0))
  const ridge = Array.from({ length: 26 }, (_, i) => profile(0.5, i / 26)).concat(
    Array.from({ length: 27 }, (_, i) => profile(0, (26 - i) / 26)),
  )
  return {
    shell: patch(80, 24, profile, true, true),
    rim: sweep(rim, 0.014, 84, 7, true),
    ridge: sweep(ridge, 0.017, 49, 7),
  }
}
