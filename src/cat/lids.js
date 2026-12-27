import * as T from 'three'
import { color, group, lerp, mesh, patch, sat, smooth } from '../art/shape.js'
import { front, tint, cornea, muscles } from './sphynx.js'
import { sapphire } from './sapphire.js'
import { peach } from './peach.js'

const { PI, sin, cos, min, max, exp, round } = Math
const n = 56,
  rows = 13,
  fillet = 17
const inner = 0.11,
  outer = 0.274
const bell = (x) => exp(-x * x)

// Sample the bony orbit once. Eyelids glide over its surface, and across
// the corneal dome. Neither eye has to resample the skull during animation.
let sockets
function sampleOrbit() {
  if (sockets) return sockets
  const w = 120,
    h = 112
  const depths = new Float32Array((w + 1) * (h + 1) * 4)
  for (let j = 0; j <= h; j++)
    for (let i = 0; i <= w; i++) {
      const x = (i / w) * 0.4,
        y = (j / h) * 0.432 - 0.15
      const z = front(x, y),
        blend = smooth((-z - 0.069) / 0.133)
      const at = (j * (w + 1) + i) * 4
      depths[at] = z
      const dz = muscles(x, y)
      for (let k = 0; k < 3; k++) depths[at + 1 + k] = dz[k] * blend
    }
  return (sockets = (x, y, weights) => {
    const a = sat(x / 0.4) * w,
      b = sat((y + 0.15) / 0.432) * h
    const u = min(w - 1, a | 0),
      v = min(h - 1, b | 0)
    const start = 4 * (v * (w + 1) + u)
    let result = 0
    for (let j = 0; j < 4; j++) {
      const left = start + j,
        down = left + (w + 1) * 4
      result +=
        weights[j] *
        lerp(lerp(depths[left], depths[left + 4], a - u), lerp(depths[down], depths[down + 4], a - u), b - v)
    }
    return result
  })
}
function buffer(nx, ny, flip = false, paint) {
  const geo = patch(nx, ny, (u, v) => [0, 0, 0, paint?.(u, v)], flip)
  geo.attributes.position.setUsage(T.DynamicDrawUsage)
  geo.attributes.normal.setUsage(T.DynamicDrawUsage)
  return geo
}
const meridian = (u) => 0.5 - 0.5 * cos(u * PI)
const lidSlope = (u) => lerp(0.029, 0.086, u)
const rimWidth = (u) => lerp(-0.036, 0.051, u)
const kohl = color(0x23171a),
  mocha = color(0x583836),
  wine = color(0x995b56),
  warm = color(0xffcebf)
function lashColor(top, u, v) {
  const along = u
  const c = kohl.clone()
  c.lerp(mocha, top ? 0.089 : 0.47)
  c.lerp(wine, 0.685 * smooth((0.161 - along) / 0.169))
  if (v < 0.25) c.lerp(mocha, (1 - v / 0.25) * (top ? 0.18 : 0.12))
  return c
}
function lidColor(top, u, v) {
  const k = meridian(u)
  const x = lerp(inner, outer, k) + v * rimWidth(k)
  const y = lidSlope(k) + (top ? 1 : -1) * sin(u * PI) * lerp(0.057, top ? 0.158 : 0.104, v)
  const c = tint(x, y)
  c.lerp(wine, bell(v / 0.224) * (top ? 0.71 : 0.61))
  c.lerp(warm, bell((v - (top ? 0.318 : 0.272)) / 0.168) * (top ? 0.381 : 0.243))
  c.lerp(wine, bell((v - 0.678) / 0.154) * (top ? 0.344 : 0.221))
  c.lerp(kohl, (1 - smooth(v / 0.102)) * (top ? 0.948 : 0.689))
  return c
}
export function eyes(parent, skull) {
  const ball = buffer(n, rows, true)
  ball.deleteAttribute('normal')
  const top = buffer(n, fillet, true, (u, v) => lidColor(true, u, v))
  const bottom = buffer(n, fillet, false, (u, v) => lidColor(false, u, v))
  const upper = buffer(n, 4, true, (u, v) => lashColor(true, u, v))
  const lower = buffer(n, 4, false, (u, v) => lashColor(false, u, v))
  const surround = peach('lid')
  surround.side = T.DoubleSide
  const ink = new T.MeshStandardMaterial({
    roughness: 0.513,
    color: 0xffffff,
    vertexColors: true,
    side: T.DoubleSide,
  })
  const pupils = []
  for (const s of [-1, 1]) {
    const g = group(parent)
    g.scale.x = s
    g.name = 'Orlandina.eye.' + (s === 1 ? 'L' : 'R')
    const mat = sapphire(s)
    for (const geo of [ball, top, bottom, upper, lower]) {
      const piece = mesh(g, geo, geo === ball ? mat : geo === upper || geo === lower ? ink : surround)
      piece.frustumCulled = piece.castShadow = false
      if (geo === ball) pupils.push({ s, piece, light: mat.uniforms })
    }
  }
  const lookup = sampleOrbit()
  const weights = [1, 0, 0, 0]
  const base = (x, y) => lookup(x, y, weights)
  const normal = new T.Vector3(),
    surfaceNormal = new T.Vector3()
  function joinSkin(geo) {
    const { position: p, normal: normals } = geo.attributes
    const off = 0.0037
    for (let j = fillet - 5; j <= fillet; j++) {
      const amount = smooth((j - fillet + 6) / 5.5)
      for (let i = 0; i <= n; i++) {
        const k = j * (n + 1) + i
        const x = p.getX(k),
          y = p.getY(k)
        surfaceNormal
          .set(base(x + off, y) - base(x - off, y), base(x, y + off) - base(x, y - off), -2 * off)
          .normalize()
        normal.fromBufferAttribute(normals, k).lerp(surfaceNormal, amount).normalize()
        normals.setXYZ(k, normal.x, normal.y, normal.z)
      }
    }
  }
  const points = []
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      u = meridian(t)
    const arch = max(0, sin(PI * t))
    const x = lerp(inner, outer, u)
    const bone = lidSlope(u)
    const outside = x + rimWidth(u)
    const innerShape = arch ** 1.258 * (1.021 - 0.042 * u) * smooth(t * 5.76) ** 0.249
    const soft = arch ** 1.257 * (1.082 - 0.136 * u) * smooth(t * 6.184) ** 0.186
    points.push({ x, u, arch, innerShape, soft, bone, outside })
  }
  const rail = []
  for (let j = 0; j <= fillet; j++) {
    const v = j / fillet
    const depth =
      0.0077 +
      0.0061 * bell((v - 0.265) / 0.209) -
      0.0026 * bell((v - 0.607) / 0.111) +
      0.003 * bell((v - 0.769) / 0.135)
    rail.push({
      v,
      w: smooth((v - 0.04) / 0.91),
      depth: depth * smooth((1 - v) / 0.34) - 0.0025 * smooth((v - 0.89) / 0.11),
    })
  }
  function surroundAt(i, sign, edge) {
    const upper = sign === 1
    const { x, arch, bone, outside } = points[i]
    const skin = (upper ? top : bottom).attributes.position
    const w = upper ? 0.158 : 0.104
    const yOuter = bone + sign * w * arch
    for (let j = 0; j <= fillet; j++) {
      const { v, w, depth } = rail[j]
      const axis = lerp(x, outside, v)
      const y = lerp(edge, yOuter, v)
      const surface = base(axis, y)
      const z =
        min(surface, lerp(cornea(axis, y), surface, w)) -
        depth * ((upper ? 1 : 0.661) * (0.536 + 0.464 * arch))
      skin.setXYZ(j * (n + 1) + i, axis, y, z)
    }
  }
  function lineAt(i, sign, y) {
    const isTop = sign === 1
    const { x, u, arch } = points[i]
    const width = (isTop ? 0.0057 : 0.0035) * arch + 0.0013
    const stride = n + 1
    const pos = (isTop ? upper : lower).attributes.position
    // The wet edge returns onto the cornea so the skin behind the lid
    // cannot show through at oblique angles.
    pos.setXYZ(i, x, y, cornea(x, y))
    for (let j = 1; j <= 4; j++) {
      const a = (j - 1) / 3
      const h = y + sign * width * a - (isTop ? 0.00125 * (1 - a) : 0) * arch
      const wet = 0.00651 + 0.0032 * arch + 0.0011 * a
      const edge = 0.0071 + 0.00408 * arch + 0.00121 * u * u + 0.0019 * a
      const z = min(cornea(x, h), base(x, h)) - (isTop ? edge : wet) - 0.0021 * sin(a * PI)
      pos.setXYZ(j * stride + i, x, h, z)
    }
  }
  function shape(open, joy, hiss, smile, pitch) {
    for (let i = 0; i <= n; i++) {
      const { x, u, arch, innerShape, soft, bone } = points[i]
      const shift = arch * pitch
      const corner = bone + (0.014 * u - 0.005) * joy + 0.007 * smile - 0.012 * hiss * (1 - u)
      const closed = lerp(0.002, 0.063, u) + arch * (0.0013 + 0.011 * joy + 0.026 * smile) + 0.008 * shift
      const round = smooth(joy * 1.356)
      const peak = lerp(soft, innerShape, round)
      const lift = 0.031 * joy + 0.047 - 0.024 * hiss - 0.013 * smile
      // Follow the pitch together at the corners. The extra travel of the
      // upper lid tapers with the aperture to avoid crossing on a down-glance.
      const track = corner + 0.012 * shift
      const top = lerp(closed, track + peak * (lift + 0.003 * (u - 0.38)) + 0.007 * pitch * innerShape, open)
      const bot = lerp(
        closed,
        track -
          innerShape *
            (0.047 + 0.02 * joy - 0.011 * hiss + (0.009 + 0.007 * joy) * (u - 0.502) - 0.011 * smile),
        open,
      )
      for (let j = 0; j <= rows; j++) {
        const y = lerp(bot, top, j / rows)
        ball.attributes.position.setXYZ(j * (n + 1) + i, x, y, cornea(x, y))
      }
      surroundAt(i, 1, top)
      surroundAt(i, -1, bot)
      lineAt(i, 1, top)
      lineAt(i, -1, bot)
    }
    for (const geo of [ball, upper, lower, top, bottom]) {
      geo.attributes.position.needsUpdate = true
      if (geo !== ball) geo.computeVertexNormals()
      if (geo === top || geo === bottom) joinSkin(geo)
    }
  }
  // Quantize only the skin, never the light, glints or iris tracking.
  // The same instant must give the same gaze after a pause or seek.
  const snap = (x) => round(x * 768) / 768
  let lastOpen = -1,
    lastMood = 0,
    lastHiss = 0,
    lastSmile = 0,
    lastPitch = 0
  return function gaze({
    t = 0,
    blink = 0,
    alert = 0.17,
    focus = 0,
    pitch = 0,
    pleasure = 0,
    light = 1,
    hiss = 0,
    call = 0,
  } = {}) {
    const open = snap(1 - smooth(blink))
    const joy = snap(sat(alert * 0.674 + 0.057 + 0.079 * call - 0.178 * hiss))
    const dilation = sat(0.185 + 0.272 * joy + 0.716 * (1 - light) + 0.022 * sin(t * 2.483))
    for (const { s, piece, light: u } of pupils) {
      piece.visible = open > 0.017
      u.aim.value.set(
        0.189 - 0.005 * joy - 0.002 * hiss + focus * s * 0.024,
        0.058 + pitch * 0.028 + 0.004 * joy - 0.016 * hiss,
      )
      u.mood.value = joy
      u.scowl.value = hiss
      u.dilation.value = dilation
      u.shade.value = 0.821 + 0.174 * light
      u.visibleHeight.value = open * (0.58 + 0.39 * joy)
    }
    hiss = snap(hiss)
    pleasure = snap(pleasure)
    pitch = snap(pitch)
    if (
      open === lastOpen &&
      joy === lastMood &&
      hiss === lastHiss &&
      pleasure === lastSmile &&
      pitch === lastPitch
    )
      return
    lastOpen = open
    lastMood = joy
    lastHiss = hiss
    lastSmile = pleasure
    lastPitch = pitch
    const m = skull.morphTargetInfluences
    weights[1] = m[2] = smooth((joy - 0.113) / 0.544)
    weights[2] = m[3] = sat(pleasure * 0.794 + (1 - open) * 0.463)
    weights[3] = m[4] = smooth((hiss - 0.73) / 0.263)
    shape(open, joy, hiss, pleasure, pitch)
  }
}
