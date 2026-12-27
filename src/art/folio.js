import * as T from 'three'
import { Craft, asset, halo, softSpot, TAU, decal } from './craft.js'
import { randomSeed } from '../core/catalog.js'
import { group } from './shape.js'

const { PI, sin, cos, min, max } = Math
const gold = 0xffb949,
  ivory = 0xffe6ad,
  leather = 0x5d223f
const blues = [0x087d98, 0x354da5, 0x2172be, 0x654ea1]
const skins = ['#095e79', '#262e80', '#205692', '#503076', '#a63825', '#221b4c', '#5c2152']
const flat = [-PI / 2, 0, 0]
const ends = [-1, 1]
export function illuminate(key, paint, side = 512) {
  return asset('illuminated-' + key, () => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = side
    const g = canvas.getContext('2d')
    g.scale(side / 512, side / 512)
    paint(g)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return map
  })
}
function star(g, x, y, h, n = 4) {
  g.beginPath()
  for (let i = 0; i < 2 * n; i++) {
    const a = (PI * i) / n
    const r = i % 2 ? h * 0.343 : h
    g.lineTo(x + sin(a) * r, y + cos(a) * r)
  }
  g.closePath()
  g.fill()
}
function orbit(g, r, cx = 0, cy = 0) {
  g.beginPath()
  g.arc(cx, cy, r, 0, TAU)
  g.stroke()
}
function illumination(index) {
  return illuminate('night-' + index, (g) => {
    const ground = skins[index]
    const metallic = g.createLinearGradient(0, 40, 412, 417)
    for (const [t, col] of [
      [0, '#efa040'],
      [0.21, '#fff0a4'],
      [0.44, '#e19735'],
      [0.63, '#ffdea2'],
      [1, '#e4a957'],
    ])
      metallic.addColorStop(t, col)
    const t = g.createRadialGradient(197, 174, 33, 256, 256, 328)
    t.addColorStop(0, index === 4 ? '#ef8731' : index >= 5 ? '#5c4098' : '#127ca2')
    t.addColorStop(1, ground)
    g.fillStyle = t
    g.fillRect(0, 0, 512, 512)
    const rng = randomSeed(498)
    for (let i = 0; i < 10016; i++) {
      g.fillStyle = i % 2 ? '#180d331f' : '#ffeba317'
      g.fillRect(rng() * 512, rng() * 512, 0.6 + rng() * 1.7, rng() * 1.8)
    }
    g.translate(256, 256)
    g.fillStyle = g.strokeStyle = metallic
    for (const [q, d] of [
      [241, 5],
      [234, 2],
      [218, 2],
    ]) {
      g.lineWidth = d
      g.strokeRect(-q, -q, 2 * q, 2 * q)
    }
    for (let j = 0; j < 4; j++) {
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(-218, -102)
      g.quadraticCurveTo(-206, -162, -169, -167)
      g.quadraticCurveTo(-167, -201, -100, -218)
      g.stroke()
      star(g, -190, -190, 23)
      star(g, 0, -203, 24, 8)
      for (const s of ends) {
        for (let i = 0; i < 6; i++) star(g, s * (33 + 28 * i), -225, 5)
        for (let i = 0; i < 5; i++) {
          g.save()
          g.translate(s * (29 + i * 29), -206 + i * 4.8)
          g.rotate(s * (0.29 + i * 0.11))
          g.beginPath()
          g.ellipse(0, 0, 12, 4.41, 0, 0, PI * 2)
          g.fill()
          g.restore()
        }
      }
      g.rotate(PI / 2)
    }
    g.lineWidth = 4
    orbit(g, 131)
    g.lineWidth = 1.6
    orbit(g, 121)
    for (let j = 0; j < 32; j++) {
      star(g, 0, 146, j % 4 ? 4 : 15)
      g.rotate(PI / 16)
    }
    if (index === 4) {
      star(g, 0, 0, 102, 8)
      g.fillStyle = '#aa3925'
      star(g, 0, 0, 77, 8)
      g.fillStyle = metallic
      star(g, 0, 0, 54, 4)
    } else if (index === 6) {
      g.font = 'bold 86px Georgia,serif'
      g.textAlign = 'center'
      g.fillText('IV', 0, 30)
    } else {
      g.beginPath()
      g.arc(0, 0, 94, 0.22 * PI, 1.58 * PI)
      g.bezierCurveTo(-48, -65, -43, 71, 94 * cos(0.22 * PI), 94 * sin(0.22 * PI))
      g.closePath()
      g.fill()
      star(g, 45, -28, 43)
      star(g, 7, 10, 12)
      star(g, 81, 18, 8)
    }
    for (let i = 0; i < 57; i++) {
      const x = rng() * 362 - 181,
        y = rng() * 362 - 181
      if (Math.hypot(x, y) > 148) star(g, x, y, 1.5 + rng() * 4.6)
    }
  })
}

// The same gilt-edged book appears in miniature on the floor of the loft.
export function boundVolume(parent, f, side) {
  const { w, d, rare, theme } = f
  const spread = f.hub || !!f.split
  const cover = f.finish ? 6 : rare ? 4 : spread ? 5 : theme
  const base = rare ? 0xd35726 : spread ? 0x4b236d : blues[theme]
  const b = new Craft(parent),
    h = spread ? 0.787 : 0.588
  const root = b.node
  const binding = b.at(-w * 0.5 + 0.023, 0, 0)
  b.bar(ivory, 0, -h / 2, 0, w - 0.166, h - 0.144, d - 0.182, 0, 'velvet')
  for (let i = 1; i <= 5; i++) {
    const y = -0.076 - ((h - 0.158) * i) / 6
    b.bar(i % 3 === 0 ? 0xc8803f : 0xe9bc74, 0, y, 0, w - 0.153, 0.014, d - 0.166)
  }
  for (const z of ends) {
    b.bar(base, 0, z < 0 ? -0.069 : -h + 0.04, 0, w, 0.117, d, 0, 'glaze')
    b.bar(gold, 0, z < 0 ? -0.1 : -h + 0.101, 0, w - 0.026, 0.023, d - 0.006, 0, 'foil')
    for (const s of ends) {
      const x = s * (w / 2 - 0.224)
      b.bar(gold, x, -0.041, z * (d / 2 - 0.221), 0.454, 0.089, 0.455, 0, 'foil')
      b.bar(gold, x, -h + 0.024, z * (d / 2 - 0.221), 0.454, 0.092, 0.454, 0, 'foil')
    }
  }
  binding.box(base, 0, -h * 0.5, 0, 0.261, h + 0.021, d + 0.014, 0, 'glaze', 'cushion')
  for (const k of [-0.411, -0.351, 0, 0.351, 0.411])
    binding.bar(gold, -0.004, -h * 0.5, d * k, 0.277, h + 0.032, 0.087, 0, 'foil')
  const ribbon = rare ? 0xffbe27 : spread ? 0xe04867 : 0x159db8
  const edge = b.at(w * 0.277, -h * 0.473, d * 0.5)
  edge.bar(ribbon, 0, 0.006, 0.064, 0.375, 0.026, 0.354)
  edge.bar(ribbon, 0, -0.339, 0.212, 0.375, 0.703, 0.039)
  for (const s of ends) edge.bar(gold, s * 0.158, -0.348, 0.235, 0.018, 0.667, 0.012, 0, 'foil')
  edge.bar(ivory, 0, -0.503, 0.241, 0.124, 0.121, 0.016, [0, 0, PI / 4], 'text')
  if (f.split) {
    const sign = f.split
    const point = b.at(sign * (w / 2 - 0.628), 0.016, -0.81, -PI * 0.25 * sign)
    for (let i = 0; i < 2; i++)
      for (const e of ends)
        point.bar(0xffe286, e * 0.186, 0, i * 0.316, 0.54, 0.026, 0.127, e * -0.684, 'text')
  }
  b.bake()
  decal(root, illumination(cover), w - 0.245, d - 0.164, 0.017, 0.007, 0, { rot: flat, glow: 0.127 })
  if (side) {
    const glint = new Craft(root)
    for (const s of ends)
      glint.put(
        'slab',
        rare ? 0xffd355 : 0x7ceeff,
        s * (w / 2 - 0.021),
        -0.044,
        0,
        0.051,
        0.056,
        d - 0.84,
        0,
        'text',
        false,
      )
    glint.bake()
  }
  return root
}

export function bedside(scene, mark, profile) {
  const desk = group(scene, mark.x, 0, mark.z)
  desk.rotation.y = -0.419
  const b = boundVolume(desk, { w: 5.627, d: 5.103, hub: true }, false)
  b.scale.setScalar(0.264)
  b.position.y = 0.216
  softSpot(desk, 2.77, 2.507, 0, 0.019, 0, 0.661)
  const glint = halo(desk, 0, 0.617, 0, 0xffd765, 1.526, 0.621)
  const charms = new Craft(desk)
  for (let i = 0; i < 8; i++) {
    const bright = profile.data.library.shelf & (1 << i)
    charms.bar(
      bright ? 0xffdc69 : 0x8e6281,
      (i - 3.5) * 0.136,
      0.23,
      -0.514,
      0.088,
      0.021,
      0.088,
      PI / 4,
      bright ? 'text' : 'foil',
    )
  }
  charms.bake()
  const pin = new Craft(desk)
  pin.put('berry', 0xffda73, 0, 0, 0, 0.105, 0.478, 0.094, 0, 'text')
  pin.put('berry', 0xffda73, 0, 0, 0, 0.346, 0.118, 0.089, 0, 'text')
  pin.put('ring', gold, 0, 0, 0, 0.588, 0.588, 0.649, 0, 'foil')
  const star = pin.bake()
  return (time) => {
    const y = 0.814 + 0.098 * sin(time * 1.95)
    star.position.y = y
    star.rotation.y = 0.48 + 0.448 * sin(time)
    glint.position.y = y
  }
}

export function bookmark(scene, f) {
  const root = group(scene)
  const b = new Craft(root)
  b.put('coin', leather, 0, 0, 0, 1.276, 0.14, 1.276, [PI / 2, 0, 0], 'glaze')
  b.put('ring', gold, 0, 0, 0.044, 1.314, 1.314, 1.1, 0, 'foil')
  for (const s of ends) b.bar(0xffd357, 0, s * 0.723, 0, 0.166, 0.166, 0.11, [0, 0, PI / 4], 'text')
  b.bake()
  const type = illuminate(
    'initial-' + f.letter,
    (g) => {
      const t = g.createLinearGradient(0, 0, 0, 512)
      t.addColorStop(0, '#64335d')
      t.addColorStop(1, '#281642')
      g.fillStyle = t
      g.beginPath()
      g.arc(256, 256, 254, 0, TAU)
      g.fill()
      g.strokeStyle = g.fillStyle = '#ffde83'
      g.lineWidth = 6
      orbit(g, 222, 256, 256)
      g.fillStyle = '#fff4bf'
      g.textAlign = 'center'
      g.font = 'bold 298px Georgia,serif'
      g.fillText(f.letter, 256, 354)
    },
    256,
  )
  const badge = decal(root, type, 1.231, 1.231, 0, 0, 0.081, { unlit: true, alpha: 0.998 })
  badge.material.alphaTest = 0.5
  halo(root, 0, 0.061, -0.19, 0xffab37, 3.719, 0.819)
  let won
  return (s, t) => {
    if (s.mask & (1 << f.ch)) won ??= s.time
    const a = won ? min(1, (s.time - won) * 1.944) : 0
    root.visible = a < 1 && Math.abs(s.p.z - f.z) < 48
    if (!root.visible) return
    root.position.set(f.x, f.y + 1.487 + 0.178 * sin(t * 2.7) + a * 1.749, f.z)
    root.rotation.set(-0.206, 0.229 * sin(t * 1.69) + TAU * a, 0.068 * sin(t * 1.831))
    root.scale.setScalar(1 - a * a)
  }
}

export function paper(scene, sheet) {
  const b = new Craft(scene)
  b.bar(0xffefcf, 0, -0.047, 0, sheet.w, 0.09, sheet.d)
  for (const side of ends) {
    b.bar(gold, side * (sheet.w * 0.5 - 0.087), 0.008, 0, 0.027, 0.02, sheet.d - 0.174)
    b.bar(gold, 0, 0.008, side * (sheet.d * 0.5 - 0.087), sheet.w - 0.174, 0.02, 0.027)
    b.bar(0xffea89, side * sheet.w * 0.5, -0.027, 0, 0.063, 0.078, sheet.d, 0, 'text')
  }
  for (let i = 0; i < 8; i++) {
    const w = 1.864 - 0.479 * cos(i * 3.771) ** 2
    b.bar(0x5966ae, (w - 1.865) * 0.5, 0.008, (i - 3.5) * 0.213, w, 0.019, 0.051)
  }
  const row = b.bar(0xffbc47, 0, 0.021, sheet.d * 0.448, sheet.w - 0.153, 0.026, 0.084, 0, 'text').bake()
  const glow = halo(row, 0, 0.024, 0, 0xffe768, 3.637, 0.65)
  return () => {
    row.visible = !sheet.disabled
    if (row.visible) {
      row.position.set(sheet.x, sheet.y, sheet.z)
      row.scale.x = 0.88 + 0.12 * min(1, (1.88 - sheet.life) * 6.714)
      glow.material.opacity = 0.62 + 0.24 * sin(sheet.life * 8)
      if (sheet.life < 0.68) row.rotation.z = 0.036 * sin(37 * sheet.life)
      else row.rotation.z = 0
    }
  }
}
