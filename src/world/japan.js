import { hillsideHall, crags, verge } from '../art/yamadera.js'
import { trickster } from '../art/nishiki.js'
import { fortune } from '../art/fortune.js'
import { veranda, stage, railing } from '../art/engawa.js'
import { teaHouse } from '../art/shoji.js'
import { tiledRun } from '../art/kawara.js'
import { gust } from '../art/gust.js'
import { raft } from '../art/rafts.js'
import { monument } from '../art/monolith.js'
import { pile } from '../art/cairn.js'
import { waterfall } from '../art/cascade.js'
import { pondPad } from '../art/pads.js'
import { archedBridge } from '../art/taiko.js'
import * as T from 'three'
import { color, group, mesh, patch, standard, sweep, vec } from '../art/shape.js'
import { asset, Craft, geometry, halo, TAU, turned, softSpot } from '../art/craft.js'
import { herb, brass, glint } from '../art/props.js'
import { gardenEdge, lawn } from '../art/garden.js'
import {
  mossStone,
  cluster,
  toro,
  maple,
  fallen,
  bamboo,
  pagoda,
  torii,
  lantern,
  vermilion,
  darkRed,
  gilt,
  iron,
  bark,
  pine,
  paper,
  tile,
} from '../art/grove.js'
import { hash, randomSeed } from '../core/catalog.js'
const { sin, cos, PI } = Math

import { rushes, lilies } from '../art/lotus.js'
import { pondLevel, cascades } from '../play/contour.js'
import { island } from '../art/courtyard.js'

function garden(b, f, upper, detail) {
  island(b, f, detail)
  const { w, d, index } = f
  const secret = index >= 100
  for (const s of [-1, 1]) {
    const u = s * (w / 2 - 0.229)
    if (!secret) {
      const x = s * (w / 2 + 0.61)
      const z = -d * 0.5 + 0.987
      cluster(upper, x, -0.171, z, 1.17, index + 73 * s, detail)
      if ((index === 0 && s === 1) || (index === 14 && s === -1)) {
        maple(upper, x + s * 0.712, 0.114, z - 0.447, 1.367, index + 41, detail)
      } else {
        herb(upper, x, 0.19, z, 1.353)
        mossStone(upper, x + s * 0.147, 0.417, z - 0.583, 0.938, 1.685, 1.124, s * 0.316)
        lawn(upper, x - s * 0.144, 0.518, z - 0.127, 1.398, index + 61, 0x718530)
      }
      gardenEdge(upper, u, 0, -d * 0.391, 1, 4, 0xf0372a)
      const t = u + s * 0.641
      if (index === 0 || s === (index === 14 ? 1 : -1)) {
        const extra = index === 0 ? 0 : 0.295
        toro(upper, t, 0.028 + extra, -d * 0.242, 1.239, -s * 0.237)
      }
      for (let j = 0; j < 4; j++) lawn(b, t * 0.916, -0.036, d * (0.417 - 0.112 * j), 0.874, j + s, 0xa7a43a)
    } else {
      mossStone(b, u, 0.162, -d * 0.32, 1.163, 0.718, 1.124, 0.528)
      if ((index === 111 && s > 0) || (index !== 111 && s < 0))
        toro(upper, u, 0.373, -d * 0.361, 0.917, s * 0.421)
    }
  }
}

function shrine(b, f, upper, detail) {
  const { w, d, kind, index } = f
  if (kind === 'tile') {
    tiledRun(b, f, detail)
    teaHouse(b, f, detail)
    return
  }
  if (index === 8 || index === 21) return veranda(b, f, upper, detail)
  const arena = kind === 'arena'
  stage(b, f, detail, arena)
  if (!arena) {
    upper.node.userData.eaves = 'gallery'
    railing(upper, f, detail)
    const gate = new Craft(upper.node, 0, 0, index === 11 ? -d * 0.318 : 1.381)
    gate.node.userData.eaves = 'gate'
    const size = index === 11 ? 1.186 : 1.178
    // Leave room under the sacred rope for the canopy boost and a second jump.
    // The stone piers start below the timber deck and carry the taller uprights.
    const rise = index === 11 ? 2.206 : 0
    if (rise) {
      for (const s of [-1, 1]) {
        const column = gate.at(s * 2.813 * size, 0, 0)
        column.box(0x5e555e, 0, -0.741, 0, 1.477, 1.624, 1.62, 0, 'stone')
        for (let j = 0; j < 5; j++) {
          const width = 1.426 - j * 0.092
          column.box(
            j % 2 ? 0xa29889 : 0x867976,
            0,
            0.183 + j * 0.386,
            0,
            width,
            0.387,
            width + 0.077,
            0,
            'stone',
          )
        }
        column.box(iron, 0, 2.057, 0, 1.344, 0.303, 1.423, 0, 'bronze')
        column.box(gilt, 0, 1.951, 0, 1.352, 0.068, 1.434, 0, 'foil')
        column.put('coin', iron, 0, 1.356, 0.641, 0.634, 0.084, 0.634, [PI / 2, 0, 0], 'bronze')
        column.put('hoop', gilt, 0, 1.356, 0.689, 0.47, 0.47, 0.551, 0, 'foil')
        for (let j = 0; j < 5; j++) {
          const a = (j * TAU) / 5
          column.ball(
            gilt,
            0.099 * sin(a),
            1.356 + 0.099 * cos(a),
            0.69,
            0.097,
            0.192,
            0.086,
            [0, 0, -a],
            'foil',
          )
        }
      }
    }
    torii(gate.at(0, rise, 0, 0, [size, index === 11 ? 1.486 : 1.393, size]), 0, 0, 0, 1, 0, detail)
    gate.bake()
    return
  }
  fortune(b, f, upper, detail)
}

export function gardenCourse(b, f, quality, upper) {
  const detail = quality !== 'low'
  switch (f.kind) {
    case 'lily':
      pondPad(b, f)
      break
    case 'gravel':
      garden(b, f, upper, detail)
      break
    case 'bridge':
      archedBridge(b, f, upper)
      break
    case 'bamboo':
      return raft(b, f)
    case 'shrine':
    case 'tile':
    case 'arena':
      return shrine(b, f, upper, detail)
  }
}

export function foothills(b, index, z, quality) {
  const rng = randomSeed(984 + index * 386)
  const high = quality !== 'low'
  for (const s of [-1, 1]) {
    const falls = cascades.find((f) => f.x * s > 0 && Math.abs(z - f.origin.z) < 4)
    const aside = s < 0 && (Math.abs(z + 35) < 8 || Math.abs(z + 135) < 9)
    const x = (aside ? 13.39 : 9.98 + 1.771 * rng()) * s
    const u = s * (z < -148 ? 1.812 : z < -48 && z > -78 && s > 0 ? 2.36 : 0)
    const lift = (z < -51 && z > -84) || z < -145 ? 1.343 : 0
    const h = lift + 0.348 + (rng() - 0.5) * 0.546
    const a = !!((index + (s > 0 ? 1 : 0)) % 2)
    const hall = s < 0 ? [3, 6, 10, 18].includes(index) : [5, 9, 13, 16, 20].includes(index)
    const centre = x + u + (s > 0 && Math.abs(z + 118) < 18 ? 2.36 : 0)
    mossStone(b, centre + s * 4.12, -0.716, 0, 10.279, 2.073 + lift * 2, 14.18, 0.16, 0xd3c5a6, false)
    crags(b, centre, s, z, h, index, hall, high)
    verge(b, centre, s, h, index, hall || falls, high)
    if (falls) {
      const edge = falls.origin
      waterfall(b, edge.x, pondLevel, edge.z - z, edge.angle, edge.scale, high)
      bamboo(b, s * 14.756, 3.878, -3.853, 0.854, index + 28, high ? 13 : 7)
      bamboo(b, s * 11.877, 4.233, 2.297, 0.641, index + 43, high ? 8 : 4)
    } else if (hall) {
      const floors = index === 6 || index === 13 ? 3 : index === 10 || index === 16 ? 2 : 1
      const scale = 1.179 + rng() * 0.233
      const px = centre + s * (scale * 4.189 - 0.421)
      const yaw = -s * (1.106 + 0.197 * rng())
      hillsideHall(b, px, h + 1.129 + 0.761 * rng(), -2.633, yaw, scale, index, floors)
      maple(b, centre + s * 0.823, h + 0.216, -4.679, 0.896 + 0.417 * rng(), index * 17 + s, false)
    } else if ((z < -31 && z > -54) || (z < -81 && z > -111) || (z < -134 && z > -156)) {
      bamboo(b, centre + s * 0.633, h, -1.47, 1.2, 15 * index + s, high ? 19 : 13)
      if (a) bamboo(b, centre, h, 0.79, 0.981, index + 144, high ? 11 : 7)
    } else {
      maple(
        b,
        centre,
        h + 0.173,
        -2.163,
        1.19 + rng() * 0.687,
        index * 5 + 13,
        high && (index % 3 === 0 || index < 5),
      )
      maple(b, centre + s * 2.489, h + 0.114, 3.68, 1.89 + rng() * 0.771, index + 31, false)
    }
    if (a && !falls && !hall && !aside) {
      cluster(b, centre - s * 0.917, -0.116, 2.386, 1.36, index + 301, false)
      toro(b, centre - s * 1.117, 0.931, 2.301, 1.178, 0.379, false)
    }
    for (let i = 0; i < 4; i++) {
      const coord = (index % 3 === 0 ? 4.7 : 7.051) + 1.437 * rng()
      const v = (i - 1.6) * 2.519
      if (falls && i < 3) continue
      if (i % 2 === 0) {
        lilies(
          b,
          s * coord,
          pondLevel,
          v,
          0.633 + 0.584 * rng(),
          s * coord * 0.93,
          i === 0 || index % 2 === 0,
        )
        if (high || i === 0) rushes(b, centre - s * 0.911, pondLevel, v, 0.473 + 0.218 * rng(), v * 1.873)
      }
      for (let j = 0; j < 4; j++)
        fallen(
          b,
          s * (coord + rng() * 3.8 - 2.7),
          -0.103,
          v + rng(),
          0.13 + rng() * 0.221,
          rng() * TAU,
          3 * i + j,
        )
    }
  }
}

export function gardenMarker(parent, m, stage) {
  const n = group(parent, m.x, m.y, m.z)
  let step
  switch (m.type) {
    case 'cairn':
      step = pile(n, m)
      break
    case 'monolith':
      step = monument(n, m)
      break
    case 'shark':
      step = trickster(n, m)
      break
    case 'wind':
      step = gust(n, m, stage)
      break
    default:
      n.removeFromParent()
      return null
  }
  return (t, p) => {
    n.visible = m.z < p.z + (m.type === 'wind' ? 16.98 : 4.124) && m.z > p.z - 37
    if (n.visible) step?.(t, p)
  }
}
