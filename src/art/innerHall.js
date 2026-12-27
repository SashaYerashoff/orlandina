import * as T from 'three'
import { Craft, halo, TAU } from './craft.js'
import { panes, rose, star, giltDoor } from './rose.js'
import { maple } from './momiji.js'
import { lilies } from './lotus.js'
import { relief } from './faience.js'
import { garland } from './north.js'
import { randomSeed } from '../core/catalog.js'

const { PI, sin, cos, min, abs } = Math
const black = 0x202335,
  gold = 0xfab64b,
  copper = 0xa26931,
  ivory = 0xffefb7,
  cherry = 0xbc2021
const plane = [PI * 0.5, 0, 0],
  ends = [-1, 1]
const edge = [0x094956, 0x11376a, 0x88192b, 0x1d3f57]
const ground = [0x488477, 0x9c5e36, 0x52273d, 0x225885]
const top = [0xf1c780, 0xfabf74, 0xff9459, 0x7bb5cb]

function gear(b, r, body = 0x9b5b36) {
  b.put('ring', gold, 0, 0, 0, r * 2, r * 2, r * 2.7, 0, 'foil')
  b.put('ring', body, 0, 0, 0, r * 1.77, r * 1.77, r * 3.1)
  b.put('ring', body, 0, 0, 0, r * 0.719, r * 0.719, r * 3.6)
  for (let i = 0; i < 24; i++) {
    const a = (TAU * i) / 24
    b.bar(body, r * sin(a), r * cos(a), 0, r * 0.169, r * 0.194, r * 0.14, [0, 0, -a], 'foil')
    if (i % 4 === 0) {
      b.bar(
        body,
        0.497 * r * sin(a),
        0.497 * r * cos(a),
        0,
        r * 0.093,
        r * 0.827,
        r * 0.091,
        [0, 0, -a],
        'foil',
      )
      b.put('berry', gold, 0.822 * r * sin(a), 0.822 * r * cos(a), 0.066 * r, r * 0.108, r * 0.108, r * 0.067)
    }
  }
  b.put('coin', gold, 0, 0, 0, r * 0.451, r * 0.277, r * 0.451, plane, 'foil')
  b.put('coin', black, 0, 0, r * 0.157, r * 0.231, r * 0.156, r * 0.231, plane)
}
function dial(b, seconds) {
  b.put('coin', black, 0, 0, 0, 2.1, 0.171, 2.1, plane)
  b.put('coin', ivory, 0, 0, 0.053, 1.916, 0.131, 1.916, plane)
  b.put('ring', gold, 0, 0, 0.112, 2.05, 2.05, 1.929, 0, 'foil')
  for (let j = 0; j < 60; j++) {
    const a = (j * PI) / 30
    b.bar(
      j % 5 ? copper : black,
      0.839 * sin(a),
      0.839 * cos(a),
      0.12,
      j % 5 ? 0.016 : 0.061,
      j % 5 ? 0.08 : 0.184,
      0.019,
      [0, 0, -a],
      'paint',
    )
  }
  b.bar(black, 0.227, 0.147, 0.138, 0.047, 0.742, 0.029, [0, 0, -0.991], 'paint')
  if (seconds) b.bar(cherry, -0.134, 0.304, 0.162, 0.038, 1, 0.022, [0, 0, 0.403], 'paint')
  b.ball(gold, 0, 0, 0.171, 0.172, 0.177, 0.068)
}
function beacon(b, x, y, z, id) {
  b.put('pole', edge[id], x, y - 0.397, z, 0.181, 0.799, 0.181)
  b.put('pole', gold, x, y - 0.171, z, 0.31, 0.093, 0.31)
  b.put('pole', gold, x, y + 0.346, z, 0.321, 0.091, 0.321)
  b.put('pot', ivory, x, y + 0.076, z, 0.281, 0.421, 0.281, 0, 'bulb', false)
  b.put('sprig', edge[id], x, y + 0.511, z, 0.508, 0.29, 0.492)
  b.ball(gold, x, y + 0.669, z, 0.089)
}
function sunSeal(b, scale) {
  b.put('coin', cherry, 0, 0, 0, scale * 0.86, 0.062, scale * 0.86, 0, 'bulb', false)
  b.put('coin', gold, 0, 0.017, 0, scale * 0.63, 0.049, scale * 0.63, 0, 'bulb', false)
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12
    b.bar(
      gold,
      0.638 * scale * sin(a),
      0,
      0.638 * scale * cos(a),
      0.11 * scale,
      0.049,
      0.336 * scale,
      a,
      'bulb',
    )
  }
}

function surface(b, f, id) {
  const { w, d } = f
  const side = f.side != null
  const trim = side ? 0x8471b3 : edge[id]
  const finish = side ? 0xe9a3e4 : top[id]
  b.box(trim, 0, -0.482, 0, w, 0.578, d)
  b.box(gold, 0, -0.224, 0, w, 0.206, d, 0, 'foil')
  b.box(trim, 0, -0.119, 0, w - 0.048, 0.167, d - 0.048)
  b.box(finish, 0, -0.059, 0, w - 0.374, 0.127, d - 0.374, 0, id === 1 ? 'stone' : 'paint')
  for (const s of ends) {
    b.bar(gold, 0, -0.517, (s * d) / 2, w, 0.065, 0.07, 0, 'foil')
    b.bar(gold, (s * w) / 2, -0.517, 0, 0.07, 0.065, d, 0, 'foil')
    for (const a of ends) {
      const x = s * (w / 2 - 0.188),
        z = a * (d / 2 - 0.188)
      b.put('pole', gold, x, -0.367, z, 0.317, 0.811, 0.317, 0, 'foil')
      b.put('berry', panes[id][1], x, 0.057, z, 0.214, 0.123, 0.214, 0, 'bulb', false)
    }
  }
  if (id === 1) {
    b.bar(0xa16039, 0, -6.733, 0, w - 0.347, 12.831, d - 0.561, 0, 'stone')
    relief(b, 2, 0, -1.246, d / 2 - 0.246, w - 0.3, 0.913, 0, 3)
    b.bar(trim, 0, -1.992, 0, w - 0.131, 0.523, d - 0.424)
  }
  if (id === 0) {
    b.put('pot', trim, 0, -0.931, 0, w * 0.878, 0.43, d * 0.88)
    b.put('pot', gold, 0, -1.19, 0, w * 0.614, 0.186, d * 0.619, 0, 'foil')
    b.put('sprig', trim, 0, -1.861, 0, w * 0.526, 1.328, d * 0.562, [PI, 0, 0])
    b.put('berry', gold, 0, -2.576, 0, 0.332, 0.398, 0.332)
  }
  if (id === 2)
    for (let k = 0; k < 6; k++) {
      const z = ((k - 2.5) * (d - 0.441)) / 6
      b.bar(k % 2 ? 0xd37453 : 0xe69757, 0, -0.005, z, w - 0.477, 0.033, (d - 0.46) / 6 - 0.017, 0, 'oak')
    }
  if (id === 3) {
    b.put('pole', black, 0, -6, 0, 0.958, 10.741, 0.958, 0, 'foil')
    b.put('coin', copper, 0, -0.947, 0, w - 0.163, 0.298, d - 0.163, 0, 'foil')
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8
      b.bar(gold, (w * 0.5 - 0.13) * sin(a), -0.92, (d * 0.5 - 0.13) * cos(a), 0.342, 0.256, 0.517, a, 'foil')
    }
  }
  if (f.resting) {
    for (const s of ends) beacon(b, s * (w / 2 - 0.243), 0.864, -d * 0.377, id)
  }
  if (f.index === 4 || f.index === 0) {
    for (let i = 0; i < 2; i++)
      for (const s of ends)
        b.post(
          trim,
          [s * 0.672, 0.044, 0.714 - i * 0.732],
          [0, 0.044, 0.371 - i * 0.732],
          0.111,
          'paint',
          true,
        )
  }
  if (!f.socket && !f.resting && !f.lantern) {
    const r = min(w, d) * 0.615
    b.put('ring', side ? ivory : trim, 0, 0.027, 0, r, r, 0.249, plane, 'paint', false)
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * PI) / 4
      b.put(
        'slab',
        trim,
        0.323 * r * sin(a),
        0.029,
        0.323 * r * cos(a),
        0.209,
        0.027,
        0.207,
        a + 0.785,
        'paint',
        false,
      )
    }
  }
}

export function chamberDeck(scene, room, f) {
  const b = new Craft(scene, f.x, f.y, f.z)
  const { id } = room
  surface(b, f, id)
  const root = b.bake()
  let animate
  if (f.index === 9) {
    const c = new Craft(root, 0, 0, -0.511)
    animate = giltDoor(c, id, true, true)
    c.bake()
  }
  if (f.side === 1) {
    const c = new Craft(root, 0, 1.061, 0)
    star(c, 0, 0, 0, 1.725)
    halo(c.node, 0, 0, 0.392, 0xffd849, 3.376, 0.694)
    const reward = c.bake()
    animate = (t) => {
      reward.visible = !room.star
      reward.position.y = 1.069 + 0.123 * sin(t * 3.147)
      reward.rotation.y = 0.611 * sin(1.598 * t)
    }
  }
  if (f.socket) {
    const c = new Craft(root, 0, 0.052, 0)
    sunSeal(c, 1.754)
    const key = c.bake()
    const glow = halo(root, 0, 0.438, 0, 0xfd9921, 2.927, 0.54)
    animate = (t) => {
      const on = room.switches.has(f.index)
      glow.material.opacity = on ? 0.119 : 0.553 + 0.16 * sin(4 * t)
      key.position.y = on ? 0.018 : 0.064
      if (!on) key.rotation.y = t * 0.575
    }
  }
  if (f.lantern) {
    const c = new Craft(root, 0, 0.041, 0)
    c.put('coin', 0xffefb5, 0, 0, 0, 2.362, 0.037, 2.362, 0, 'bulb', false)
    c.put('ring', cherry, 0, 0.029, 0, 2.05, 2.05, 0.184, plane, 'paint', false)
    for (let j = 0; j < 5; j++) {
      const angle = (j * TAU) / 5
      c.ball(0xeb4651, 0.381 * sin(angle), 0.037, 0.381 * cos(angle), 0.341, 0.034, 0.771, angle, 'paint')
    }
    const flower = c.bake()
    const shade = new Craft(root, 0, 0.059, 0)
    shade.put('coin', 0xf71f17, 0, 0, 0, 2.361, 0.027, 2.361, 0, 'bulb', false)
    const alarm = shade.bake()
    animate = (t) => {
      const warning = f.lit && f.timer < 2.11
      flower.visible = !warning && !f.disabled
      alarm.visible = warning && !f.disabled
      alarm.scale.setScalar(0.91 + 0.086 * sin(t * 26))
    }
  }
  if (f.gear) {
    const a = new Craft(root, 0, 0.036, 0)
    const face = a.at(0, 0, 0, 0, 1.076).tilt(-PI / 2, 0, 0.32)
    dial(face, true)
    const clock = a.bake()
    animate = () => {
      clock.rotation.y = room.clock * (f.index % 2 ? 0.811 : -0.964)
    }
  }
  return () => {
    root.position.set(f.x, f.y, f.z)
    animate?.(room.time)
  }
}

export function pendulum(scene, m) {
  const fixed = new Craft(scene, m.f.x, m.f.y + 6.306, m.f.z)
  fixed.bar(black, 0, 0.218, 0, 24, 0.406, 0.632)
  fixed.bar(gold, 0, 0.23, 0.294, 24, 0.116, 0.111, 0, 'foil')
  fixed.put('coin', gold, 0, 0, 0, 1.371, 0.722, 1.371, plane, 'foil')
  fixed.put('coin', edge[0], 0, 0, 0.384, 1.017, 0.084, 1.017, plane)
  fixed.bake()
  const b = new Craft(scene, m.f.x, m.f.y + 6.306, m.f.z)
  b.put('pole', gold, 0, -2.827, 0, 0.093, 5.63, 0.092, 0, 'foil')
  for (const e of ends) b.put('pole', copper, e * 0.127, -2.824, 0, 0.041, 5.637, 0.041)
  const weight = b.at(0, -5.73, 0)
  weight.ball(copper, 0, 0, 0, 1.172, 1.172, 0.846, 0, 'foil')
  weight.put('ring', gold, 0, 0, 0.304, 1.059, 1.059, 0.733, 0, 'foil')
  weight.put('coin', cherry, 0, 0, 0.407, 0.712, 0.088, 0.712, plane)
  weight.bar(ivory, 0, 0, 0.451, 0.474, 0.114, 0.079, 0, 'bulb')
  const node = b.bake()
  return (p) => {
    node.rotation.z = m.angle
    node.visible = p.z > m.z - 0.682
  }
}

function arcade(b, id, seed) {
  const c = edge[id],
    lit = panes[id][1]
  for (const s of ends) {
    const x = 4.559 * s
    b.bar(ground[id], x, 1.861, 0.232, 0.841, 21.64, 1.037, 0, 'stone')
    for (let i = 0; i < 5; i++) {
      const y = -3.289 + i * 3.761
      b.bar(c, x, y, 0.26, 1.241, 0.427, 1.231)
      b.bar(gold, x, y + 0.29, 0.261, 1.281, 0.119, 1.33, 0, 'foil')
      b.bar(c, x, y + 1.881, 0.753, 0.127, 2.673, 0.164)
    }
  }
  if (id === 1) {
    const capital = b.at(0, -6, 1.47)
    capital.put('pole', 0xb47c55, 0, 8.52, 0, 2.244, 18, 2.244)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU
      capital.put('pole', 0xd5925c, 1.043 * sin(a), 8.56, 1.043 * cos(a), 0.288, 17.42, 0.288)
    }
    for (const y of [2.83, 6.32, 11.461, 15.92]) {
      capital.put('pole', 0x163663, 0, y, 0, 2.641, 0.701, 2.641)
      for (const d of ends) capital.put('pole', gold, 0, y + d * 0.416, 0, 2.679, 0.175, 2.679, 0, 'foil')
    }
    capital.put('pot', 0x247582, 0, 17.65, 0, 4.729, 2.139, 4.729)
    capital.box(gold, 0, 18.733, 0, 4.953, 0.227, 4.953)
    relief(b, 1, 0, 9.82, 0.017, 9.287, 1.813, 0, 4)
    for (const s of ends) {
      const r = b.at(s * 2.761, 5, 0.268)
      r.put('coin', 0x205379, 0, 0, 0, 3.717, 0.481, 3.717, plane)
      sunSeal(r.at(0, 0, 0.276).tilt(PI / 2), 1.883)
      r.put('ring', gold, 0, 0, 0.242, 3.881, 3.881, 2.72, 0, 'foil')
    }
    return
  }
  if (id === 0) {
    b.bar(c, 0, 4.019, -0.631, 9.261, 21.73, 0.54)
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 0.847
      const h = 7.141 - 0.213 * abs(i - 4) ** 2
      b.bar([0x47939d, 0x71bbb7, 0x54a2b3][i % 3], x, h * 0.5 - 2, -0.34, 0.759, h, 0.237, 0, 'bulb')
      b.bar(gold, x, 1.016, -0.181, 0.097, 6.136, 0.093, 0, 'foil')
      for (let j = 0; j < 4; j++) b.bar(c, x, (j - 1) * 1.61, -0.149, 0.94, 0.096, 0.11)
    }
    b.bar(black, 0, 9.181, 0, 9.16, 0.625, 0.87)
    rose(b.at(0, 5.08, 0.051, 0, 3.674), seed % 2 ? 0 : 1, true)
    for (let i = -1; i < 2; i++) {
      const t = b.at(i * 1.562, -2.681, 0.278, 0, 0.901)
      t.bar(0x152934, 0, 0, 0, 1.452, 2.728, 0.427)
      dial(t.at(0, 0.534, 0.28, 0, 0.639), true)
    }
  }
  if (id === 3) {
    b.bar(0x243b55, 0, 3.922, -1.323, 9.263, 22, 0.594)
    for (let i = -3; i <= 3; i++) {
      b.put('pole', i % 2 === 0 ? 0x434a65 : 0x374762, i * 1.273, 3.513, -0.916, 0.947, 24, 0.947)
      for (let j = -1; j < 3; j++)
        b.put('pole', copper, i * 1.273, j * 4.292, -0.912, 1.078, 0.248, 1.078, 0, 'foil')
    }
    for (const x of [-4.3, 4.3]) b.bar(lit, x, 2.141, 0.713, 0.081, 17.4, 0.267, 0, 'bulb')
    garland(b, [-4.174, 7.333, 1.373], [4.174, 7.333, 1.373], 0.997, 14)
  }
}

function japan(b, rng) {
  // A lake under a moon and a procession of vermilion gates.
  b.box(0x145568, 0, -1.414, -22, 122, 0.47, 144, 0, 'glaze')
  for (let i = 0; i < 170; i++) {
    const x = rng() * 36 - 18,
      z = rng() * 74 - 64
    b.box(i % 2 ? 0x286677 : 0x76908c, x, -1.173, z, 0.21 + rng() * 1.64, 0.017, 0.041)
    if (i % 3 === 0) lilies(b, x, -1.16, z, 0.742 + rng(), i)
  }
  for (const s of ends) {
    for (let i = 0; i < 10; i++) {
      const x = s * (10.697 + 2.041 * rng()),
        z = 5 - 7.7 * i
      b.ball(0x30374a, x, -0.964, z, 6.492, 4.841, 8.115)
      maple(b, x, 0.007, z, 1.248 + rng() * 0.716, 615 + i * 139 + s, false)
      const g = b.at(s * 8.944, -1.18, z)
      g.put('pole', cherry, 0, 5.17, 0, 0.457, 10.36, 0.457)
      g.put('pole', black, 0, 1.035, 0, 0.58, 2.089, 0.58)
      for (const y of [4.739, 8.085]) {
        g.bar(cherry, 0, y, 0, 0.473, 0.256, 8.172)
        g.bar(black, 0, y + 0.222, 0, 0.579, 0.184, 8.178)
      }
      for (let k = 0; k < 4; k++) {
        const h = 3.19 - 0.62 * rng(),
          u = k * 1.893 - 2.94
        g.put('pole', black, 0, h + 0.76, u, 0.047, 1.426, 0.047)
        const tint = (i + k) % 3 ? 0xff722c : 0xffe6a3
        g.ball(tint, 0, h, u, 0.835, 1.28, 0.835, 0, 'bulb')
        for (const e of ends) g.put('pole', black, 0, h + 0.564 * e, u, 0.433, 0.148, 0.428)
      }
    }
  }
}

export function chamberWalls(scene, room, quality) {
  const { id } = room
  const b = new Craft(scene)
  const tint = panes[id]
  const rng = randomSeed(367521 + id * 173)
  const effects = []
  if (id === 2) japan(b, rng)
  else {
    b.bar(edge[id], 0, -7.051, -23, 76, 0.415, 116, 0, 'stone')
    for (const s of ends)
      for (let i = 0; i < 9; i++) {
        const z = 5 - 9.252 * i,
          x = s * 11.667
        const base = b.at(x, 0, z, (-s * PI) / 2)
        arcade(base, id, i)
        if (id === 3) {
          const c = new Craft(scene, x - s * 2.229, i % 2 ? 4.827 : 1.027, z)
          c.node.rotation.y = (-s * PI) / 2
          gear(c, i % 2 ? 2.672 : 4.12, i % 3 ? 0xd39b57 : 0x58abac)
          const wheel = c.bake()
          effects.push(() => {
            wheel.rotation.order = 'YXZ'
            wheel.rotation.z = (i % 2 ? 0.451 : -0.292) * room.clock
          })
        }
        if (id === 1) {
          const slab = base.at(0, 1, -1.126)
          slab.bar(0x172b52, 0, 2.641, 0, 9.312, 23.117, 0.534, 0, 'stone')
          for (let k = 0; k < 24; k++) {
            star(slab, rng() * 8 - 4, rng() * 14 - 4, 0.321, rng() * 0.334 + 0.084)
          }
        }
      }
    for (let i = 0; i < 23; i++) {
      const q = rng() * TAU
      b.put('pole', id === 0 ? 0x4c5951 : 0x3f4357, 7.267 * cos(q), -7.342, -i * 3, 1.42, 3.331, 1.42)
    }
  }
  if (id === 2) {
    b.ball(0xffdfad, -3.721, 10.47, -76, 15.11, 15.11, 15.11, 0, 'bulb')
    halo(scene, -3.72, 10.47, -67, 0xffac6c, 31.63, 0.405)
    for (const x of [-8.546, 8.546]) b.put('pole', cherry, x, 5.074, -65, 0.881, 17.883, 0.881)
    b.bar(cherry, 0, 9.762, -65, 22.94, 1.471, 1.31)
    b.bar(black, 0, 10.615, -65, 23.441, 0.37, 1.61)
    b.bar(cherry, 0, 6.895, -65, 20.671, 0.518, 0.551)
  } else if (id === 3) {
    dial(b.at(0, 6, -68, 0, 12.181), true)
    for (const s of ends) gear(b.at(12 * s, 8, -65, 0, 1.79), 4.271, 0x7fbbd2)
  } else {
    b.bar(edge[id], 0, 4, -66, 32, 28, 2)
    rose(b.at(0, 6, -63.7, 0, 10.47), id, true, true)
    for (const x of ends) b.bar(copper, x * 10.65, 5, -58, 0.676, 28, 1.432)
  }
  for (let i = 0; i < 44; i++) {
    const x = (i % 2 ? 1 : -1) * (3.9 + 5.623 * rng()),
      z = 5 - i * 1.548
    const y = 1.536 + 6.796 * rng()
    if (id === 0 || id === 2) {
      b.put('pole', copper, x, y + 7.396, z, 0.019, 14.73, 0.019)
      b.put('pot', gold, x, y, z, 0.308, 0.187, 0.308)
      b.ball(id === 0 ? 0xffdf87 : 0xff993a, x, y - 0.347, z, 0.394, 0.69, 0.397, 0, 'bulb')
    } else {
      b.put('berry', tint[1], x, y, z, 0.142, 0.159, 0.133, 0, 'bulb', false)
    }
    if (i % 2 && quality !== 'low') halo(scene, x, y - 0.324, z, tint[2], id === 2 ? 2.2 : 1.389, 0.538)
  }
  b.bake()
  return () => {
    for (const spin of effects) spin()
  }
}
