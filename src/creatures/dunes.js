import * as T from 'three'
import { Craft, asset, TAU, halo, softSpot } from '../art/craft.js'
import { group, mesh, vec, patch, sat, smooth, standard } from '../art/shape.js'
import { barb, chain, links, barbLength } from '../play/patrol.js'
import { sigil } from './sigil.js'
import { strip, weave } from './linen.js'
import { cloud } from '../world/press.js'
import { impactTime } from '../play/press.js'

const { sin, cos, PI, max, min, atan2 } = Math
const teal = 0x18a39e,
  gold = 0xffb52b,
  navy = 0x172753,
  red = 0xc33124
const axis = vec(0, 0, 1)

export function needle(parent, root) {
  const bones = []
  for (let j = 0; j < links; j++) {
    const b = new Craft(root)
    const k = 1 - j * 0.047
    b.ball(0x441d35, 0, 0, 0, 0.24 * k, 0.238 * k, 0.23 * k, 0, 'glaze')
    if (j === links - 1) {
      b.ball(0xe34c19, 0, 0, 0.028, 0.213, 0.226, 0.237, 0, 'glaze')
      b.put('sprig', gold, 0, 0, barbLength * 0.5, 0.123, barbLength, 0.116, [PI / 2, 0, 0], 'foil')
    } else {
      b.ball(j % 3 === 0 ? red : 0xdc4324, 0, 0, 0.143, 0.264 * k, 0.264 * k, 0.346, 0, 'glaze')
      b.put('coin', gold, 0, 0, 0.164, 0.256 * k, 0.043, 0.256 * k, [PI / 2, 0, 0], 'foil')
      for (const s of [-1, 1])
        b.ball(0xffaa38, s * 0.074 * k, 0.089 * k, 0.098, 0.061, 0.071, 0.074, 0, 'foil')
    }
    bones.push(b.bake())
  }
  const tip = group(bones.at(-1), 0, 0, barbLength)
  const star = halo(tip, 0, 0, 0, 0xff784d, 0.677, 0.781)
  function pose(t, e) {
    const { open, y, z, high } = barb(e, t)
    let p = chain(0, y, z)
    for (const [j, obj] of bones.entries()) {
      const v = chain((j + 1) / links, y, z)
      const a = atan2(p.y - v.y, v.z - p.z)
      obj.position.set(0, p.y, p.z)
      obj.rotation.x = a
      p = v
    }
    star.visible = open > 0.417 || high > 0.016
    star.scale.setScalar(0.597 + 0.192 * sin(t * 21) + 0.468 * open)
  }
  return { tip, pose, effects: sigil(parent, (e) => e.sting) }
}

export function sphereOfRa(parent) {
  const root = group(parent)
  const b = new Craft(root)
  b.ball(gold, 0, 0, 0, 0.667, 0.667, 0.667, 0, 'foil')
  b.put('hoop', navy, 0, 0, 0, 0.682, 0.682, 0.583, [0, PI / 2, 0], 'glaze')
  for (let j = 0; j < 12; j++) {
    const a = (TAU * j) / 12
    b.ball(0x1baab4, 0, 0.339 * sin(a), 0.339 * cos(a), 0.061, 0.061, 0.069, 0, 'glaze')
  }
  for (const s of [-1, 1]) {
    b.put('coin', navy, 0.319 * s, 0, 0, 0.272, 0.059, 0.272, [0, 0, PI / 2], 'foil')
    b.ball(teal, 0.348 * s, 0, 0, 0.046, 0.179, 0.179, 0, 'glaze')
  }
  b.bake()
  const spark = halo(root, 0, 0, 0, 0xffac31, 1.371, 0.574)
  const spot = softSpot(parent, 1.374, 1.374, 0, 0, 0, 0.655)
  return (t, e, on) => {
    const q = e.sun
    root.visible = !!q && on && !e.dead
    spot.visible = root.visible && !q?.dropped
    if (!root.visible) return
    root.position.set(q.x, q.y, q.z)
    spot.position.set(q.x, e.f.y + 0.038, q.z)
    root.rotation.set(q.spin, q.yaw, 0, 'YXZ')
    spark.scale.setScalar(q.returning ? 2.611 : 1.75 + 0.248 * sin(9 * t))
  }
}
export function ripple(parent) {
  const spot = sigil(parent, (e) => e.quake)
  const centre = group(parent)
  const cast = cloud(centre)
  return (t, e, on) => {
    const q = e.quake
    spot(t, e, on)
    centre.visible = !!q && on && q.age >= q.due && !e.dead
    if (!centre.visible) return
    centre.position.set(e.x, e.y, e.z)
    centre.scale.setScalar(0.713)
    cast(impactTime + q.age - q.due)
  }
}
export function looped(parent, hand) {
  const spot = sigil(parent, (e) => e.band)
  const n = 62
  const g = strip(n, () => [0, 0, 0])
  const cloth = mesh(parent, g, weave())
  cloth.frustumCulled = false
  const origin = vec()
  return (t, e, on) => {
    const q = e.band
    spot(t, e, on)
    cloth.visible = !!q && on && !e.dead
    if (!cloth.visible) return
    hand.localToWorld(origin.set(0, -0.021, 0.76))
    const pull = smooth(q.age / q.due)
    const stretch = pull * (1 - smooth((q.age - (q.loose ?? q.due)) / (q.hold ? 100 : 0.348)))
    const v = g.attributes.position
    for (let i = 0; i <= n; i++) {
      const u = i / n
      const a = TAU * (u * 1.57 + t * 0.91)
      const bound = smooth((u - 0.473) / 0.289)
      const d = stretch * smooth(u / 0.678)
      const radius = (q.hold ? 0.463 : 0.727) * bound
      const x = origin.x + (q.x - origin.x + radius * sin(a)) * d
      const z = origin.z + (q.z - origin.z + radius * cos(a)) * d
      const y =
        origin.y +
        (e.y + 0.318 + 0.274 * bound * (u - 0.5) - origin.y) * d +
        0.149 * sin(7 * u + t * 4) * sin(PI * u)
      for (let j = 0; j <= 10; j++) {
        const w = (j / 10 - 0.5) * 0.117
        v.setXYZ(i * 11 + j, x + 0.041 * w * sin(a), y + w, z + w * 0.351 * cos(a))
      }
    }
    v.needsUpdate = true
    g.computeVertexNormals()
  }
}
