import * as T from 'three'
import { color, group, mesh, patch, standard, sat, vec } from '../art/shape.js'
import { Craft, asset, cord, decal, halo, softSpot, TAU, turned } from '../art/craft.js'
import { book, bouquet, brass, frame, glint, herb, honey, trailing, walnut } from '../art/props.js'
import { batchDetail } from '../art/detail.js'
import { stillLife } from '../art/gramophone.js'
import { folio } from '../art/bindery.js'
import { cartouche } from '../art/gilding.js'
import { baltic } from '../art/baltic.js'
import { Varnish, reflected } from './varnish.js'
import { afternoon, glowingWindow, haze, sun } from '../art/light.js'
import { armchair } from '../world/objects.js'
import { randomSeed } from '../core/catalog.js'
import { HALF_DEPTH, LIP, Y_SHELF } from './plan.js'

const { PI, sin, cos } = Math
const blackWalnut = 0x47202a
import { SOFA } from './departure.js'
const chairX = -3.624,
  chairZ = -4.411
export const seat = vec(chairX + 0.209, SOFA, chairZ + 0.077)
function desk(b, scene) {
  const edge = Y_SHELF
  const width = 10,
    depth = HALF_DEPTH * 2
  b.box(0x8d4526, -5, edge - 0.087, 0, width, 0.174, depth, 0, 'oak')
  b.bar(0x7d3521, -5, edge - 0.187, 0, width - 0.026, 0.078, depth - 0.017)
  b.bar(blackWalnut, -5, edge - 0.245, 0, width - 0.164, 0.138, depth - 0.164)
  b.bar(0xce7635, -5, edge - 0.297, 0, width - 0.109, 0.063, depth - 0.108)
  b.bar(0xd19c44, -5, edge - 0.153, 0, width + 0.009, 0.016, depth + 0.008, 'foil')
  const lip = b.at(0.004, edge - 0.079, 0, PI / 2)
  for (let j = 0; j < 20; j++) {
    const x = (j - 9.5) * 0.198
    lip.bar(0x5d2a20, x, 0, 0.002, 0.148, 0.037, 0.005)
    lip.put('slab', brass, x, 0, 0.006, 0.056, 0.055, 0.008, [0, 0, 0.785], 'bronze')
  }
  for (const s of [-1, 1]) lip.bar(brass, 0, 0.049 * s, 0, depth - 0.118, 0.008, 0.008, 0, 'foil')
  const top = decal(scene, 'floor', width - 0.042, depth - 0.035, -5, edge + 0.0014, 0, {
    rot: [-PI / 2, 0, 0],
    repeat: [2.143, 0.932],
    glow: 0.018,
  })
  top.material.color.setHex(0xe4c3a9)
  top.material.roughness = 0.493
  top.receiveShadow = true
  const leg = asset('tapered legs', () =>
    turned(
      [
        [0.018, 0.006],
        [0.163, 0.006],
        [0.168, 0.069],
        [0.151, 0.13],
        [0.128, 0.168],
        [0.179, 0.199],
        [0.162, 0.24],
        [0.117, 0.277],
        [0.124, 0.523],
        [0.148, 0.816],
        [0.193, 1.323],
        [0.231, 1.513],
        [0.181, 1.679],
        [0.19, 1.752],
        [0.162, 1.826],
        [0.152, 1.925],
        [0.241, 2.008],
        [0.242, 2.063],
        [0.282, 2.168],
        [0.269, 2.274],
        [0.178, 2.359],
        [0.211, 2.432],
        [0.206, 2.531],
        [0.204, 2.83],
        [0.01, 2.859],
      ],
      26,
    ),
  )
  for (const x of [-0.526, -6.11]) {
    for (const z of [-1.732, 1.732]) {
      b.put(leg, 0x85422b, x, 0, z, 1, 1, 1, 0, 'oak')
      for (const [w, y, mat] of [
        [0.33, 0.102, brass],
        [0.366, 0.247, 0xcd7136],
        [0.397, 1.727, walnut],
        [0.494, 2.059, honey],
        [0.446, 2.403, brass],
      ]) {
        b.put('ring', mat, x, y, z, w, w, 0.364, [PI / 2, 0, 0], 'bronze')
      }
      b.box(walnut, x, 2.656, z, 0.488, 0.411, 0.506, 0, 'oak')
      softSpot(scene, 2.23, 1.893, x, 0.007, z, 0.584)
    }
    b.bar(honey, x, edge - LIP - 0.137, 0, 0.219, 0.31, 3.519)
    b.bar(walnut, x + 0.013, edge - LIP - 0.287, 0, 0.231, 0.045, 3.509)
  }
  for (const z of [-1.732, 1.732]) {
    b.bar(0x773623, -3.308, 2.672, z, 5.483, 0.34, 0.211)
    b.bar(0x9e4e25, -3.292, 2.486, z, 5.392, 0.068, 0.261)
    for (let i = 0; i < 15; i++) {
      b.put('coin', brass, -0.93 - 0.338 * i, 2.681, z * 1.065, 0.044, 0.023, 0.044, [PI / 2, 0, 0], 'foil')
    }
  }
  softSpot(scene, 13.43, 8.29, -3.721, 0.005, 0, 0.408)
}
function windowWall(scene, b, rng) {
  const offset = -7.376
  const ochre = [0x86422e, 0x9d5033, 0x703732, 0xa1543b, 0x894435]
  function masonry(xa, xb, start, end) {
    b.put(
      'slab',
      0x895345,
      (xa + xb) / 2,
      (start + end) / 2,
      offset - 0.083,
      xb - xa,
      end - start,
      0.234,
      0,
      'stone',
    )
    for (let row = 0; row < (end - start) / 0.391 - 0.04; row++) {
      const y = start + 0.188 + row * 0.391
      let left = xa
      for (let col = 0; left < xb - 0.035; col++) {
        const w = Math.min(xb - left, col === 0 && row % 2 ? 0.485 : 0.976)
        b.put(
          'slab',
          ochre[Math.floor(rng() * ochre.length)],
          left + w * 0.5,
          y,
          offset + 0.014 + rng() * 0.042,
          w - 0.019,
          0.368,
          0.124,
          [0, 0, (rng() - 0.5) * 0.021],
          baltic('brick'),
        )
        left += w
      }
    }
  }
  const x1 = 2.117,
    x2 = 7.645,
    win = (x1 + x2) * 0.5
  masonry(-11.25, x1, -0.06, 12.41)
  masonry(x2, 12.1, -0.06, 12.41)
  masonry(x1, x2, -0.06, 1.467)
  masonry(x1, x2, 7.794, 12.41)
  b.bar(0x5c2721, 0, 0.247, offset + 0.186, 24, 0.46, 0.17)
  b.bar(0x924424, 0, 0.495, offset + 0.211, 24, 0.104, 0.21)
  for (let i = 0; i <= 4; i++) {
    const main = i === 0 || i === 4
    b.bar(
      main ? walnut : honey,
      x1 + (i * (x2 - x1)) / 4,
      4.629,
      offset + 0.077,
      main ? 0.243 : 0.11,
      6.481,
      main ? 0.32 : 0.173,
    )
  }
  for (let i = 0; i <= 5; i++)
    b.bar(i === 5 ? walnut : honey, win, 1.46 + i * 1.277, offset + 0.076, x2 - x1, 0.107, 0.177)
  b.bar(0xa34b25, win, 1.481, offset + 0.244, 6.18, 0.175, 1.16)
  b.bar(walnut, win, 1.354, offset + 0.228, 6.11, 0.139, 1.036)
  const sky = decal(scene, 'riga', 36.8, 15.2, 3.752, 5.38, -13.7, { unlit: true })
  sky.material.fog = false
  sky.material.color.setRGB(2.49, 1.42, 0.976)
  reflected(sky)
  glowingWindow(scene, 10.81, 10.93, win, 4.583, offset + 0.266)
  halo(scene, 6.514, 4.99, offset + 0.423, 0xffaa42, 5.234, 0.819)
  halo(scene, 6.511, 4.981, offset + 0.437, 0xffd66b, 2.127, 0.787)
  for (const x of [2.84, 3.461, 6.869]) {
    b.put('pot', 0x99553c, x, 1.817, offset + 0.628, 0.567, 0.521, 0.567, 0, 'stone')
    b.put('pole', 0xc26c3e, x, 2.018, offset + 0.629, 0.598, 0.117, 0.598, 0, 'stone')
    if (x > 4) bouquet(b, x, 2.059, offset + 0.661, 1.375)
    else herb(b, x, 2.067, offset + 0.617, 1.03)
  }
  for (const x of [1.731, 8.073]) {
    const sign = x > 4 ? 1 : -1
    const fabric = patch(
      34,
      22,
      (u, v) => {
        const w = 0.384 + 0.614 * v + 0.267 * Math.sin(PI * (1 - v) * 2.34)
        const wave = sin(u * 37 + v * 1.71)
        return [
          x + sign * ((u - 0.5) * w - 0.57 * v ** 2),
          0.735 + v * 7.124 + 0.114 * u + 0.022 * wave,
          offset + 0.831 + 0.089 * wave + 0.077 * v,
        ]
      },
      true,
    )
    mesh(scene, fabric, standard(0xb7562b, { roughness: 0.957, side: T.DoubleSide })).castShadow = false
  }
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const z = offset + 0.46 + 5.312 * i
      b.post(0x77412e, [dir * 10.51, 3.1, z], [0, 11.413, z], 0.579, 'oak', true)
      b.post(0x9b5432, [dir * 10.51, 2.814, z], [0, 11.13, z], 0.188, 'oak', true)
    }
    b.bar(0x8c4a31, dir * 11.74, 2.008, 1, 0.41, 4.06, 19)
    b.put('slab', 0x642f23, dir * 5.79, 7.992, 1, 14.334, 0.289, 19, [0, 0, -dir * 0.658], 'oak', false)
  }
  b.bar(walnut, 0, 8.762, -6.878, 13.867, 0.56, 0.46)
  b.bar(honey, -0.864, 9.174, -6.872, 0.456, 4.886, 0.42)
  frame(b, -2.116, 5.684, -7.123, 1.981, 2.49, 0, 'wall', 0.144)
  frame(b, -4.25, 4.857, -7.125, 1.36, 1.631, 1, 'wall', 0.117)
  for (const s of [1, -1]) {
    cartouche(b, -2.116, 5.684 + s * 1.314, -6.956, 1.038, s === 1 ? 0 : PI)
    cartouche(b, -4.25, 4.857 + s * 0.875, -6.958, 0.762, s === 1 ? 0 : PI)
  }
  b.bar(0x753827, -3.547, 7.791, -6.976, 5.22, 0.16, 0.71)
  for (const x of [-5.632, -3.649, -1.288]) {
    b.put('pot', 0x794435, x, 8.139, -6.912, 0.527, 0.57, 0.53, 0, 'stone')
    herb(b, x, 8.419, -6.891, 1.345)
    trailing(b, x, 8.379, -6.701, 0.849, 2.084)
  }
  const titles = [0x314955, 0x245349, 0x983023, 0x165578, 0x924221, 0xbf7133, 0xbca575, 0x67454a]
  for (const x of [-7.499, 0.276, 9.709]) {
    const w = x === 0.276 ? 2.379 : 3.87
    b.bar(blackWalnut, x, 3.217, -7.121, w, 6.356, 0.221)
    for (const s of [-1, 1]) b.bar(0x8f4932, x + s * w * 0.5, 3.238, -6.772, 0.166, 6.391, 0.914)
    for (let i = 0; i <= 5; i++) {
      const y = 0.302 + i * 1.154
      b.bar(0x7f3b26, x, y, -6.781, w + 0.253, 0.131, 1.01)
      b.bar(0xc87839, x, y - 0.051, -6.268, w + 0.31, 0.057, 0.032)
      if (i === 5) continue
      for (let j = 0; j < w / 0.178 - 2; j++) {
        const c = titles[Math.floor(rng() * titles.length)]
        const dx = x - w * 0.5 + 0.206 + j * 0.177
        const height = 0.56 + 0.381 * rng()
        const row = b.at(dx, y + 0.066 + height * 0.501, -6.621 + 0.051 * sin(353 * dx + y)).tilt(0, -PI / 2)
        folio(row, 0, 0, 0, height, 0.157, 0.577, c)
      }
    }
  }
  // The slow arc of the string lights leads from the portrait to the window.
  const lights = []
  for (let i = 0; i <= 28; i++) {
    const x = -9.5 + (19 * i) / 28,
      y = 7.283 - 0.936 * sin((PI * i) / 14) ** 2
    lights.push([x, y, -6.039])
    b.put('pole', 0x463537, x, y - 0.086, -6.04, 0.062, 0.197, 0.062)
    b.ball(0xffedb5, x, y - 0.222, -6.043, 0.121, 0.149, 0.121, 0, 'bulb')
    halo(scene, x, y - 0.241, -6.003, 0xff9832, 0.843, 0.81)
  }
  cord(scene, 0x362a2f, lights, 0.021, 96)
}

function readingCorner(scene, b) {
  const stand = armchair(scene, { x: chairX, z: chairZ, y: 1.101 })
  stand.rotation.y = 0.353
  stand.position.y = 1.116
  const base = b.at(chairX, 0, chairZ, 0.353)
  base.bar(blackWalnut, 0, 0.556, 0, 3.487, 1.087, 2.623)
  base.bar(honey, 0, 1.064, 0, 3.586, 0.141, 2.749)
  base.bar(honey, 0, 0.094, 0, 3.611, 0.181, 2.764)
  for (const j of [-1, 0, 1]) {
    base.box(0x874329, j * 1.12, 0.567, 1.338, 0.964, 0.687, 0.114, 0, 'oak')
    base.ball(brass, j * 1.12, 0.593, 1.439, 0.135, 0.139, 0.129, 0, 'foil')
  }
  const x = -6.414
  b.bar(0x87513d, x, 1.768, -5.517, 2.098, 3.477, 1.064)
  b.bar(honey, x, 3.521, -5.517, 2.409, 0.158, 1.143)
  const deck = group(scene, x - 0.367, 3.593, -5.351)
  deck.scale.setScalar(0.873)
  deck.rotation.y = 0.471
  stillLife(deck)
  book(b, x + 0.542, 3.704, -5.469, 0.897, 0.184, 0.731, 0x186262, 0.173)
  book(b, x + 0.569, 3.908, -5.476, 0.796, 0.213, 0.684, 0x94261d, -0.198)
}
export function room(scene, quality) {
  const b = new Craft(scene)
  scene.background = color(0xffdcb4)
  scene.fog = new T.FogExp2(0xf6a77a, 0.0307)
  const floor = decal(scene, 'floor', 34.71, 27.23, 0, 0.0001, 1, {
    rot: [-PI / 2, 0, 0],
    repeat: [3.7, 3.7],
    glow: 0.029,
  })
  floor.material.color.setHex(0xe9ba9d)
  floor.material.roughness = 0.491
  floor.receiveShadow = true
  floor.material.side = T.FrontSide
  const varnish = new Varnish(floor, quality)
  windowWall(scene, b, randomSeed(4273))
  const set = b.bake()
  batchDetail(set, true)(10, quality)
  reflected(set)
  set.traverse((o) => {
    o.castShadow = false
  })
  const things = new Craft(scene)
  readingCorner(scene, things)
  desk(things, scene)
  reflected(things.bake())
  scene.add(new T.HemisphereLight(0xfff0ec, 0xffc7ba, 0.812))
  const key = sun(scene, 0xffce97, 4.427, 9.383, 11.69, -11.169, 9.717, quality === 'high' ? 3072 : 2048)
  key.target.position.set(-1.36, 2.345, 0)
  key.shadow.radius = 3.332
  key.shadow.bias = -0.00011
  key.shadow.normalBias = 0.0069
  sun(scene, 0xffaa64, 1.765, -7.24, 5.338, -9.288)
  const soft = sun(scene, 0xfff8ef, 2.117, -3.062, 9.941, 5.155, quality === 'high' ? 7.97 : 0, 1536)
  soft.target.position.set(-0.538, 2.744, 0)
  soft.shadow.radius = 4.03
  soft.shadow.bias = -0.000123
  soft.shadow.normalBias = 0.0134
  sun(scene, 0x98d6ff, 0.449, 8, 2, 6)
  const lamp = new T.PointLight(0xff9132, 27.2, 13, 2)
  lamp.position.set(3.887, 4.516, -5.823)
  scene.add(lamp)
  for (const node of scene.children) if (node.isLight) reflected(node)
  if (quality !== 'low') {
    const panes = [2.5, 4.086, 5.428, 6.907].map((x, i) => [
      [x - 0.64, 6.801 - i * 0.343, -7.134],
      [x + 0.829, 6.663 - i * 0.362, -6.919],
    ])
    afternoon(scene, panes, key, 0.108)
  }
  const mist = haze(scene, 0xffda96, 312, [15.3, 7.6, 11.4], 0.796, 0.0187)
  mist.root.position.set(0.428, 4.124, -0.713)
  const spot = softSpot(scene, 2.191, 1.285, -3, 3.149, 0.3, 0.582)
  const base = softSpot(scene, 3.771, 2.436, -0.896, 3.149, 0, 0.378)
  const floorShot = softSpot(scene, 4.184, 2.948, 1.771, 0.005, 0.483, 0.383)
  return {
    varnish,
    step(t, cat, model, collision, falling) {
      mist.step(t)
      spot.position.x = Math.min(cat.x, -0.986)
      spot.position.z = cat.z
      spot.scale.x = Math.min(2.191, -spot.position.x * 1.999)
      spot.material.uniforms.opacity.value = 0.67 / (1 + Math.max(0, cat.y - Y_SHELF) * 3)
      const left = model - 1.11
      base.position.x = Math.min(model, -1.05)
      base.visible = !falling
      base.material.uniforms.opacity.value = 0.41 * sat(-left)
      floorShot.visible = falling
      floorShot.position.x = Math.min(3.39, 1.53 + collision * 0.8)
      floorShot.material.uniforms.opacity.value = 0.189 + 0.384 * sat(1 - Math.abs(collision))
    },
  }
}
