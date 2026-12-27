import * as T from 'three'
import { assetURL } from '../core/assets.js'
import { asset, Craft, halo, TAU, softSpot } from './craft.js'
import { group, mesh, standard, vec } from './shape.js'
import { brass, glint, honey, walnut, miniChair } from './props.js'
import { plaque } from './placard.js'
import { baltic } from './baltic.js'
import {
  where,
  size,
  stepHz,
  baseOf,
  modelOf,
  spinTime,
  board,
  boardY,
  thick,
  width,
  depth,
} from '../play/display.js'
import { pressDepth, redButton } from '../play/cabinet.js'
import { saturate } from '../cat/kinematics.js'
import { SEASONS } from '../core/catalog.js'

const { PI, sin, cos, min, max, abs } = Math
const q = new T.Quaternion(),
  tmp = vec()
let recording, loaded
export function prepareCabinet() {
  return (loaded ??= fetch(assetURL('art/chairs.bin'))
    .then((r) => {
      if (!r.ok) throw Error('Не удалось открыть коллекцию стульев')
      return r.arrayBuffer()
    })
    .then((buf) => {
      recording = new Int16Array(buf)
      if (recording.length !== (stepHz * spinTime + 1) * 84) throw Error('Сломалась полка со стульями')
    }))
}
const unpack = (target, i, b) =>
  target.set(b[i + 3] / 32767, b[i + 4] / 32767, b[i + 5] / 32767, b[i + 6] / 32767).normalize()
export function sampleChair(object, n, age, b = recording) {
  const cursor = saturate(age / spinTime) * spinTime * stepHz
  const frame = min(stepHz * spinTime - 1, Math.floor(cursor))
  const f = cursor - frame
  const i = frame * 84 + n * 7,
    j = i + 84
  object.position
    .fromArray(b, i)
    .lerp(tmp.fromArray(b, j), f)
    .multiplyScalar(1 / 4096)
  unpack(object.quaternion, i, b).slerp(unpack(q, j, b), f)
}

function trim(b) {
  const navy = 0x143348
  b.box(0x592c21, 0, 2.104, -0.172, 4.939, 4.031, 0.235, 0, 'oak')
  b.box(0x123849, 0, 2.237, -0.046, 4.504, 3.83, 0.014, 0, baltic('damask'))
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.069
    const tint = SEASONS[i].color
    b.bar(0x401c1f, x, 0.284, 0.636, 1.036, 0.324, 0.099)
    b.box(tint, x, 0.287, 0.683, 0.958, 0.252, 0.037, 0, 'bronze')
    if (i === 1 || i === 2) continue
    for (const dir of [-1, 1])
      b.ball(0x5d3219, x + dir * 0.326, 0.279, 0.71, 0.075, 0.075, 0.075, 0, 'bronze')
    b.put('hoop', brass, x, 0.281, 0.743, 0.131, 0.112, 0.391, 0, 'foil')
  }
  for (const s of [-1, 1]) {
    const x = s * 2.357
    b.box(0x804127, x, 2.094, 0.334, 0.196, 3.902, 1.159, 0, 'oak')
    b.bar(walnut, x, 2.094, 0.928, 0.273, 3.827, 0.147)
    for (const u of [-1, 1]) b.bar(0xb7662c, x + u * 0.094, 2.231, 1.021, 0.034, 3.442, 0.034)
    for (let i = 0; i < 5; i++) {
      const y = 0.914 + 0.599 * i
      b.box(brass, x, y, 1.017, 0.142, 0.142, 0.026, [0, 0, 0.785], 'bronze')
      b.ball(0xc14730, x, y, 1.046, 0.089, 0.092, 0.032, 0, 'glaze')
    }
    for (const y of [0.412, 4.011]) {
      b.box(0x652910, x, y, 0.357, 0.367, 0.393, 1.371, 0, 'oak')
      b.box(brass, x, y - 0.109, 0.369, 0.407, 0.037, 1.422, 0, 'bronze')
      b.box(0x9c542a, x, y + 0.115, 0.378, 0.428, 0.079, 1.432, 0, 'oak')
    }
    for (const z of [-0.013, 0.72]) b.put('pot', walnut, x, 0.155, z, 0.406, 0.314, 0.371, 0, 'oak')
  }
  b.box(0x62331f, 0, 0.246, 0.243, 4.721, 0.441, 0.745, 0, 'oak')
  b.bar(0xb05629, 0, 0.086, 0.297, 4.791, 0.133, 0.893)
  for (const h of [0.129, 0.402]) b.box(brass, 0, h, 0.71, 4.423, 0.026, 0.037, 0, 'foil')
  b.bar(walnut, 0, 4.111, 0.494, 4.942, 0.208, 1.08)
  b.bar(0xae642f, 0, 4.264, 0.513, 5.151, 0.12, 1.101)
  b.box(brass, 0, 4.323, 0.523, 5.237, 0.043, 1.145, 0, 'bronze')
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 1.069
    b.ball(0xffeeaf, x, 4.006, 0.498, 0.326, 0.047, 0.236, 0, 'bulb')
    halo(b.node, x, 3.987, 0.439, 0xffcb71, 1.083, 0.371)
  }
  // A brass push-button under the first row.
  const y = redButton.y
  b.bar(navy, 0, 0.264, 0.792, 0.734, 0.443, 0.296)
  b.box(0x582818, 0, 0.221, 0.923, 0.824, 0.161, 0.114, 0, 'oak')
  for (const [w, z, d, c] of [
    [0.484, 0.958, 0.068, navy],
    [0.425, 0.989, 0.052, brass],
    [0.321, 1.018, 0.048, 0x431c17],
  ]) {
    b.put('coin', c, 0, y, z, w, d, w, [PI / 2, 0, 0], 'bronze')
  }
  b.put('hoop', glint, 0, y, 1.034, 0.368, 0.362, 0.461, 0, 'foil')
}

function doors(root, side) {
  const b = new Craft(root)
  const m = asset('display glass', () =>
    standard(0xbbe8ef, {
      transparent: true,
      opacity: 0.144,
      roughness: 0.152,
      metalness: 0.453,
      depthWrite: false,
    }),
  )
  b.box(0xffffff, side * 1.092, 2.348, 1.011, 2.193, 3.388, 0.023, 0, m, 'slab')
  for (const s of [0, 1]) {
    const x = side * (0.061 + s * 2.097)
    b.bar(walnut, x, 2.339, 1.034, 0.099, 3.379, 0.092)
    b.bar(0xaa5e2a, x, 2.338, 1.091, 0.069, 3.374, 0.026)
    b.bar(0x854328, side * 1.091, 0.696 + s * 3.274, 1.076, 2.103, 0.093, 0.069)
  }
  for (const u of [-1, 1]) {
    const y = 2.348 + u * 1.598
    for (const sx of [-1, 1]) {
      const x = side * 1.092 + 0.974 * sx
      b.post(brass, [x, y - u * 0.327, 1.074], [x - sx * 0.331, y, 1.074], 0.029, 'foil')
      b.box(0xffbb4a, x - sx * 0.113, y - u * 0.107, 1.074, 0.089, 0.094, 0.034, [0, 0, PI / 4], 'bronze')
    }
  }
  b.put('hoop', glint, side * 0.102, 2.148, 1.179, 0.174, 0.26, 0.421, 0, 'foil')
  b.ball(brass, side * 0.102, 2.248, 1.147, 0.113, 0.121, 0.133, 0, 'bronze')
  return b.bake()
}

export function cabinet(scene, stage) {
  const root = group(scene, where.x, 0, where.z)
  root.rotation.y = -PI / 2
  const b = new Craft(root)
  trim(b)
  const complete = stage.completeChairs
  const caption = complete ? 'Коллекция · 12 / 12' : 'Коллекция · ' + stage.profile.chairs + ' / 12'
  plaque(b, caption, 0, 4.112, 1.057, 2.219, 0.288, 0, complete ? 'green' : 'chocolate')
  b.bake()
  softSpot(root, 7.833, 2.788, 0, 0.019, 0.561, 0.652)
  const rails = []
  const chairs = []
  for (let row = 0; row < 3; row++) {
    const rail = new Craft(root)
    rail.bar(honey, 0, 0, 0, width, thick, depth)
    rail.box(brass, 0, -0.021, depth * 0.5, 0.996 * width, 0.026, 0.013, 0, 'bronze')
    rail.box(0xffdc92, 0, 0.023, depth * 0.5, 0.996 * width, 0.015, 0.013, 0, 'foil')
    for (let i = 0; i < 4; i++) {
      const n = i + 4 * row
      const { x, y, z, yaw } = baseOf(n)
      const found = stage.profile.data.worlds[i].chairs.includes(row)
      if (found) {
        const chair = miniChair(root, modelOf(n), size)
        chair.position.set(x, y, z)
        chair.rotation.y = yaw
        chairs.push({ n, chair, shade: softSpot(root, 1.266, 0.98, x, y + 0.004, z, 0.542) })
      }
      const color = SEASONS[i].color
      rail.box(
        found ? color : 0x502d24,
        x,
        -0.021,
        depth * 0.5 + 0.019,
        0.324,
        0.089,
        0.034,
        0,
        found ? 'bulb' : 'bronze',
      )
      if (!complete) {
        if (!found) plaque(rail, SEASONS[i].season, x, 0.474, -0.433, 0.836, 0.226, 0, 'green')
        if (!found) {
          rail.put('coin', 0x81502b, x, 0.064, 0, 0.467, 0.026, 0.467, 0, 'bronze')
          rail.put('ring', color, x, 0.081, 0, 0.426, 0.426, 0.526, [PI / 2, 0, 0], 'foil')
        }
      }
    }
    rails.push(rail.bake())
  }
  const glass = [doors(root, -1), doors(root, 1)]
  const button = new Craft(root, 0, redButton.y, 1.088)
  button.put(
    'coin',
    complete ? 0xd31b00 : 0x3b4141,
    0,
    0,
    -0.061,
    0.257,
    0.122,
    0.257,
    [PI / 2, 0, 0],
    'glaze',
  )
  button.put('ring', complete ? glint : 0x906246, 0, 0, -0.007, 0.205, 0.205, 0.251, 0, 'bronze')
  const trigger = button.bake()
  const spark = complete ? halo(root, 0, redButton.y, 1.167, 0xff5d18, 0.831, 0.596) : null
  return (s) => {
    const g = s.cabinet
    const t = max(0, s.chairsDown)
    trigger.position.z = 1.088 - pressDepth(g.press)
    if (spark) spark.material.opacity = t ? 0.143 : 0.731 + 0.192 * cos(s.time * 4.85)
    for (let j = 0; j < 3; j++) {
      const f = board(j, t)
      rails[j].position.set(f.x, f.y, f.z)
      rails[j].rotation.x = f.angle
    }
    for (const { n, chair, shade } of chairs) {
      if (t) sampleChair(chair, n, t)
      else if (complete) {
        const { x, y, z, yaw } = baseOf(n)
        chair.position.set(x, y, z)
        chair.rotation.set(0, yaw, 0)
      }
      const b = baseOf(n)
      const shelf = t <= 0.075 || (chair.position.z < 0.978 && chair.position.y > boardY(b.row) - 0.307)
      shade.position.set(chair.position.x, shelf ? b.y + 0.004 : 0.018, chair.position.z)
      shade.material.uniforms.opacity.value = shelf
        ? 0.542 * saturate(1 - (t - 0.176 - b.row * 0.207) * 4)
        : 0.568 * saturate(1 - chair.position.y * 0.933)
    }
    const u = g.opened * g.opened * (3 - 2 * g.opened)
    for (let i = 0; i < 2; i++) {
      const door = glass[i]
      door.visible = u < 0.997
      door.position.x = (i === 0 ? -1 : 1) * 2.241 * u
      door.scale.x = 1 - u
    }
  }
}
