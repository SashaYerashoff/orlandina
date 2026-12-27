import * as T from 'three'
import { rocks, berries, outcrop } from '../art/fell.js'
import { conveyorDeck, lever } from '../art/conveyor.js'
import { porter } from '../art/porter.js'
import { treeCourt } from '../art/northwork.js'
import { station } from '../art/platform.js'
import { plaque } from '../art/placard.js'
import { planks } from '../art/pinewood.js'
import { cabin } from '../art/cabin.js'
import { extraSlope } from '../play/downhill.js'
import { mattress, wool } from '../play/shelter.js'
import { pattern } from '../art/frost.js'
import { stove, drafts } from '../art/hearth.js'
import { lantern } from '../art/embers.js'
import { color, group, mesh, patch, standard, sweep, table, vec } from '../art/shape.js'
import { asset, Craft, geometry, halo, TAU, turned, softSpot } from '../art/craft.js'
import {
  cream,
  berry,
  lacquer,
  spruce,
  needle,
  gold,
  steel,
  oak,
  log,
  sky,
  snow,
  light,
  windowBox,
  garland,
  ornament,
  snowdrift,
  blanket,
  parcel,
  birch,
  spruceTree,
  cottage,
  christmasTree,
  stringStar,
} from '../art/north.js'
import { snowbank, crystalShelf, floeBed } from '../art/glacier.js'
import { sledge } from '../art/toboggan.js'
import { chute } from '../art/chute.js'
import { track, trainCar, engine } from './railway.js'
import { hash, randomSeed } from '../core/catalog.js'

const { PI, sin, cos } = Math
function postLamp(builder, x, y, z, s = 1, tint = berry) {
  const b = builder.at(x, y, z, 0, s)
  b.put('pot', steel, 0, 0.224, 0, 0.389, 0.476, 0.387, [PI, 0, 0], 'bronze')
  b.put('pole', tint, 0, 1.311, 0, 0.147, 2.351, 0.146)
  b.put('pole', steel, 0, 2.34, 0, 0.489, 0.119, 0.47, 0, 'foil')
  b.put('pot', light, 0, 2.741, 0, 0.574, 0.751, 0.589, 0, 'text')
  for (const d of [-1, 1])
    for (const v of [-1, 1]) {
      b.post(steel, [d * 0.141, 2.367, v * 0.141], [d * 0.203, 3.126, v * 0.203], 0.043)
    }
  b.put('sprig', steel, 0, 3.27, 0, 0.932, 0.42, 0.932, 0, 'foil')
  b.put('sprig', snow, 0, 3.378, 0, 0.864, 0.464, 0.861, 0, 'snow')
  b.put('berry', gold, 0, 3.593, 0, 0.14, 0.181, 0.14, 0, 'foil')
  for (const h of [0.481, 2.176]) b.put('pole', gold, 0, h, 0, 0.224, 0.08, 0.223, 0, 'foil')
}

function timber(b, f) {
  const { w, d, index } = f
  planks(b, f)
  for (const s of [-1, 1]) {
    b.bar(steel, s * (w / 2 - 0.217), -0.46, 0, 0.291, 0.811, d - 0.02)
    b.bar(lacquer, 0, -0.339, s * (d / 2 - 0.05), w + 0.091, 0.501, 0.274)
    b.bar(gold, 0, -0.183, s * (d / 2 + 0.093), w + 0.164, 0.113, 0.051, 0, 'foil')
    for (const t of [-1, 1]) {
      const x = s * (w / 2 - 0.387),
        z = t * (d / 2 - 0.151)
      b.post(log, [x, -8.01, z], [x, -0.084, z], 0.421, 'oak')
      b.post(oak, [x, -1.681, z], [x - s * 1.196, -0.343, z], 0.252, 'oak', true)
      b.put('pole', gold, x, -0.864, z, 0.496, 0.176, 0.498, 0, 'foil')
    }
  }
}

export function arcticCourse(b, f, quality, upper) {
  const high = quality !== 'low'
  switch (f.kind) {
    case 'snow':
      snowbank(b, f)
      if (f.index >= 100) {
        spruceTree(upper, f.w * 0.428, -0.377, -f.d * 0.419, 0.599, f.index, true)
        snowdrift(upper, -1.43, -0.026, -1.11, 1.213, f.index)
      } else {
        postLamp(upper, f.w * 0.49, 0, -f.d * 0.342, 0.874, f.index % 2 ? needle : berry)
      }
      break
    case 'ice':
      crystalShelf(b, f)
      break
    case 'cabin':
    case 'sauna':
      timber(b, f)
      cabin(b, f, upper)
      break
    case 'station':
      return station(b, f, upper)
    case 'carriage':
      trainCar(b, f)
      break
    case 'sled':
      chute(b, f, high, upper)
      break
    case 'workshop':
      return conveyorDeck(b, f, upper)
    case 'arena':
      return treeCourt(b, f, upper)
  }
}

export function forest(b, index, z, quality) {
  if (z < -52.75 - extraSlope) z += extraSlope
  const rail = z < -92 && z > -154
  const high = quality !== 'low'
  const village = z < -169 || z > -21 || (z < -67 && z > -87)
  const rink = z > -42 || (z < -68 && z > -97) || (z < -146 && z > -184)
  const rng = randomSeed(7317 + index * 1596)
  if (rail) floeBed(b, 0, -6.912, 0, 49, 10.17)
  else if (rink) floeBed(b, 0, -4.272, 0, 49, 10.17)
  else b.put('slab', 0x839dd9, 0, -5.611, 0, 57, 0.194, 10.19, 0, 'snow', false)
  if (rail) track(b)
  for (const dir of [-1, 1]) {
    const detour =
      (dir > 0 && Math.abs(z + 25) < 8) || (dir < 0 && (Math.abs(z + 96) < 8 || Math.abs(z + 164) < 8))
    const span = detour
      ? 16.63
      : (rail && dir === 1 ? 17.613 : 11.271) + rng() * 1.541 + 1.743 * sin(z * 0.139 + dir * 0.866) ** 2
    const x = (span + (z < -172 ? 6.31 : 0)) * dir
    const base = rail ? -3.41 : rink ? -0.729 : -1.514
    const offset = -dir * 1.711
    const seed = 17 * index + dir
    const home =
      z > -172 &&
      ((village && ((index + dir) % 4 !== 2 || z > -21)) || (!village && (index + dir + 1) % 4 === 0))
    const hill = base + 0.537 + 0.794 * rng() + 0.29 * sin(3.128 * index)
    blanket(b, x + dir * 6.86, hill - 3.466, 0, 20.37, 7.658, 14.794, 0.127, snow, 0.667)
    blanket(b, x + dir * 15.128, base - 1.144, 0, 22.047, 9.562, 16.627, 0.093, sky, 0.641)
    const cx = x + dir * 2.347
    if (home) {
      const angle = -dir * (0.766 + 0.576 * rng())
      const size = 1.241 + rng() * 0.437
      cottage(b, cx, hill + 0.336, -0.14, size, angle, index * 5 + dir, high)
      blanket(b, cx - dir * 0.621, hill - 1.534, 0.149, 10.216, 3.713, 11.081, angle, snow, 0.441)
    }
    const n = home ? 2 : rail ? 2 : 3
    for (let i = 0; i < n; i++) {
      const q = home ? (i - 0.5) * 8.889 : ((i + 0.33 + rng() * 0.44) * 10) / n - 5
      const v = base - 0.314 + 0.727 * rng()
      const u = x - dir * (0.514 + 0.173 * rng())
      blanket(b, u, v - 1.383, q, 5.827, 4.114, 7.916, rng() * TAU, snow, 0.874)
      if (!home && i % 2 === 0 && high) birch(b, u + offset, v, q - 0.426, 1.203 + 0.51 * rng(), seed + i)
      const height = home ? 0.944 + 0.151 * rng() : rail ? 0.814 + rng() * 0.51 : 1.393 + rng() * 0.84
      if (!home || i === 0 || index % 2 === 0)
        spruceTree(b, u + dir * 0.866, v + 0.146, q, height, seed * 71 + i, high && i % 2 === 0)
    }
    const m = rail ? 2 : 3
    for (let i = 0; i < m; i++) {
      const q = ((i + rng()) * 10) / m - 5
      const k = 1.083 + rng() * 1.839
      const u = x + dir * (8.374 + rng() * 2.741)
      spruceTree(b, u, base + 2.746, q, rail ? k * 0.61 : k, seed * 31 + i, false)
    }
    if (!rink || rail) {
      // The water usually hides these foundations. Let the stones
      // continue down into the valley when there is no lake.
      blanket(b, x - dir * 1.865, base - 3.216, 0, 7.387, 6.381, 13.61, 0.14 * dir, 0x8293c9, 0.448)
    }
    rocks(b, x, base - 0.141, dir, seed, high)
    if (index % 2 === 1 && rail && dir < 0) {
      postLamp(b, -4.32, -3.469, -0.834, 1.523, needle)
      b.post(log, [-4.318, -7.173, -0.833], [-4.318, -3.457, -0.833], 0.469, 'oak', true)
    }
  }
}

function radiator(b) {
  for (let j = 0; j < 10; j++) {
    const x = (j - 4.5) * 0.136
    b.box(0xc44522, x, 0.644, 0, 0.107, 1.011, 0.287, 0, 'glaze', 'cushion')
    b.bar(0xff9a27, x, 0.643, 0.118, 0.057, 0.873, 0.12, 0, 'text')
  }
  for (const s of [-1, 1]) {
    b.put('pole', gold, 0, 0.641 + 0.391 * s, 0.027, 0.171, 1.671, 0.176, [0, 0, PI / 2], 'foil')
    b.put('pole', steel, s * 0.692, 0.233, -0.098, 0.124, 0.458, 0.128)
  }
  b.put('hoop', berry, 0.918, 1.032, 0, 0.299, 0.291, 0.428, [0, PI / 2, 0])
  for (const s of [-1, 1]) {
    b.put('pole', needle, s * 0.633, 0.959, -0.174, 0.116, 1.912, 0.114, 0, 'bronze')
    b.put('berry', gold, s * 0.633, 2.017, -0.176, 0.173, 0.181, 0.177, 0, 'foil')
  }
  b.box(spruce, 0, 1.731, -0.152, 2.116, 0.553, 0.116, 0, 'glaze')
  b.box(gold, 0, 1.731, -0.082, 2.056, 0.514, 0.065, 0, 'foil')
  plaque(b, 'LÄMPÖÄ', 0, 1.731, -0.042, 1.982, 0.473, 0, 'red')
}
function quilt(b, f) {
  const c = mattress(f)
  const a = b.at(c.x + f.w * 0.5 - 0.84, 0, c.z + f.d * 0.24)
  const { w, d } = c
  const knitted = asset('bed cover', () =>
    patch(33, 38, (u, v) => {
      const x = (u - 0.5) * w,
        z = (0.5 - v) * d
      return [x, wool(f, c.x + x, c.z + z) + 0.001, z]
    }),
  )
  a.put(knitted, 0xfffcf6, 0, 0, 0, 1, 1, 1, 0, pattern(3, true))
  a.box(needle, 0, 0.026, 0, w - 0.166, 0.058, d - 0.184, 0, 'velvet', 'cushion')
  // Two small bolsters lean into the back corner.
  for (const s of [-1, 1]) {
    const x = s > 0 ? -0.29 : 0.313
    const z = s > 0 ? -0.951 : -0.981
    const r = [0.308, -s * 0.134, s * 0.083]
    a.box(s > 0 ? 0xc01423 : 0x1b5b51, x, 0.249, z, 0.818, 0.383, 0.498, r, 'velvet', 'cushion')
    a.box(cream, x, 0.252, z, 0.828, 0.087, 0.505, r, 'velvet', 'cushion')
  }
  for (let j = 0; j < 21; j++)
    a.bar(
      0xf5c591,
      -0.931 + 0.09 * j,
      0.031,
      d * 0.5 - 0.041,
      0.049,
      0.043,
      0.229,
      0.171 * sin(j * 3.334),
      'velvet',
    )
}
function hearth(node, m, vapour) {
  const station = m.f.kind === 'station'
  const rug = m.f.index === 8
  const sauna = m.f.kind === 'sauna'
  const open = !station && !rug
  const b = new Craft(node)
  if (rug) quilt(b, m.f)
  else if (station) radiator(b)
  else stove(b.at(0, 0, -0.331), sauna)
  b.bake()
  node.rotation.y = station ? 1.148 : rug ? 0 : PI * 0.5
  const flare = halo(node, 0, 0.756, open ? 0.429 : 0.25, 0xff741a, 3.588, 0.449)
  lantern(node, vec(0, 0.943, open ? 0.679 : 1.027), {
    tint: 0xff8024,
    power: rug ? 2.387 : station ? 4.238 : 5.499,
    range: 5.38,
    decay: 1.712,
    flicker: open ? 1.12 : 0,
    rise: 0,
  })
  if (open)
    lantern(node, vec(0, 2.573, 0.837), {
      tint: 0xff9443,
      power: 2.076,
      range: 3.983,
      decay: 1.436,
      flicker: 0.691,
      rise: 0,
    })
  const steam = drafts(m, vapour)
  softSpot(node, 3.264, 1.981, 0, 0.019, 0.313, 0.457)
  return (t, p) => {
    flare.material.opacity = (rug ? 0.162 : 0.433) + 0.093 * sin(13 * t) + 0.06 * cos(19.284 * t)
    steam(t, p)
  }
}

export function arcticMarker(parent, m, stage, vapour) {
  if (m.type === 'helper') return porter(parent, m, vapour)
  const n = group(parent, m.x, m.y, m.z)
  let tick
  switch (m.type) {
    case 'fire':
      tick = hearth(n, m, vapour)
      break
    case 'lever':
      tick = lever(n, m)
      break
    case 'sled':
      tick = sledge(n, m)
      break
    case 'train':
      tick = engine(n, m, vapour)
      break
    default:
      n.removeFromParent()
      return null
  }
  return (t, p, dt) => {
    n.visible = m.z < p.z + (m.type === 'fire' ? 3.127 : 18) && m.z > p.z - 32
    if (n.visible) tick(t, p, dt)
  }
}
