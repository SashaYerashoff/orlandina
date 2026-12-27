import { complexion } from './surface.js'
import { assetURL } from '../core/assets.js'
import * as T from 'three'
import { color, standard, smooth } from '../art/shape.js'
import { bind } from './kinematics.js'

export const skinTone = 0xffad99
export function skinSurface(vertexColors = false, ears = false) {
  const mat = standard(vertexColors ? 0xffffff : skinTone, { vertexColors, roughness: ears ? 0.57 : 0.534 })
  return complexion(mat, ears)
}

// Direction from the head joint to the withers in the bind pose, in YZ.
const down = 0.899,
  aft = 0.438
// The same rest-space deformation shapes both the neck and its collars.
// Measure along the cervical spine, then fan the top out behind the ears.
// The vertex weights, skeleton and paw contacts stay in the original frame.
function shapeNeck(geometry, garment) {
  const pos = geometry.attributes.position.clone()
  const [, hy, hz] = bind.head
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) - hy,
      z = pos.getZ(i) - hz
    const u = aft * z - down * y
    const v = down * z + aft * y
    if (u >= 0.836 || v >= 0.729) continue
    // Rise of the shoulder blades into the base of the neck.
    const withers =
      0.089 *
      smooth((v + 0.09) / 0.224) *
      smooth((0.729 - v) / 0.542) *
      smooth((u - 0.306) / 0.168) *
      smooth((0.836 - u) / 0.423)
    const cover = smooth((0.581 - u) / 0.445) * smooth((0.462 - v) / 0.124)
    if (!cover && !withers) continue
    const crest = smooth((v + 0.04) / 0.236)
    const throat = smooth((0.035 - v) / 0.257)
    const sweep = 0.143 * crest * smooth((u + 0.112) / 0.189) + 0.075 * throat
    const delta = cover * sweep
    // Thin the throat and leave the shoulder and skull attachments full.
    const width = 1 - 0.121 * smooth((u - 0.042) / 0.172) * smooth((0.493 - u) / 0.216)
    const x = pos.getX(i) * width
    const h = y + aft * delta + withers
    // Ease the front contour into the breastbone below the neck pivot.
    const hollow = throat * smooth((u - 0.195) / 0.228) * smooth((0.557 - u) / 0.142)
    const back = z + down * delta + 0.039 * hollow
    // At the occiput the contours run almost parallel. Ease the
    // centre of the nape into that slope, then let the folds take over.
    // Keep the collar thickness independent of the skull surface.
    const blend = garment
      ? 0
      : smooth((0.173 - Math.abs(x)) / 0.154) *
        smooth((v - 0.061) / 0.078) *
        smooth((0.119 - h) / 0.057) *
        smooth((h + 0.121) / 0.099)
    const tangent = 0.364 - 0.159 * h - 1.42 * x * x
    // The skull scale affects the upper neck through the skin weights.
    // Taper the transition before the shoulder takes the full width.
    const tuck = crest * smooth((u - 0.168) / 0.19) * smooth((0.508 - u) / 0.149)
    pos.setXYZ(i, x, h + hy, hz + back + 0.91 * (tangent - back) * blend - 0.069 * tuck)
  }
  geometry.setAttribute('position', pos)
}

// Both shells share a tangent field in the narrow band where the
// skull overlaps the neck. Use the same coordinates on the rigid
// skull, its expression targets and the skin in the bind pose.
export function neckNormals(geometry, skull = false) {
  const pos = geometry.attributes.position
  const p = new T.Vector3(),
    joint = new T.Vector3(),
    n = new T.Vector3()
  const origin = skull ? new T.Vector3() : new T.Vector3(...bind.head)
  const skin = color(skinTone),
    dye = new T.Color()
  const colors = geometry.attributes.color
  const normals = [geometry.attributes.normal]
  if (skull) normals.push(...geometry.morphAttributes.normal)
  for (let i = 0; i < pos.count; i++) {
    const { x, y, z } = p.fromBufferAttribute(pos, i).sub(origin)
    if (y > 0.16 || y < -0.41 || z < -0.283 || z > 0.489) continue
    const u = aft * z - down * y
    const v = down * z + aft * y
    const seam = 0.224 - 0.095 * smooth((v + 0.042) / 0.367)
    const blend = (1 - smooth((Math.abs(u - seam) - 0.022) / 0.113)) * smooth((z + 0.283) / 0.14)
    if (!blend) continue
    dye.fromBufferAttribute(colors, i).lerp(skin, blend)
    colors.setXYZ(i, dye.r, dye.g, dye.b)
    const radial = (v - 0.056) / 0.267
    const taper = 0.176 + 0.134 * smooth((v - 0.072) / 0.252)
    joint.set(x / 0.209, aft * radial - down * taper, down * radial + aft * taper).normalize()
    joint.lerp(p.set(x, y - 0.05, z + 0.014).normalize(), 0.461).normalize()
    for (const a of normals) {
      n.fromBufferAttribute(a, i).lerp(joint, blend).normalize()
      a.setXYZ(i, n.x, n.y, n.z)
    }
  }
}

export function makeSkinGeometry(buffer, garment = false) {
  const header = new DataView(buffer)
  if (header.getUint32(0) !== 0x4f524c31) throw Error('Неверный формат сетки')
  const count = header.getUint32(4, true),
    indices = header.getUint32(8, true)
  const geometry = new T.BufferGeometry()
  let off = 12
  function read(Type, items) {
    const data = new Type(buffer, off, items)
    off += items * Type.BYTES_PER_ELEMENT
    return data
  }
  geometry.setAttribute('position', new T.BufferAttribute(read(Float32Array, count * 3), 3))
  geometry.setAttribute('skinIndex', new T.BufferAttribute(read(Uint8Array, count * 4), 4))
  geometry.setAttribute('skinWeight', new T.BufferAttribute(read(Float32Array, count * 4), 4))
  const ao = read(Float32Array, count)
  const rgb = new Float32Array(count * 3),
    tint = color(skinTone)
  for (let i = 0; i < count; i++) {
    rgb[3 * i] = tint.r * ao[i]
    rgb[3 * i + 1] = tint.g * ao[i] ** 1.5
    rgb[3 * i + 2] = tint.b * ao[i] ** 1.5
  }
  if (garment) geometry.setAttribute('hem', new T.BufferAttribute(ao, 1))
  else geometry.setAttribute('color', new T.BufferAttribute(rgb, 3))
  geometry.setIndex(new T.BufferAttribute(read(Uint16Array, indices), 1))
  // Optional additive corrections in hundred-thousandths of one unit.
  // Existing skins, the garments and Maz have no such section.
  if (!garment && off + 4 <= buffer.byteLength && header.getUint32(off) === 0x4e415031) {
    off += 4
    geometry.morphTargetsRelative = true
    geometry.morphAttributes.position = ['sleep', 'nest', 'wash'].map((name) => {
      const packed = read(Int16Array, count * 3)
      const delta = new Float32Array(packed.length)
      for (let i = 0; i < delta.length; i++) delta[i] = packed[i] / 100000
      const attribute = new T.BufferAttribute(delta, 3)
      attribute.name = name
      return attribute
    })
    geometry.morphAttributes.normal = geometry.morphAttributes.position.map(
      () => new T.BufferAttribute(read(Int8Array, count * 3), 3, true),
    )
  }
  if (garment || geometry.morphTargetsRelative) shapeNeck(geometry, garment)
  geometry.computeVertexNormals()
  if (geometry.morphTargetsRelative) neckNormals(geometry)
  geometry.computeBoundingSphere()
  return geometry
}
let baseGeometry
export function loadSkin() {
  return (baseGeometry ??= fetch(assetURL('art/orlandina.skin'))
    .then((r) => {
      if (!r.ok) throw Error('Не удалось загрузить модель Орландины')
      return r.arrayBuffer()
    })
    .then(makeSkinGeometry))
}
