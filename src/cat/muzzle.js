import * as T from 'three'
import { color, group, lerp, mesh, patch, sat, smooth, standard, sweep, vec } from '../art/shape.js'

const { PI, sin, cos, abs, sqrt } = Math
const TAU = 2 * PI
const lip = (x, y) => y - 0.023 * sin((PI * x) / 0.168) + 0.026 * (x / 0.168) ** 2
const arc = (x) => Math.max(0, 1 - (x / 0.11) ** 2) ** 0.623
function blendShape(geo, change) {
  const v = vec(),
    p = geo.attributes.position
  const copy = p.clone()
  for (let i = 0; i < copy.count; i++) {
    v.fromBufferAttribute(p, i)
    change(v, i)
    copy.setXYZ(i, v.x, v.y, v.z)
  }
  const normal = geo.attributes.normal
  geo.setAttribute('position', copy)
  geo.deleteAttribute('normal')
  geo.computeVertexNormals()
  geo.morphAttributes.normal = [geo.attributes.normal]
  geo.setAttribute('position', p)
  geo.setAttribute('normal', normal)
  geo.morphAttributes.position = [copy]
}

// One curved crease between the whisker pads. A morph in the surrounding
// skin lets the jaw open without sliding the nose or the top lip.
function jaw(parent, head, front, y, maz) {
  const line = (x) => {
    if (!maz) return lip(x, y)
    const t = Math.min(1, x / 0.145)
    return y - 0.063 * sin(PI * 0.581 * t) - 0.027 * t
  }
  const g = head.geometry
  blendShape(g, (p) => {
    const x = abs(p.x)
    const edge = line(x)
    const b = smooth((edge - p.y + 0.003) / 0.037)
    const down = b * smooth(1 - (x / 0.208) ** 1.39) * smooth((-p.z - 0.013) / 0.197)
    p.y -= 0.139 * down
    p.z += 0.009 * down + 0.266 * down * (1 - b)
  })
  head.updateMorphTargets()
  const cols = 48,
    rows = 12
  const width = 0.109
  const mouth = patch(
    cols,
    rows,
    (u, v) => {
      const x = (u - 0.5) * width * 2
      const a = abs(x),
        h = line(a)
      const tongue = smooth((v - 0.51 - 0.22 * (a / width) ** 2) / 0.207)
      const shade = color(0x270710).lerp(color(0x871b29), v)
      shade.lerp(color(0xef676e), tongue * v)
      if (v > 0.82) shade.lerp(color(0x691724), smooth((v - 0.82) / 0.197))
      shade.multiplyScalar(0.51 + 0.49 * arc(a))
      return [x, h - 0.0036 * v, front(a, h) - 0.0043, shade]
    },
    false,
  )
  blendShape(mouth, (p, i) => {
    const v = Math.floor(i / (cols + 1)) / rows
    const arch = arc(p.x)
    p.y -= v * arch * (0.146 - 0.023 * sin((PI * abs(p.x)) / 0.168))
    p.z += (v * 0.071 + 0.012 * sin(PI * v)) * arch
  })
  const opening = mesh(parent, mouth, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  opening.receiveShadow = opening.castShadow = false
  const teeth = group(parent)
  for (const s of [-1, 1]) {
    const x = 0.063,
      y0 = line(x)
    const ivory = standard(0xffead1, { roughness: 0.38 })
    const canine = mesh(
      teeth,
      patch(
        13,
        9,
        (u, t) => {
          const r = 0.0134 * Math.sqrt(1 - t) * (1 - t * 0.37)
          return [
            r * cos(TAU * u) - s * t * 0.003,
            -0.046 * t,
            r * sin(TAU * u) - 0.007 * sin(t * PI) + 0.006 * t,
          ]
        },
        false,
        true,
      ),
      ivory,
      x * s,
      y0,
      front(x, y0) - 0.0039,
    )
    canine.material.side = T.DoubleSide
  }
  return (a, hiss) => {
    head.morphTargetInfluences[0] = opening.morphTargetInfluences[0] = a
    opening.visible = a > 0.008
    teeth.visible = a > 0.23 && hiss > 0.107
    if (teeth.visible) for (const tooth of teeth.children) tooth.scale.y = smooth((a - 0.18) * 2.1) * hiss
  }
}
function makeTongue(parent, front, base) {
  const y = base - 0.009,
    z = front(0, base) + 0.014
  const shape = patch(
    28,
    24,
    (u, t) => {
      const a = u * TAU
      const width = (0.034 + 0.015 * sin(PI * t * 0.928)) * Math.sqrt(Math.min(1, (1 - t) * 4))
      const x = width * cos(a)
      const edge = sin(a)
      const groove = 0.0049 * Math.exp(-((x / 0.007) ** 2)) * Math.max(0, edge)
      const h = (0.016 * edge - groove) * Math.sqrt(Math.min(1, (1 - t) * 5))
      const col = color(0xb8384e).lerp(color(0xff8383), (0.46 + 0.43 * edge) * Math.min(t * 3, 1))
      return [x, h - 0.041 * t - 0.005 * t * t, -0.122 * t, col]
    },
    false,
    true,
  )
  blendShape(shape, (p, i) => {
    const u = Math.floor(i / 29) / 24
    p.y += u * u * 0.086
    p.z += 0.015 * u ** 3
  })
  const obj = mesh(
    parent,
    shape,
    standard(0xffffff, { vertexColors: true, side: T.DoubleSide, roughness: 0.375 }),
    0,
    y,
    z,
  )
  obj.castShadow = false
  return (amount, curl, jaw) => {
    obj.visible = amount > 0.019
    if (!obj.visible) return
    obj.scale.set(0.631 + 0.37 * amount, 0.12 + 0.88 * amount, 0.038 + 0.962 * amount)
    obj.position.y = y - 0.026 * jaw
    obj.morphTargetInfluences[0] = curl
  }
}
export function muzzle(parent, head, front, ny, nz, maz) {
  const dim = standard(maz ? 0x734957 : 0x863b41)
  const midY = ny - (maz ? 0.069 : 0.083)
  const along = (x, y) => [x, y, front(abs(x), y) - 0.004]
  mesh(parent, sweep([[0, ny - 0.026, nz - 0.019], along(0, ny - 0.051), along(0, midY)], 0.0046), dim)
  for (const s of [-1, 1]) {
    const smile = []
    for (let i = 0; i < 14; i++) {
      const t = i / 13
      const x = s * (maz ? 0.145 : 0.168) * t
      smile.push(along(x, maz ? midY - 0.063 * sin(t * PI * 0.581) - 0.027 * t : lip(abs(x), midY)))
    }
    mesh(
      parent,
      sweep(smile, (t) => 0.0043 * (1 - t ** 4) + 0.0001, 20),
      dim,
    )
  }
  const tongue = makeTongue(parent, front, midY)
  const express = jaw(parent, head, front, midY, maz)
  return (open, hiss, pleasure, curl) => {
    const a = sat(open + 0.137 * pleasure)
    express(a, hiss)
    tongue(pleasure, curl, a)
  }
}
