import * as T from 'three'
import { asset, Craft, TAU } from './craft.js'
import { mesh } from './shape.js'
import { gold, steel, needle } from './north.js'
import { powder } from './frost.js'

const { PI, sin, cos } = Math
function dial() {
  return asset('Winter station dial', () => {
    const face = document.createElement('canvas')
    face.width = face.height = 512
    const c = face.getContext('2d')
    const tint = c.createRadialGradient(232, 233, 72, 256, 256, 256)
    tint.addColorStop(0, '#fffae2')
    tint.addColorStop(0.79, '#ffde97')
    tint.addColorStop(1, '#da994b')
    c.translate(256, 256)
    c.fillStyle = tint
    c.fillRect(-256, -256, 512, 512)
    c.fillStyle = c.strokeStyle = '#481b23'
    const ring = (r, w) => {
      c.beginPath()
      c.arc(0, 0, r, 0, TAU)
      c.lineWidth = w
      c.stroke()
    }
    ring(243, 6)
    ring(233, 2)
    ring(121, 1)
    for (let i = 0; i < 60; i++) {
      c.save()
      c.rotate((i * PI) / 30)
      c.fillRect(i % 5 ? -2 : -5, -229, i % 5 ? 4 : 10, i % 5 ? 17 : 28)
      c.restore()
    }
    c.font = '800 61px Alegreya, Georgia, serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let j = 1; j <= 12; j++) {
      c.fillText(String(j), 163 * sin((TAU * j) / 12), -163 * cos((TAU * j) / 12))
    }
    c.font = '600 28px Alegreya, Georgia, serif'
    c.fillText('YÖJUNA', 0, 64)
    const map = new T.CanvasTexture(face)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    map.userData.shared = true
    return new T.MeshBasicMaterial({ map, toneMapped: false })
  })
}

function hand(o, length, breadth, z, c) {
  const g = asset('timetable hand', () => {
    const p = new T.Shape()
    p.moveTo(0, 1.08)
    p.lineTo(-0.64, 0.817)
    p.lineTo(-0.41, 0.664)
    p.lineTo(-0.31, -0.23)
    p.quadraticCurveTo(0, -0.309, 0.31, -0.23)
    p.lineTo(0.41, 0.664)
    p.lineTo(0.64, 0.817)
    p.closePath()
    return new T.ShapeGeometry(p)
  })
  const mat = asset('timetable hand ' + c, () => new T.MeshBasicMaterial({ color: c, toneMapped: false }))
  const h = mesh(o, g, mat, 0, 0, z)
  h.scale.set(breadth, length, 1)
  h.castShadow = h.receiveShadow = false
  return h
}

// The station clocks run from one shared time, including on the way back.
export function timetable(parent, x, z) {
  const b = new Craft(parent, x, 3.027, z)
  const q = [PI / 2, 0, 0]
  b.put('coin', steel, 0, 0, 0, 1.517, 0.253, 1.512, q, 'bronze')
  b.put('hoop', gold, 0, 0, 0.135, 1.544, 1.538, 1.527, 0, 'foil')
  b.put('coin', 0xfff0cc, 0, 0, 0.142, 1.368, 0.031, 1.37, q)
  b.put('ring', needle, 0, 0, 0.176, 1.349, 1.349, 1.324, 0, 'glaze')
  b.put(
    asset('ivory clock face', () => new T.CircleGeometry(0.646, 48)),
    0xffffff,
    0,
    0,
    0.195,
    1,
    1,
    1,
    0,
    dial(),
    false,
  )
  b.put('berry', gold, 0, 0, 0.311, 0.143, 0.141, 0.182, 0, 'foil')
  b.put('pot', gold, 0, 0.751, 0, 0.191, 0.184, 0.197, 0, 'bronze')
  b.put('berry', gold, 0, 0.884, 0, 0.19, 0.227, 0.197, 0, 'foil')
  b.put('pot', bronze, 0, -0.821, 0, 0.237, 0.148, 0.367, 0, 'bronze')
  b.put('berry', gold, 0, -0.946, 0, 0.172, 0.252, 0.174, 0, 'foil')
  b.box(0xfffaf4, -0.157, 0.692, -0.009, 0.908, 0.184, 0.338, [0, 0, 0.228], powder(), 'cushion')
  const hour = hand(b.node, 0.367, 0.101, 0.224, 0x243140)
  const minute = hand(b.node, 0.497, 0.073, 0.249, 0x152737)
  const second = hand(b.node, 0.546, 0.034, 0.276, 0xa21c21)
  b.bake()
  return (t) => {
    const v = t + 22 * 3600 + 8 * 60 + 17
    hour.rotation.z = (-TAU * v) / 43200
    minute.rotation.z = (-TAU * v) / 3600
    // A small recoil in the escapement on the tick.
    const ms = v % 1
    const kick = 1 - Math.exp(-ms * 37) * cos(51 * ms)
    second.rotation.z = (-TAU * (Math.floor(v) + kick - 1)) / 60
  }
}
const bronze = 0x9b491f
