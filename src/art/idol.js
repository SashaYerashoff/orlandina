import { carvedBody } from './cast.js'
import * as T from 'three'
import { assetURL } from '../core/assets.js'
import { faceShape, makeEar } from '../cat/head.js'
import { baltic } from './baltic.js'
import { asset, TAU } from './craft.js'
import { color, patch, standard, sweep, table } from './shape.js'
import { sculpture } from './sculpture.js'

const { PI, sin, cos, pow, abs } = Math
const black = 0x100f27,
  gold = 0xffbb39,
  lapis = 0x153782,
  jade = 0x079395
let waiting, idol
export function preloadSculpture() {
  return (waiting ??= (async () => {
    const r = await fetch(assetURL('art/bastet.skin'))
    if (!r.ok) throw new Error('Не удалось открыть скульптуру')
    idol = carve(await r.arrayBuffer())
    for (const g of idol) g.userData.shared = true
  })().catch((e) => {
    waiting = null
    throw e
  }))
}
const eyeLine = (u) => 0.106 * u - 0.053
const eyeWidth = (u) => 0.058 * pow(sin(u * PI), 0.791)
function kohl(jewel, front, s) {
  const { line, coat, ball } = jewel
  function along(u, v) {
    const x = (0.052 + 0.264 * u) * s
    const y = eyeLine(u) + (v * 2 - 1) * eyeWidth(u)
    return [x, y, front(x, y) - 0.011 - 0.034 * sin(u * PI) * sin(v * PI)]
  }
  const spot = (u, v) => {
    const p = along(u, v)
    p[2] -= 0.003
    return p
  }
  const edge = [],
    lower = [],
    brow = []
  for (let i = 0; i <= 26; i++) {
    const u = i / 26
    edge.push(along(u, 1))
    lower.push(along(u, 0))
    const y = eyeLine(u) + eyeWidth(u) + 0.05
    const x = s * (0.056 + 0.265 * u)
    brow.push([x, y, front(x, y) - 0.004])
  }
  for (let i = 1; i <= 5; i++) {
    const v = i / 5
    const x = (0.316 + 0.039 * v) * s,
      y = 0.053 + v * 0.046
    edge.push([x, y, front(x, y) - 0.012])
  }
  line(edge, (t) => 0.002 + 0.016 * sin(PI * t) ** 0.54, black, 44, 7)
  line(lower, (t) => 0.003 + 0.005 * sin(PI * t), black, 29, 6)
  line(brow, (t) => 0.003 + 0.006 * sin(PI * t), lapis, 29, 6)
  coat(
    patch(
      30,
      10,
      (u, v) => {
        const col = color(0xff9d20).lerp(color(0xffed93), 0.218 + 0.76 * (1 - v))
        return [...along(u, v), col]
      },
      s > 0,
    ),
  )
  coat(
    patch(
      12,
      13,
      (u, v) => {
        const w = sin(PI * v) ** 0.814
        return spot(0.492 + (u - 0.5) * 0.183 * w, 0.042 + 0.956 * v)
      },
      s > 0,
    ),
    black,
  )
  ball(spot(0.46, 0.693), [0.0115, 0.011, 0.008], 0xfffce9)
  ball(spot(0.565, 0.442), [0.004, 0.004, 0.004], 0xffedc1)
}
function face(stone, jewel) {
  const { head, front } = faceShape(false, true)
  stone.coat(head)
  for (const s of [-1, 1]) {
    const node = makeEar(null, s, false, true)
    node.rotation.set(0.04, -s * 0.24, -s * 0.18)
    node.updateMatrix()
    stone.coat(node.children[0].geometry.applyMatrix4(node.matrix))
    node.children[0].material.dispose()
    kohl(jewel, front, s)
    const points = []
    for (let i = 0; i < 16; i++) {
      const t = i / 15,
        x = s * 0.162 * t,
        y = -0.238 - 0.026 * sin(PI * t) + 0.004 * t
      points.push([x, y, front(x, y) - 0.003])
    }
    jewel.line(points, (t) => 0.0052 - 0.0044 * t, 0x74331b, 20, 6)
  }
  const shape = [
    [-0.049, 0.002, 0.013],
    [-0.029, 0.026, 0.041],
    [0.007, 0.064, 0.039],
    [0.027, 0.073, 0.028],
    [0.039, 0.054, 0.012],
    [0.041, 0.001, 0.005],
  ]
  const y = -0.166,
    z = front(0, y) + 0.002
  jewel.coat(
    patch(
      32,
      16,
      (u, v) => {
        const a = TAU * (u - 0.5),
          h = v * 0.09 - 0.049
        const x = sin(a) * table(shape, h, 1)
        return [x, y + h + 2.01 * x * x, z - cos(a) * table(shape, h, 2) + 0.18 * abs(x)]
      },
      true,
      true,
    ),
    0xb54420,
  )
  jewel.line(
    [
      [0, y - 0.044, z - 0.021],
      [0, y - 0.061, z + 0.004],
      [0, -0.238, front(0, -0.238) - 0.003],
    ],
    0.005,
    0x753118,
    9,
    6,
  )
  for (const s of [-1, 1]) jewel.ball([s * 0.038, y - 0.001, z - 0.026], [0.014, 0.006, 0.007], 0x42161b)
  jewel.ball([0, 0.237, front(0, 0.237) - 0.009], [0.034, 0.063, 0.029], gold)
  jewel.ball([0, 0.237, front(0, 0.237) - 0.027], [0.023, 0.047, 0.021], jade)
}
function pectoral({ coat, line, ball }) {
  // Inclined rings follow the neck and widen over the shoulder blades.
  function ring(u, v, d = 0) {
    const a = TAU * u
    const x = sin(a) * (0.416 - 0.126 * v + d)
    const z = 0.219 + 0.031 * v + cos(a) * (0.369 - 0.059 * v + d)
    return [x, 1.399 + 0.247 * v - (z - 0.16) * 0.67, z]
  }
  coat(
    patch(64, 5, (u, v) => ring(u, v), false, true),
    0xb66425,
  )
  for (const [low, high, tint] of [
    [0.013, 0.435, gold],
    [0.471, 0.991, lapis],
  ]) {
    const n = 28
    for (let i = 0; i < n; i++) {
      const c = tint === lapis && i % 7 === 3 ? jade : tint
      coat(
        patch(4, 3, (u, v) => {
          const crest = 0.008 + 0.006 * sin(u * PI) * sin(v * PI)
          const rgb = color(c).multiplyScalar(0.67 + 0.39 * sin(u * PI) * (0.8 + 0.24 * v))
          return [...ring((i + 0.07 + 0.86 * u) / n, low + v * (high - low), crest), rgb]
        }),
        c,
      )
    }
  }
  for (const v of [0, 0.45, 1]) {
    const path = Array.from({ length: 64 }, (_, i) => ring(i / 64, v, 0.009))
    coat(sweep(path, 0.0152, 64, 7, true), 0xffcf54)
  }
  ball([0, 1.213, 0.578], [0.111, 0.139, 0.043], 0xffb835)
  ball([0, 1.214, 0.602], [0.085, 0.114, 0.046], lapis)
  ball([-0.024, 1.238, 0.637], [0.036, 0.051, 0.011], 0x377fdd)
}
export function carve(buffer) {
  const stone = sculpture(),
    jewels = sculpture()
  face(stone, jewels)
  const crown = new T.Matrix4()
    .makeRotationY(PI)
    .multiply(new T.Matrix4().makeRotationX(0.216))
    .scale(new T.Vector3(1.196, 1.196, 1.196))
    .setPosition(0, 1.951, 0.305)
  const limestone = sculpture(),
    metal = sculpture()
  limestone.coat(carvedBody(buffer))
  limestone.coat(stone.combine().applyMatrix4(crown))
  limestone.line(
    [
      [0, 0.29, -0.833],
      [0.311, 0.123, -0.927],
      [0.548, 0.081, -0.724],
      [0.604, 0.075, -0.291],
      [0.567, 0.07, 0.092],
      [0.463, 0.061, 0.469],
      [0.376, 0.051, 0.746],
      [0.285, 0.043, 0.818],
      [0.219, 0.034, 0.814],
    ],
    (t) => 0.093 - 0.052 * t,
    0xfffcf8,
    49,
    10,
  )
  limestone.ball([0.219, 0.036, 0.814], [0.041, 0.039, 0.041])
  metal.coat(jewels.combine().applyMatrix4(crown))
  pectoral(metal)
  return [limestone.combine(), metal.combine()]
}
export function bastet(builder, x, y, z, size, angle, tint) {
  const b = builder.at(x, y, z, angle, size)
  const [body, ornament] = idol
  const material = asset('enamelled collar', () =>
    standard(0xffffff, { vertexColors: true, metalness: 0.218, roughness: 0.256 }),
  )
  b.put(body, tint, 0, 0, 0, 1, 1, 1, 0, baltic(tint === 0xffb937 ? 'goldstone' : 'fossil'))
  b.put(ornament, 0xffffff, 0, 0, 0, 1, 1, 1, 0, material)
}
