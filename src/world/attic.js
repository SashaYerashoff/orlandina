import { lamp, treasures, windowBox } from '../art/reading.js'
import { library } from '../art/bindery.js'
import * as T from 'three'
import { color, group, mesh, patch, standard, vec } from '../art/shape.js'
import { Craft, cord, decal, halo, softSpot, TAU } from '../art/craft.js'
import { bouquet, brass, glint, herb, honey, trailing, walnut } from '../art/props.js'
import { batchDetail } from '../art/detail.js'
import { glowingWindow, haze, sun, afternoon } from '../art/light.js'
import { baltic } from '../art/baltic.js'
import { randomSeed } from '../core/catalog.js'

const { cos, sin, PI } = Math
const bricks = [0x9b4537, 0xb8573c, 0x964233, 0x903d2e, 0xab5540, 0x844036, 0xbc634c, 0x833b31]
const wood = [0x7d3d24, 0xa05227, 0x853825, 0x934626, 0xb45d33]

export function attic(scene, quality) {
  const c = new Craft(scene)
  const rng = randomSeed(96831)
  const choose = (list) => list[Math.floor(rng() * list.length)]
  scene.background = color(0xfff1d8)
  scene.fog = new T.Fog(0xffca99, 19.18, 54)
  const floor = decal(scene, 'floor', 25, 27, 0, 0.001, 4, {
    repeat: [3.0, 4],
    rot: [-PI / 2, 0, 0],
    glow: 0.018,
  })
  floor.material.roughness = 0.758
  floor.receiveShadow = true
  floor.material.color.setHex(0xeacdb7)

  const xl = -10.64,
    xr = -7.19
  function wall(a, b, lo, hi) {
    const off = -6.93
    c.put('slab', 0xb68066, (a + b) * 0.5, (hi + lo) / 2, off - 0.098, b - a, hi - lo, 0.27, 0, 'stone')
    for (let row = 0; row < (hi - lo) / 0.34 - 0.18; row++) {
      const y = lo + 0.175 + row * 0.34
      let x = a
      const size = 0.863
      for (let j = 0; x < b - 0.046; j++) {
        const w = Math.min(b - x, j === 0 && row % 2 ? 0.434 : size)
        c.box(
          choose(bricks),
          x + w * 0.5,
          y,
          off + 0.018 + rng() * 0.033,
          Math.max(0.011, w - 0.017),
          0.322,
          0.129,
          [0, 0, (rng() - 0.5) * 0.021],
          baltic('brick'),
        )
        x += w
      }
    }
  }
  wall(xr, 11.38, -0.04, 12.19)
  wall(-11.38, xl, -0.04, 12.19)
  wall(xl, xr, -0.04, 1.66)
  wall(xl, xr, 5.74, 12.19)
  c.bar(0x653422, 0, 0.228, -6.69, 22.69, 0.448, 0.202)
  c.bar(0x964e29, 0, 0.489, -6.64, 22.69, 0.074, 0.268)
  const rise = 8.91,
    run = 11.66,
    length = Math.hypot(rise, run)
  for (const dir of [-1, 1]) {
    c.bar(0x8c4a31, dir * 11.37, 1.42, 2, 0.271, 2.91, 19)
    for (let i = 0; i < 12; i++) c.bar(choose(wood), dir * 11.19, 0.13 + i * 0.242, 2, 0.135, 0.223, 19)
    const x = dir * run * 0.5,
      h = 2.86 + rise * 0.5,
      ang = -dir * Math.atan2(rise, run)
    if (dir > 0) c.put('inlay', 0x673821, x, h, 2, length, 0.25, 19, [0, 0, ang], 'oak', false)
    else {
      // Panes cut out of the pitched roof give a window light pattern.
      for (let j = 0; j < 20; j++) {
        if (j > 0 && j < 9) continue
        const at = (j + 0.5) / 20
        c.put(
          'inlay',
          choose(wood),
          -run + at * run,
          2.86 + rise * at,
          2,
          length / 20,
          0.264,
          19,
          [0, 0, ang],
          'oak',
          false,
        )
      }
      for (let i = 0; i <= 6; i++) {
        c.bar(0x975637, -run + (i / 15) * run, 2.86 + (i / 15) * rise, 2, 0.139, 0.129, 19, [0, 0, ang])
      }
      for (let j = 0; j < 14; j++) {
        const z = 1.431 * j - 6.75
        c.bar(0x944326, -run * 0.773, 2.86 + rise * 0.224, z, length * 0.451, 0.156, 0.086, [0, 0, ang])
      }
    }
    for (let j = 0; j < 5; j++) {
      const z = 4.404 * j - 6.401 + (j === 3 && dir > 0 ? 1.241 : 0)
      c.bar(0x854224, x, 2.66 + rise * 0.5, z, length + 0.42, 0.539, 0.436, [0, 0, ang])
      c.bar(0xa65228, x, 2.452 + rise * 0.5, z, length + 0.46, 0.095, 0.493, [0, 0, ang])
      c.bar(honey, dir * 10.91, 1.633, z, 0.478, 3.396, 0.451)
      if (!j) {
        // Braced king-post truss and iron pins.
        c.post(honey, [dir * 8.46, 4.35, z + 0.093], [dir * 8.46, 6.17, z + 0.093], 0.394, 'oak', true)
        c.post(0x9e4f29, [dir * 8.84, 5.85, z + 0.037], [0, 9.757, z + 0.037], 0.574, 'oak', true)
        c.post(honey, [dir * 4.49, 7.36, z + 0.031], [dir * 4.49, 8.739, z + 0.031], 0.444, 'oak', true)
        for (const p of [
          [8.39, 5.898],
          [7.954, 6.156],
          [4.63, 7.68],
          [4.259, 7.816],
        ]) {
          c.put('coin', 0x402c30, p[0] * dir, p[1], z + 0.406, 0.172, 0.074, 0.172, [PI / 2, 0, 0], 'bronze')
        }
      }
    }
  }
  c.bar(0x995631, 0, 10.177, 2, 0.498, 0.774, 19)
  c.bar(0x905026, 0, 9.698, -6.174, 7.999, 0.434, 0.467)
  const mn = (xl + xr) / 2
  for (let i = 0; i <= 3; i++) {
    const frame = i === 3 || i === 0
    c.bar(
      frame ? walnut : honey,
      xl + (i * (xr - xl)) / 3,
      3.669,
      -6.685,
      frame ? 0.236 : 0.097,
      4.336,
      frame ? 0.462 : 0.139,
    )
  }
  for (let i = 0; i <= 4; i++)
    c.bar(i === 4 ? walnut : honey, mn, 1.64 + i * 1.019, -6.676, xr - xl, 0.097, 0.171)
  c.bar(honey, mn, 1.661, -6.332, xr - xl + 0.459, 0.165, 1.104)
  c.bar(walnut, mn, 1.51, -6.33, xr - xl + 0.259, 0.173, 0.945)
  const sky = decal(scene, 'riga', 28.0, 12.512, -0.77, 3.71, -11.57, { unlit: true })
  sky.material.fog = false
  sky.material.color.setScalar(0.717)
  const far = decal(scene, 'riga', 44, 19, -15.86, 3.9, 0, { rot: [0, PI / 2, 0], unlit: true })
  far.material.fog = false
  far.material.color.setScalar(0.844)
  glowingWindow(scene, 7.64, 8.96, -8.93, 3.98, -6.32)
  const windowLight = glowingWindow(scene, 19.1, 7.46, -8.705, 4.855, -0.7)
  windowLight.rotation.set(0, PI / 2, -Math.atan2(run, rise), 'ZYX')
  library(c)
  treasures(c)
  lamp(c)
  windowBox(c)
  for (let i = 0; i < 2; i++) {
    const x = xl + 0.357 + 0.439 * i
    c.put('pot', i % 2 ? 0x9c4a28 : 0xd99152, x, 1.91, -6.21, 0.552, 0.406, 0.552, 0, 'stone')
    c.put('pole', 0xc56337, x, 2.09, -6.21, 0.623, 0.144, 0.623, 0, 'stone')
    bouquet(c, x, 2.13, -6.22, 0.95, undefined, 314 + i * 133)
  }
  for (let i = 0; i < 3; i++) {
    const x = [-6.489, 6.06, 9.44][i],
      y = [6.77, 6.9, 4.16][i]
    const z = i === 2 ? -2.8 : -5.816
    for (const s of [-1, 1]) c.post(0x4a2d21, [x + s * 0.28, y, z], [x, y + 1.3, z], 0.024)
    c.put('pot', i === 1 ? 0x7c3c28 : 0x274551, x, y, z, 0.716, 0.671, 0.716, 0, 'glaze')
    c.put('pole', brass, x, y + 0.205, z, 0.754, 0.074, 0.754, 0, 'foil')
    herb(c, x, y + 0.26, z, 1.273, 32, 716 + i * 31)
    trailing(c, x, y + 0.26, z, 0.792, i === 2 ? 3.5 : 2.238)
  }
  c.bake()
  batchDetail(c.node, true)(7, quality)
  scene.add(new T.HemisphereLight(0xfff2ee, 0xffcdce, 0.91))
  const key = sun(scene, 0xffdeab, 6.011, -17.1, 10.18, 4.74, 13.43, quality === 'high' ? 3072 : 2048)
  afternoon(
    scene,
    [-5.137, -3.762, -2.221, 1.56, 4.686].map((z) => [
      [-11.074, 3.062, z],
      [-7.168, 5.933, z],
    ]),
    key,
    0.053,
  )
  key.shadow.radius = 3.799
  key.shadow.normalBias = 0.016
  key.shadow.bias = -0.000107
  const rim = sun(scene, 0xffc68c, 2.214, -4, 4, -9)
  sun(scene, 0xc0e2ff, 0.85, 5, 4, 8)
  const bounce = sun(scene, 0xfff1de, 1.386, 3.3, 12.4, 8.42, quality === 'high' ? 11.8 : 0, 1536)
  bounce.shadow.radius = 4.1
  const gold = new T.PointLight(0xffbb6a, 11.76, 9, 2)
  gold.position.set(-7.467, 4.15, -3.212)
  scene.add(gold)
  const dust = haze(scene, 0xffedc9, 244, [17, 7.8, 11], 0.67, 0.029)
  dust.root.position.set(-1.36, 3.8, -1.48)
  return { step: dust.step, key, rim, bounce }
}
