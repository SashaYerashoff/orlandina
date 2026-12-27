import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import { color, lerp, mesh, patch, sat, smooth, standard, table } from '../art/shape.js'
import { front } from './sphynx.js'
import { portraitDetail, reducedPatch } from './detail.js'
const { abs, min, max, exp, cos, sin, PI } = Math
const TAU = 2 * PI
const sq = (x) => x * x
const bell = (x) => exp(-x * x)

// A shallow V with a rolled upper edge and two alar folds that curl
// under the nose. The dark colour lies in the folds of the same mesh.
const profile = [
  // Height, span to the side, relief above the bridge
  [-0.042, 0.002, -0.004],
  [-0.039, 0.009, 0.006],
  [-0.031, 0.015, 0.014],
  [-0.016, 0.025, 0.023],
  [-0.007, 0.042, 0.024],
  [-0.002, 0.053, 0.0267],
  [0.009, 0.058, 0.0253],
  [0.019, 0.056, 0.0201],
  [0.028, 0.054, 0.013],
  [0.034, 0.04, 0.007],
  [0.037, 0.002, -0.004],
]
const rose = color(0xd88672),
  pencil = color(0x4d302a),
  flank = color(0x9d4942),
  deep = color(0x211313)
function nose(parent) {
  const cols = 68,
    rows = 42
  const edge = patch(
    cols,
    rows,
    (u, v) => {
      const a = (u - 0.5) * PI
      const h = lerp(profile[0][0], profile.at(-1)[0], v)
      const r = table(profile, h, 1) * 1.031
      const x = r * sin(a),
        k = abs(x)
      const nx = k / 0.066
      const raised = 0.002 * nx * nx
      const y = -0.18 + h + raised - 0.0039 * bell(k / 0.017) * smooth(h / 0.034)
      const fit = smooth(cos(a) / 0.491) * smooth(Math.min(v, 1 - v) / 0.14)
      const relief = table(profile, h, 2)
      // Continue the slope of the bridge through the upper edge of
      // the nose. Most of the leather turns down around the nostrils.
      const crest = -0.551 + 0.437 * h + 0.017 * nx * nx
      const underside = -0.527 - relief + 0.016 * nx * nx + 0.009 * smooth(-h / 0.041)
      const surface = max(crest, underside) + sq(max(0.011 - abs(crest - underside), 0)) / 0.044
      let z = lerp(front(x, y) + 0.006, surface, fit)
      const t = (k - 0.039) / 0.0134
      const slit = (h + 0.0028 - 0.0039 * t + 0.0039 * t * t) / 0.00788
      const hole = t * t + slit * slit
      const nostril = (1 - smooth((hole - 0.277) / 1.312)) * fit
      const fold = bell((h - 0.0003 - 0.514 * (k - 0.043)) / 0.0058) * bell((k - 0.055) / 0.016)
      const central = bell(x / 0.0032) * bell((h + 0.03) / 0.021)
      const lobe = bell((k - 0.037) / 0.026) * bell((h - 0.009) / 0.026)
      const alar = exp(-0.91 * t * t - 0.807 * sq(slit - 1.752))
      z += fit * (0.0061 * nostril + 0.002 * central - 0.004 * lobe - 0.0029 * alar - 0.0018 * fold)
      const sponge = rose.clone().lerp(flank, 0.434 * sq(nx) + 0.312 * smooth(-h / 0.032))
      const upper = 1 - smooth((1 - v) / 0.294)
      const rim = 1 - smooth((cos(a) - 0.211) / 0.326)
      const border = max(rim, upper, 1 - smooth(v / 0.218))
      sponge.lerp(pencil, min(1, 1.13 * border + 0.391 * central + 0.861 * fold))
      sponge.lerp(deep, nostril)
      return [x, y, z, sponge]
    },
    true,
  )
  const inhale = new T.BufferGeometry()
  inhale.setIndex(edge.index)
  const pos = edge.attributes.position.clone()
  inhale.setAttribute('position', pos)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i)
    const gate = bell((abs(x) - 0.033) / 0.016) * bell((y + 0.176) / 0.012)
    const a = gate * smooth(sin(PI * edge.attributes.uv.getX(i)) / 0.63)
    pos.setXYZ(i, x * (1 + 0.082 * a), y + 0.0026 * a, pos.getZ(i) - 0.0018 * a)
  }
  inhale.computeVertexNormals()
  edge.morphAttributes.position = [pos]
  edge.morphAttributes.normal = [inhale.attributes.normal]
  const mat = standard(0xffffff, { vertexColors: true, roughness: 0.581 })
  const piece = mesh(parent, edge, mat)
  piece.name = 'Orlandina.nose'
  portraitDetail([piece], reducedPatch(cols, rows))
  return piece
}

function teeth(parent) {
  const ivory = standard(0xfff0e2, { vertexColors: true, roughness: 0.471, side: T.DoubleSide })
  function pair(upper) {
    const parts = [-1, 1].map((s) =>
      patch(
        16,
        12,
        (u, v) => {
          const t = u * TAU
          const r = (upper ? 0.0154 : 0.0097) * Math.max(0.003, 1 - v ** 1.21) ** 0.672
          const x = cos(t) * r - 0.0063 * s * v + (upper ? 0.0565 : 0.054) * s
          const y = (upper ? -0.066 : 0.0376) * v
          const z = sin(t) * r - 0.003 * sin(v * PI) + (upper ? 0.008 * v * v : -0.0123 * v)
          const c = color(0x9e4441).lerp(color(0xfffaeb), smooth((v - 0.116) / 0.537))
          return [x, y, z, c]
        },
        !upper,
        true,
      ),
    )
    const teeth = mesh(parent, mergeGeometries(parts), ivory)
    teeth.name = upper ? 'Orlandina.upperCanines' : 'Orlandina.lowerCanines'
    teeth.castShadow = false
    return teeth
  }
  const fang = pair(true),
    tip = pair(false)
  return (jaw, scowl, hiss) => {
    const exposure = smooth((jaw + scowl - 0.153) / 0.573) * hiss
    fang.visible = exposure > 0.095
    tip.visible = scowl > 0.343
    fang.position.set(0, -0.249 + 0.035 * scowl + 0.027 * jaw, -0.476 - 0.008 * scowl)
    fang.scale.y = exposure
    tip.position.set(0, -0.256 - 0.075 * scowl, -0.482 + 0.074 * scowl)
    tip.scale.y = smooth((scowl - 0.325) / 0.648)
  }
}
// The last ring is the existing grooming contact in skull coordinates.
// Roll the sides up along the central groove and round off the tip.
function tongue(parent) {
  const root = color(0xa32c47),
    flush = color(0xff7476),
    tip = color(0xffad99)
  function shape(curl) {
    return patch(
      28,
      24,
      (u, t) => {
        const a = u * TAU
        const end = Math.sqrt(max(0, 1 - sq(max(0, (t - 0.647) / 0.353))))
        const w = 0.033 + 0.012 * sin(PI * t * 0.928)
        const x = w * cos(a) * end,
          edge = sin(a)
        const crown = 0.0127 + 0.0091 * smooth((t - 0.203) / 0.457)
        const fold = 0.0049 * bell(x / 0.0051) * max(0, edge)
        const y =
          (crown * edge - fold + 0.0031 * sq(x / 0.039)) * end -
          0.057 * t +
          0.011 * t * t +
          0.004 * sin(TAU * t) +
          0.086 * curl * t ** 2.417
        const z = -0.122 * t + 0.015 * curl * t ** 3
        const c = root.clone().lerp(flush, (0.692 + 0.297 * edge) * smooth(t / 0.466))
        c.lerp(tip, sat(0.352 * edge * edge * smooth((t - 0.495) / 0.382) + 0.035 * sin(11 * a + 16 * t)))
        c.multiplyScalar(1 - 41 * fold)
        return [x, y, z, c]
      },
      false,
      true,
    )
  }
  const geo = shape(0),
    arc = shape(1)
  for (const name of ['position', 'normal']) geo.morphAttributes[name] = [arc.attributes[name]]
  const material = standard(0xffffff, { vertexColors: true, side: T.DoubleSide, roughness: 0.474 })
  const piece = mesh(parent, geo, material, 0, -0.258, front(0, -0.249) + 0.014)
  piece.name = 'Orlandina.tongue'
  piece.castShadow = false
  return (amount, curl, jaw) => {
    piece.visible = amount > 0.019
    piece.scale.set(0.631 + 0.37 * amount, 0.12 + 0.88 * amount, 0.038 + 0.962 * amount)
    piece.position.y = -0.258 - 0.026 * jaw
    piece.morphTargetInfluences[0] = curl
  }
}

export function voice(parent, head) {
  const snout = nose(parent)
  const fangs = teeth(parent)
  const lick = tongue(parent)
  return (open, hiss, pleasure, curl, flare) => {
    const a = sat(open + 0.137 * pleasure)
    const scowl = smooth((hiss - 0.728) / 0.272)
    const upset = scowl * smooth(a / 0.725)
    const jaw = a * (1 - scowl)
    head.morphTargetInfluences[0] = jaw
    head.morphTargetInfluences[1] = upset
    snout.position.y = 0.019 * upset
    snout.morphTargetInfluences[0] = sat(flare + 0.911 * upset)
    fangs(jaw, upset, hiss)
    lick(pleasure, curl, a)
  }
}
