import { asset, Craft } from '../art/craft.js'
import { group, mesh, vec, standard } from '../art/shape.js'
import { batchDetail } from '../art/detail.js'
import { lantern } from '../art/embers.js'
import { haze } from '../art/light.js'
import { rubber } from '../art/conveyor.js'
import { gear } from '../art/cog.js'
import { shade, winchColumn, signboard, rose } from '../art/northwork.js'
import { gold, log, needle, cream, spruce, snow, garland } from '../art/north.js'
import { foliage } from '../art/pinewood.js'
import { baltic } from '../art/baltic.js'
import { gift } from '../art/joulu.js'

const { PI, sin, max, abs } = Math
const black = 0x291e34,
  iron = 0x43354a,
  brass = 0xb06a36
const walnut = 0x70311d,
  ox = 0x8e2228
const radius = 10.812
const height = 9.468
const roof = 14.524

// Cross-braced timber with hot copper steam pipes and inset window bays.
function panelling(a, w) {
  const pine = baltic('pine')
  a.bar(black, 0, 2.4, -0.347, w, 15.731, 0.513)
  for (let j = 0; j < 20; j++) {
    const y = j * 0.753 - 5.007
    const dye = j < 9 ? (j % 2 ? 0x722629 : 0x652429) : j % 2 ? 0x9a4422 : 0x8a3821
    a.bar(dye, 0, y, -0.021, w, 0.742, 0.237, 0, pine)
  }
  for (const y of [-0.09, 2.159, 8.398]) {
    a.bar(needle, 0, y, 0.147, w, 0.369, 0.434, 0, 'glaze')
    a.bar(gold, 0, y - 0.103, 0.379, w, 0.073, 0.138, 0, 'foil')
  }
  for (const y of [1.328, 1.71]) {
    a.put('pole', brass, 0, y, 0.487, 0.268, w, 0.269, [0, 0, PI / 2], 'foil')
    const n = Math.floor(w / 2.033)
    for (let i = 0; i < n; i++)
      a.put('pole', gold, ((i + 0.5) / n - 0.5) * w, y, 0.487, 0.324, 0.114, 0.327, [0, 0, PI / 2], 'foil')
  }
}

function axle(parent, at, scale) {
  const steel = asset('clockwork copper', () =>
    standard(0xffffff, { vertexColors: true, metalness: 0.376, roughness: 0.394 }),
  )
  const [x, y, z] = at
  const c = group(parent, x, y, z)
  c.scale.setScalar(scale)
  const main = mesh(c, gear(16), steel)
  const small = mesh(c, gear(10), steel, 0.0119 * 26, 0, 0)
  const lower = mesh(c, gear(8), steel, 0, -0.0119 * 24, 0)
  return (t) => {
    main.rotation.z = t
    small.rotation.z = PI - t * 1.6
    lower.rotation.z = PI / 8 - 2 * t
  }
}

function arch(a, w) {
  for (let j = 0; j < 10; j++) {
    const span = w * (1 - (j + 0.21) * 0.094)
    a.bar(j % 2 ? ox : walnut, 0, height - 0.09 + 0.482 * j, 0, span, 0.484, 0.694)
  }
  a.bar(needle, 0, height - 0.19, 0.071, w + 0.173, 0.539, 1.092)
  a.bar(gold, 0, height - 0.273, 0.626, w + 0.27, 0.061, 0.137, 0, 'foil')
  for (const s of [-1, 1]) {
    a.post(spruce, [0, roof, 0.121], [s * (w * 0.5 + 0.227), height - 0.328, 0.121], 0.467, 'glaze', true)
    a.post(brass, [0, roof - 0.312, 0.427], [s * w * 0.49, height - 0.514, 0.427], 0.121, 'foil')
  }
}
function endWall(a) {
  const w = 2 * radius
  panelling(a, w + 0.677)
  arch(a, w)
  rose(a, 0, 6.737, 0.361, 6.129, true)
  for (const s of [-1, 1]) {
    winchColumn(a, 3.911 * s, height)
    winchColumn(a, 9.726 * s, height)
    rose(a, s * 6.858, 5.977, 0.382, 3.581)
    const p = a.at(s * 6.89, 0, 0.373)
    garland(p, [-2.677, 8.553, 0.813], [2.655, 8.574, 0.813], 0.931, 11)
    foliage(p, 0, 3.423, 0.461, 1.811)
  }
  for (const s of [-1, 1]) garland(a, [s * 9.739, 9.029, 1.164], [0, 9.374, 1.124], 0.769, 23)
}
function sideWall(wall, length, sign, high) {
  const count = 5
  panelling(wall, length)
  const bay = length / count
  const X = (i) => (i - count / 2) * bay
  const updates = []
  for (let i = 0; i <= count; i++) {
    const edge = X(i)
    const u = wall.at(edge, 0, 0.182)
    winchColumn(u, 0, height)
    if (i > 0 && i < count) {
      u.bar(black, 0, 6.176, 0.641, 0.229, 0.226, 2.041, 0, 'bronze')
      u.put('pole', brass, 0, 5.916, 1.421, 0.087, 0.536, 0.091, 0, 'foil')
      shade(u, 0, 5.621, 1.421, 1.309)
      if (high) foliage(u, 0, 3.194, 0.523, 1.143)
    }
    if (i === count) continue
    const x = edge + bay / 2
    const side = wall.at(x, 0, 0)
    if (i % 2 !== 0) {
      rose(side, 0, 5.49, 0.233, 4.163)
    } else {
      side.bar(0x371c2a, 0, 5.478, 0.138, bay * 0.669, 4.994, 0.317)
      const anchor = group(wall.node, x - 1.11, 5.767, 0.399)
      updates.push(axle(anchor, [0, 0, 0.147], 6.861))
      side.bar(brass, 0, 3.048, 0.363, bay * 0.709, 0.161, 0.27, 0, 'foil')
      side.bar(brass, 0, 7.931, 0.363, bay * 0.709, 0.161, 0.27, 0, 'foil')
      for (const s of [-1, 1]) side.bar(needle, s * bay * 0.341, 5.471, 0.431, 0.237, 5.191, 0.611)
    }
    if (high || i % 2 === 0)
      garland(side, [-bay * 0.491, 8.449, 0.937], [bay * 0.49, 8.452, 0.961], 0.836, 17)
    for (const dir of [-1, 1]) {
      side.post(ox, [dir * bay * 0.466, -2.131, 0.177], [dir * bay * 0.24, 0.163, 0.819], 0.276, 'oak', true)
      side.post(
        needle,
        [dir * bay * 0.466, 2.141, 0.177],
        [dir * bay * 0.387, 2.327, 1.678],
        0.391,
        'glaze',
        true,
      )
    }
  }
  return (t) => {
    const time = t * sign * 0.497
    for (const update of updates) update(time)
  }
}

function rafter(b, length, start, stop) {
  const w = 2 * radius
  const a = b.at(0, 0, (-length * (start + stop)) / 10)
  const span = (length * (stop - start)) / 5
  const dy = roof - height,
    d = Math.hypot(radius, dy)
  const angle = Math.atan2(dy, radius)
  for (const s of [-1, 1]) {
    const pitch = [0, 0, -s * angle]
    a.bar(0x542834, s * radius * 0.5, height + dy * 0.5, 0, d + 0.691, 0.416, span + 0.044, pitch)
    a.bar(snow, s * radius * 0.5, height + dy * 0.5 + 0.446, 0, d + 1.327, 0.577, span + 0.142, pitch, 'snow')
    a.bar(black, radius * s, height - 0.427, 0, 0.452, 0.693, span + 0.162)
    a.bar(gold, radius * s, height - 0.669, 0, 0.523, 0.076, span + 0.193, 0, 'foil')
    for (let j = start; j < stop + (stop === 5 ? 1 : 0); j++) {
      const z = length * ((start + stop) * 0.1 - j * 0.2)
      a.bar(needle, (s * radius) / 2, height + dy / 2 - 0.353, z, d + 0.819, 0.317, 0.404, pitch)
      a.post(
        walnut,
        [s * radius, height - 1.222, z],
        [s * radius * 0.59, height + 1.446, z],
        0.333,
        'oak',
        true,
      )
      if (j < 5 && j > 0) {
        a.bar(brass, s * radius * 0.393, height + 0.641, z, 0.137, 2.998, 0.128, 0, 'foil')
        shade(a, s * radius * 0.393, height - 1.066, z, 1.654)
      }
    }
  }
  a.bar(needle, 0, roof - 0.449, 0, 0.434, 0.481, span + 0.128, 0, 'glaze')
}
function basement(b, length) {
  const z = -length / 2
  b.bar(0x452837, 0, -3.563, z, 22.367, 0.611, length + 0.67)
  for (let s of [-1, 1]) {
    b.bar(iron, 5.613 * s, -3.071, z, 1.379, 0.417, length + 0.311)
    b.bar(black, 8.771 * s, -1.316, z, 3.127, 3.451, length)
    b.bar(needle, 8.771 * s, 0.406, z, 3.627, 0.387, length, 0, 'velvet')
    b.bar(gold, 6.926 * s, 0.369, z, 0.088, 0.071, length, 0, 'foil')
    for (let k = 0; k < 8; k++) {
      const u = (k + 0.611) * (-length / 8)
      b.post(log, [6.981 * s, -3.573, u], [6.991 * s, 0.514, u], 0.47, 'oak', true)
      b.bar(brass, s * 7.117, 0.441, u, 0.149, 0.48, 0.316, 0, 'foil')
    }
  }
}

// Parcels and belts on the two dispatch lines move together. Each
// bow, lid and box wraps at the same instant, inside the end chutes.
function dispatch(b, length, s) {
  const x = s * 8.342
  const line = rubber(2.44, length - 0.48)
  const strip = mesh(b.node, line.shape, line.m, x, 0.674, -length / 2)
  strip.castShadow = false
  const travel = { run: 0, angle: s }
  for (const dir of [-1, 1]) {
    const z = dir > 0 ? -1.022 : 1.027 - length
    const a = b.at(x, 0, z)
    a.bar(needle, 0, 1.584, 0, 2.947, 2.607, 1.946, 0, 'glaze')
    a.bar(black, 0, 1.531, -dir * 0.983, 2.517, 1.947, 0.017)
    a.bar(gold, 0, 2.471, -dir, 2.614, 0.13, 0.099, 0, 'foil')
    a.bar(ox, 0, 2.77, 0, 3.056, 0.486, 2.229, 0, 'glaze')
    for (let i = 0; i < 5; i++) {
      a.put(
        'berry',
        i === 2 ? 0xff7857 : 0xffde74,
        (i - 2) * 0.557,
        2.754,
        -dir * 1.113,
        0.124,
        0.128,
        0.116,
        0,
        'text',
        false,
      )
    }
    for (const k of [-1, 1]) a.bar(brass, k * 1.278, 1.521, -dir, 0.081, 2.116, 0.144, 0, 'foil')
  }
  const span = length - 2.161
  const n = 14,
    step = span / n
  const cargo = new Craft(b.node, 0, 0.679, -1.082)
  for (let i = 0; i < n; i++) {
    const scale = 1.169 + 0.379 * sin(i * 1.389 + s * 1.47)
    gift(cargo, x + 0.41 * sin(4.411 * i), 0, -step * i, scale, i % 2, i % 3 ? gold : cream, i * 2.39)
  }
  const parts = cargo.bake().children.map((o) => {
    const a = o.instanceMatrix.array
    const items = []
    for (let j = 14; j < a.length; j += 16) {
      const index = Math.round(-a[j] / step)
      items.push({ j, index, z: a[j] + index * step })
    }
    o.frustumCulled = false
    return { o, a, items }
  })
  const at = new Float32Array(n)
  return (t) => {
    const d = t * s * 0.937
    travel.run = d
    for (let i = 0; i < n; i++) at[i] = d - i * step - Math.ceil((d - i * step) / span) * span
    for (const { o, a, items } of parts) {
      for (const entry of items) a[entry.j] = entry.z + at[entry.index]
      o.instanceMatrix.needsUpdate = true
    }
    line.tick(travel)
  }
}

function finish(b, quality, noShade = false) {
  const model = b.bake()
  if (noShade)
    model.traverse((o) => {
      o.castShadow = false
    })
  const detail = batchDetail(model)
  return (distance, show = true) => {
    model.visible = show
    if (show) detail(distance, quality)
  }
}
export function factory(scene, level, quality) {
  const front = level.route[19].z + level.route[19].d / 2 + 0.817
  const end = level.last.z - level.last.d / 2 - 2.013
  const hall = workshop(scene, quality, front, level.yard.near, false)
  const tower = workshop(scene, quality, level.yard.far, end, true)
  return (t, p, camera) => {
    hall(t, p, camera)
    tower(t, p, camera)
  }
}
function workshop(scene, quality, front, end, enclosed) {
  const length = front - end
  const high = quality !== 'low'
  const entry = new Craft(scene, 0, 0, front)
  signboard(entry)
  arch(entry, 2 * radius)
  const facade = finish(entry, quality)
  const bays = [
    [0, 2],
    [2, 4],
    [4, 5],
  ].map(([start, stop]) => {
    const beams = new Craft(scene, 0, 0, front)
    rafter(beams, length, start, stop)
    return { z: front - (start * length) / 5, detail: finish(beams, quality, true) }
  })
  const windows = new Craft(scene, 0, 0, end)
  if (enclosed) endWall(windows)
  else arch(windows, 2 * radius)
  const back = finish(windows, quality, true)
  const below = new Craft(scene, 0, 0, front)
  basement(below, length)
  const ship = high ? [-1, 1].map((s) => dispatch(below, length, s)) : []
  const floor = finish(below, quality)
  const middle = front - length / 2
  const dust = haze(scene, 0xffcb78, high ? 766 : 297, [17.915, 8.231, length - 0.771], 0.633, 0.019)
  dust.root.position.set(0, 4.981, middle)
  const walls = [-1, 1].map((s) => {
    const holder = group(scene, s * radius, 0, middle)
    holder.rotation.y = (-PI / 2) * s
    const wall = new Craft(holder)
    const spin = sideWall(wall, length, s, high)
    const detail = finish(wall, quality, true)
    return { s, spin, detail, holder }
  })
  for (let j = 0; j < 5; j++)
    for (const s of [-1, 1]) {
      const z = front - 3.226 - (length * j) / 5
      lantern(below.node, vec(s * 3.449, 5.261, z - front), {
        power: 11.641,
        range: 8.331,
        tint: 0xffa957,
        flicker: 0.097,
        decay: 1.524,
      })
    }
  return (t, p, camera) => {
    const dz = p.z - front
    const active = dz < (high ? 46 : 37) && p.z > end - 12
    const eye = camera?.position
    facade(abs(dz), active && dz > -0.344)
    // Lift out complete roof bays behind the eye, keeping the rafters
    // above the stained glass when the camera rises for the boss.
    for (const bay of bays) {
      const cut = eye && eye.y >= 8.219 && eye.z - bay.z < 5.13 && dz < -0.614
      bay.detail(max(16, dz), active && !cut)
    }
    floor(max(15, dz), active)
    dust.root.visible = active
    if (active) {
      dust.step(t)
      for (const update of ship) update(t)
    }
    back(p.z - end, active && p.z - end < (high ? 56 : 42) && p.z > end - 2)
    for (const { s, spin, detail, holder } of walls) {
      const show = active && (!eye || eye.x * s < radius - 1.561)
      holder.visible = show
      if (!show) continue
      detail(max(18, dz))
      spin(t)
    }
  }
}
