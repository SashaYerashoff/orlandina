import { carvedBody } from '../art/cast.js'
import { plush } from './fibres.js'
import { assetURL } from '../core/assets.js'
import * as T from 'three'
import { makeHead } from './head.js'
import { makeSkinGeometry } from './skin.js'
import { CatRig } from './rig.js'
import { color, group, mesh, patch, sat, standard, sweep, vec } from '../art/shape.js'
import { softSpot, TAU } from '../art/craft.js'
import { clamp } from './kinematics.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, abs, atan2, PI } = Math
// Tapered tufts, rooted just below the skin, catch rim light. Skip eye and nose area.
function fringe(base, n, len = 1, face = false) {
  const pos = base.geometry.attributes.position
  const normal = base.geometry.attributes.normal
  const points = [],
    colors = [],
    norms = [],
    indices = [],
    weights = []
  const rng = randomSeed(32144)
  const p = vec(),
    u = vec(),
    f = vec(),
    r = vec(),
    tip = vec(),
    temp = vec()
  const index = base.geometry.index
  const baseShade = color(0xb9a7be),
    highlight = color(0xdac6d5)
  for (let i = 0; i < n; i++) {
    const k = Math.floor(pos.count * rng())
    p.fromBufferAttribute(pos, k)
    u.fromBufferAttribute(normal, k)
    if (!base.isSkinnedMesh && index) {
      const root = Math.floor((rng() * index.count) / 3) * 3
      const a = index.getX(root),
        b = index.getX(root + 1),
        c = index.getX(root + 2)
      const w = Math.sqrt(rng()),
        v = rng()
      for (const [target, attribute] of [
        [p, pos],
        [u, normal],
      ]) {
        target
          .fromBufferAttribute(attribute, a)
          .multiplyScalar(1 - w)
          .addScaledVector(temp.fromBufferAttribute(attribute, b), w * v)
          .addScaledVector(temp.fromBufferAttribute(attribute, c), w * (1 - v))
      }
      u.normalize()
    }
    if (!u.lengthSq() || (face === true && p.z < -0.16 && abs(p.x) < 0.376 && p.y < 0.179 && p.y > -0.28))
      continue
    f.set(0.2 * p.x, -0.74, 0.38 + rng() * 0.19)
    if (face === true) f.set(p.x * 1.387, p.y + 0.061 + rng() * 0.106, p.z * 0.476 + 0.344)
    if (face === 'ear') f.set(0.151 * (rng() - 0.5), 0.267 + rng() * 0.661, 0.037)
    f.addScaledVector(u, -u.dot(f))
    f.addScaledVector(u, 0.223 + rng() * 0.294).normalize()
    r.crossVectors(u, f)
      .normalize()
      .multiplyScalar(0.0021 + 0.0017 * rng())
    p.addScaledVector(u, -0.0046)
    tip.copy(p).addScaledVector(f, len * (0.016 + rng() * 0.028) * (face === true && p.y > 0.34 ? 0.676 : 1))
    points.push(...p.add(r).toArray(), ...p.addScaledVector(r, -2).toArray(), ...tip.toArray())
    colors.push(...baseShade.toArray(), ...baseShade.toArray(), ...highlight.toArray())
    for (let j = 0; j < 3; j++) {
      norms.push(...u.toArray())
      if (base.isSkinnedMesh) {
        const { skinIndex, skinWeight } = base.geometry.attributes
        for (let d = 0; d < 4; d++) {
          indices.push(skinIndex.getComponent(k, d))
          weights.push(skinWeight.getComponent(k, d))
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  for (const [name, arr] of [
    ['position', points],
    ['color', colors],
    ['normal', norms],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(arr, 3))
  const m = standard(0xffffff, { vertexColors: true, side: T.FrontSide, roughness: 0.93 })
  let layer
  if (base.isSkinnedMesh) {
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    layer = new T.SkinnedMesh(g, m)
    base.parent.add(layer)
    layer.bind(base.skeleton, base.bindMatrix)
    layer.frustumCulled = false
    layer.receiveShadow = true
  } else layer = mesh(base, g, m)
  layer.material.depthWrite = false
  layer.material.transparent = true
  layer.material.opacity = face ? 0.626 : 0.708
  layer.renderOrder = 3
  layer.castShadow = false
  return layer
}
let seated
export function prepareSeat() {
  return (seated ??= fetch(assetURL('art/lilac.skin'))
    .then((r) => {
      if (!r.ok) throw Error('Не удалось загрузить Маз для мансарды')
      return r.arrayBuffer()
    })
    .then((arr) => {
      form = carvedBody(arr)
      form.userData.shared = true
      return form
    }))
}
let form
export function makeMaz(parent) {
  const root = group(parent),
    body = group(root)
  root.name = 'Maz Kanata'
  const coat = plush(false)
  const wrap = plush(false)
  wrap.vertexColors = true
  const trunk = mesh(body, form, wrap)
  fringe(trunk, 13934, 0.92)
  const tail = sweep(
    [
      [0, 0.19, 0.52],
      [0.292, 0.141, 0.71],
      [0.543, 0.121, 0.537],
      [0.579, 0.144, 0.012],
      [0.564, 0.138, -0.323],
      [0.442, 0.132, -0.539],
      [0.363, 0.121, -0.623],
      [0.272, 0.124, -0.659],
    ],
    (v) => (0.128 - 0.018 * v) * Math.sqrt(sat((1 - v) * 17)),
    52,
    20,
  )
  const curl = mesh(body, tail, coat)
  fringe(curl, 1914, 1.214)
  const face = makeHead(body, { maz: true })
  comb(face)
  face.node.position.set(0, 1.594, -0.208)
  softSpot(root, 1.62, 2.25, 0, 0.012, 0.08, 0.65)
  function pose(t, target = 0, talk = 0, tilt = 0, reaction) {
    const age = 4.76 - talk
    const pulse = (a, b) => sin(PI * sat((age - a) / (b - a))) ** 2
    const blink = reaction?.blink ?? (talk ? pulse(2.664, 3.319) : sat(1 - abs((t % 5.2) - 0.84) * 5.82))
    const breath = sin(t * 2.7 + 0.1)
    const speech = pulse(0.022, 0.434) + 0.628 * pulse(0.264, 0.758)
    const nod = pulse(0.32, 0.998) + 0.67 * blink
    body.scale.y = 1 + 0.0068 * breath
    face.node.rotation.set(
      -0.055 + breath * 0.017 + speech * 0.082 + tilt - 0.057 * nod,
      target,
      0.035 * sin(t * 0.71) - 0.1 * sat(talk),
    )
    face.pose({
      t,
      blink,
      call: 0.484 * speech,
      alert: 0.013 + 0.19 * sat(talk),
      focus: clamp(-target, -0.78, 0.78),
      pitch: -0.364,
      earBack: reaction?.ears ?? 0.039,
    })
    curl.rotation.y = 0.048 * sin(t * 2.3) + 0.059 * sat(talk)
    curl.rotation.x = -0.028 * sin(t * 1.7)
  }
  pose(0)
  return { root, body, face, pose }
}

function comb(face) {
  const head = face.node.children[0]
  head.material.dispose()
  head.material = plush(true)
  fringe(head, 16236, 0.867, true)
  for (const ear of face.ears) fringe(ear.children[0], 1761, 0.971, 'ear')
  face.node.scale.set(1.081, 1.081, 1.038)
}
let skin
export function prepareMaz() {
  return (skin ??= fetch(assetURL('art/maz.skin'))
    .then((r) => {
      if (!r.ok) throw Error('Не удалось загрузить модель Маз')
      return r.arrayBuffer()
    })
    .then(makeSkinGeometry))
}
export async function makeWalkingMaz(parent) {
  const geometry = await prepareMaz()
  geometry.userData.shared = true
  const rig = new CatRig(geometry, { maz: true, coat: plush(false, 0xb7a6bb) })
  comb(rig.face)
  fringe(rig.skin, 7133, 1.052)
  fringe(rig.tailSkin, 1642, 0.83)
  rig.root.scale.set(1.04, 0.867, 0.991)
  if (parent) parent.add(rig.root)
  rig.pose({})
  return rig
}
