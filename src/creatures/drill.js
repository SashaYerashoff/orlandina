import * as T from 'three'
import { asset, Craft, TAU } from '../art/craft.js'
import { group, mesh } from '../art/shape.js'
import { cream, berry, spruce, needle, gold, steel, log } from '../art/north.js'
import { line } from './common.js'
import { mallet } from '../play/parade.js'

const { sin, cos, PI } = Math
const teal = 0x128787,
  bright = 0xffce42,
  ruby = 0xe1182e

export function orders(parent, elf) {
  const deck = group(parent)
  const r = new T.MeshBasicMaterial({
    color: elf ? 0xe12c42 : 0x0489b7,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
    toneMapped: false,
  })
  const sheet = mesh(
    deck,
    asset('tin signal', () => new T.CircleGeometry(1, 64)),
    r,
  )
  sheet.rotation.x = -PI / 2
  sheet.receiveShadow = sheet.castShadow = false
  const border = new Craft(deck)
  border.put('ring', elf ? 0xff3938 : 0xffe682, 0, 0.005, 0, 2, 2, 0.459, [PI * 0.5, 0, 0], 'bulb')
  border.put('ring', cream, 0, 0.01, 0, 1.812, 1.812, 0.451, [PI * 0.5, 0, 0], 'bulb')
  for (let j = 0; j < 14; j++) {
    const a = (TAU * j) / 14
    const stripe = border.at(0, 0.01, 0, a)
    stripe.bar(j % 2 ? cream : elf ? berry : bright, 0, 0, 0.668, 0.113, 0.009, 0.288, 0.384, 'bulb')
  }
  border.bake()
  return (t, e, on) => {
    const q = elf ? e.trick : e.mallet
    deck.visible = !!(on && !e.dead && q && q.age <= q.wind + (elf ? 0.632 : 0.161))
    if (!deck.visible) return
    deck.position.set(q.x, q.y + 0.042, q.z)
    deck.scale.set(q.radius, 1, q.radius)
    border.node.rotation.y = 2 * t + q.age * 2
    r.opacity = 0.372 + 0.117 * sin(21 * t) + 0.21 * Math.min(1, q.age / q.wind)
  }
}

function rubberMallet(root) {
  const b = new Craft(root, 0.261, mallet.y, 0)
  const x = mallet.x - 0.261
  const z = mallet.length
  b.ball(berry, 0.026, 0, 0.008, 0.201, 0.232, 0.203, 0, 'glaze')
  b.put('pole', berry, 0.077, 0, 0.189, 0.176, 0.394, 0.174, [PI / 2, 0.345, 0], 'glaze')
  b.put('pole', gold, 0.111, 0, 0.304, 0.189, 0.131, 0.191, [PI / 2, 0.345, 0], 'foil')
  b.ball(cream, x, 0, 0.396, 0.211, 0.211, 0.213)
  b.put('pole', log, x, 0, 0.612, 0.071, 0.586, 0.071, [PI / 2, 0, 0], 'oak')
  b.put('pole', gold, x, 0, 0.691, 0.091, 0.102, 0.093, [PI / 2, 0, 0], 'foil')
  b.put('pole', teal, x, 0, z, 0.274, 0.617, 0.274, [0, 0, PI / 2], 'glaze')
  for (const d of [-1, 1]) {
    b.put('pole', gold, x + 0.202 * d, 0, z, 0.303, 0.076, 0.303, [0, 0, PI / 2], 'foil')
    b.put('coin', ruby, x + 0.291 * d, 0, z, 2 * mallet.r, 0.13, 2 * mallet.r, [0, 0, PI / 2], 'velvet')
    b.put('coin', cream, x + 0.356 * d, 0, z, 0.243, 0.017, 0.243, [0, 0, PI / 2], 'paint')
    b.put('coin', ruby, x + 0.369 * d, 0, z, 0.167, 0.016, 0.167, [0, 0, PI / 2], 'paint')
    b.put('coin', cream, x + 0.376 * d, 0, z, 0.082, 0.021, 0.082, [0, 0, PI / 2], 'paint')
  }
  const hand = b.bake()
  hand.name = 'Mallet'
  return hand
}

function boot(root, s, elf) {
  const b = new Craft(root, 0.176 * s, 0.367, 0)
  b.put('pole', cream, 0, -0.139, 0, 0.162, 0.277, 0.167)
  for (let j = 0; j < 3; j++)
    b.put('pole', elf ? berry : needle, 0, -0.093 * j - 0.057, 0, 0.171, 0.052, 0.171)
  b.put('pole', gold, 0, -0.233, 0, 0.211, 0.043, 0.194, 0, 'foil')
  const leg = b.bake()
  const a = new Craft(leg, 0, -0.276, 0)
  a.ball(elf ? spruce : steel, 0, 0, 0.071, 0.227, 0.182, 0.34, 0, 'glaze')
  a.put('pole', steel, 0, -0.071, 0.066, 0.213, 0.04, 0.339, 0, 'glaze')
  a.bar(gold, 0, 0.052, 0.144, 0.123, 0.062, 0.047, [0.488, 0, 0], 'foil')
  a.bar(steel, 0, 0.062, 0.163, 0.068, 0.026, 0.036, [0.488, 0, 0])
  if (elf) {
    line(
      a,
      'toe curl',
      spruce,
      [
        [0, -0.006, 0.166],
        [0, 0.007, 0.223],
        [0, 0.067, 0.269],
        [0, 0.156, 0.246],
      ],
      (t) => 0.086 * (1 - t) + 0.014,
      'glaze',
    )
    a.ball(gold, 0, 0.153, 0.245, 0.093, 0.092, 0.098, 0, 'foil')
  }
  const shoe = a.bake()
  return (swing, bend, heels) => {
    const angle = -swing * 0.714 - heels * 0.842
    leg.rotation.x = angle
    leg.scale.y = 1 - bend * 0.42
    shoe.rotation.x = -angle + 0.353 * heels
    const bottom = 0.091 + 0.276 * cos(angle) * leg.scale.y
    leg.position.y = bottom + Math.max(swing, 0) * 0.112 + 0.123 * heels
  }
}

export function hinges(root, isElf) {
  const legs = [],
    arms = []
  for (const s of [-1, 1]) {
    legs.push(boot(root, s, isElf))
    if (s === 1 && !isElf) {
      arms.push(rubberMallet(root))
      break
    }
    const a = new Craft(root, s * 0.261, 0.664, 0.024)
    const coat = isElf ? spruce : berry
    a.ball(coat, 0.014 * s, 0.022, 0, 0.211, 0.21, 0.206)
    a.put('pole', coat, 0.087 * s, -0.144, 0.079, 0.161, 0.384, 0.162, [-0.339, 0, 0.416 * s])
    a.put('coin', gold, s * 0.14, -0.262, 0.12, 0.213, 0.107, 0.216, [-0.339, 0, 0.416 * s], 'foil')
    a.ball(
      isElf ? berry : cream,
      0.167 * s,
      -0.347,
      0.151,
      0.201,
      0.237,
      0.217,
      0,
      isElf ? 'velvet' : 'glaze',
    )
    a.ball(isElf ? berry : cream, 0.111 * s, -0.343, 0.206, 0.091, 0.148, 0.104, [0, 0, 0.26 * s])
    arms.push(a.bake())
  }
  return (t, e) => {
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1
      const arm = arms[i],
        leg = legs[i]
      if (isElf) {
        leg(0, e.bend, e.heel * (i ? 0.33 : 1))
        arm.position.y = 0.664 - 0.127 * e.bend
        arm.rotation.x = -0.781 - s * 0.488 * cos(t * 5.168) - 1.345 * e.heel + 1.314 * e.bend
        arm.rotation.z = s * (0.331 + 0.218 * e.heel)
      } else {
        const step = s * sin(TAU * e.phaseStep) * e.march
        leg(step, 0, 0)
        arm.rotation.x = i ? e.arm : -0.599 + step * 0.767 - 0.927 * e.focus
        if (!i) arm.rotation.z = -e.focus * 0.516
      }
    }
  }
}
