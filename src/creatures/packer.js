import { Craft, asset, TAU } from '../art/craft.js'
import { group, smooth, sweep } from '../art/shape.js'
import { cream, lacquer, gold } from '../art/north.js'
import { wrapping, lid } from './unfold.js'
import { paper } from '../art/joulu.js'
import { printRoom } from './paperFeed.js'
import { monitor } from './monitor.js'
import { gripZ, gripY, holdGift, pincers } from './pincers.js'

const { sin, cos, PI, max, min } = Math
const black = 0x291832,
  bordeaux = 0x801e24,
  copper = 0xac5417,
  glint = 0xffd58f
const flat = [PI / 2, 0, 0]
function housing(parent) {
  const a = new Craft(parent)
  a.box(bordeaux, 0, 0.718, 0, 1.044, 0.747, 0.746, 0, 'glaze', 'cushion')
  a.box(lacquer, 0, 0.742, 0.071, 1.029, 0.671, 0.696, 0, 'glaze', 'cushion')
  a.box(black, 0, 0.463, 0.113, 0.904, 0.161, 0.614, 0, 'bronze', 'cushion')
  a.box(0xc51722, 0, 0.688, 0.247, 0.977, 0.588, 0.356, 0, 'glaze')
  a.bar(gold, 0, 0.669, 0.431, 0.973, 0.128, 0.045, 0, 'foil')
  a.bar(copper, 0, 0.713, 0.433, 0.161, 0.647, 0.054, 0, 'foil')
  a.bar(gold, 0, 0.724, 0.452, 0.147, 0.647, 0.027, 0, 'foil')
  a.put('pole', black, 0, 1.108, 0.016, 0.464, 0.224, 0.461, 0, 'bronze')
  for (let j = 0; j < 4; j++)
    a.put('pole', j % 3 === 0 ? gold : 0x857076, 0, 1.043 + 0.043 * j, 0.418, 0.023, 0.421, 0, 'foil')
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      a.put('berry', gold, 0.432 * s, 0.674 + t * 0.242, 0.431, 0.042, 0.044, 0.041, 0, 'foil')
      a.put('berry', black, 0.432 * s, 0.674 + t * 0.242, 0.451, 0.013, 0.013, 0.006)
      a.put('berry', copper, 0.052 * s, 0.97 + t * 0.044, 0.467, 0.02, 0.02, 0.023, 0, 'bronze')
    }
    a.bar(gold, 0.508 * s, 0.659, 0.037, 0.091, 0.149, 0.727, 0, 'foil')
    a.box(bordeaux, s * 0.312, 0.436, 0.416, 0.239, 0.216, 0.122, 0, 'glaze')
    a.box(0xe22e26, s * 0.314, 0.437, 0.461, 0.186, 0.166, 0.049, 0, 'glaze')
    for (let i = 0; i < 3; i++)
      a.bar(black, s * 0.312, 0.398 + i * 0.037, 0.488, 0.123, 0.023, 0.029, 0, 'bronze')
  }
  // A brass enamel number 9 on the front access hatch.
  a.put('coin', bordeaux, 0, 0.707, 0.471, 0.384, 0.054, 0.386, flat, 'glaze')
  a.put('coin', gold, 0, 0.707, 0.497, 0.361, 0.056, 0.362, flat, 'foil')
  a.put('coin', 0x16353b, 0, 0.707, 0.518, 0.322, 0.036, 0.321, flat, 'glaze')
  a.put('hoop', cream, 0, 0.739, 0.534, 0.142, 0.144, 0.364, 0, 'foil')
  a.put('hoop', glint, 0, 0.74, 0.541, 0.125, 0.133, 0.274, 0, 'foil')
  a.put(
    asset('the ninth worker', () =>
      sweep(
        [
          [0.061, 0.751, 0.543],
          [0.059, 0.674, 0.544],
          [0.026, 0.621, 0.543],
          [-0.046, 0.611, 0.542],
        ],
        0.013,
        11,
        7,
      ),
    ),
    cream,
    0,
    0,
    0,
    1,
    1,
    1,
    0,
    'foil',
  )
  a.bake()
}

function boot(parent, s) {
  const ankle = new Craft(parent, s * 0.283, 0.341, 0.013)
  ankle.put('pole', black, 0, -0.013, 0, 0.214, 0.251, 0.211, 0, 'bronze')
  const spring = asset('leg spring', () =>
    sweep(
      Array.from({ length: 41 }, (_, j) => {
        const a = (TAU * 3.149 * j) / 40
        return [0.101 * sin(a), 0.101 - j * 0.006, 0.101 * cos(a)]
      }),
      0.029,
      51,
      7,
    ),
  )
  ankle.put(spring, 0x927678, 0, 0, 0, 1, 1, 1, 0, 'foil')
  const trunk = ankle.bake()
  const foot = new Craft(trunk, 0, -0.342, 0.052)
  foot.box(black, 0, 0.041, 0.046, 0.452, 0.088, 0.541, 0, 'bronze', 'cushion')
  foot.box(copper, 0, 0.117, 0.052, 0.439, 0.157, 0.531, 0, 'foil', 'cushion')
  foot.box(gold, 0, 0.139, 0.071, 0.438, 0.181, 0.512, 0, 'foil', 'cushion')
  foot.box(bordeaux, 0, 0.203, -0.024, 0.384, 0.169, 0.341, 0, 'glaze')
  foot.box(lacquer, 0, 0.221, -0.021, 0.39, 0.128, 0.357, 0, 'glaze')
  for (let j = 0; j < 3; j++) {
    foot.put('berry', glint, s * 0.194, 0.216, (j - 1) * 0.119 - 0.023, 0.034, 0.037, 0.034, 0, 'foil')
    foot.bar(0x9b4726, 0, 0.047, 0.034 + (j - 1) * 0.161, 0.458, 0.039, 0.037, 0, 'bronze')
  }
  for (const i of [-1, 1]) foot.put('berry', gold, 0.127 * i, 0.231, 0.154, 0.034, 0.033, 0.036, 0, 'foil')
  foot.bake()
  return (t, k) => {
    const bob = sin(7.13 * t + s * 1.564)
    trunk.rotation.x = k.lift * (0.327 * s + 0.117 * bob) - 0.041 * k.stun
    trunk.rotation.z = s * 0.063 * k.lift
    trunk.position.y = 0.342 + max(0, sin(t * 4.38 * s)) * 0.045 * k.charge + 0.051 * k.hit
    foot.node.rotation.y = 0.118 * s
  }
}
function controls(b, t) {
  const u = min(1, b.time / b.duration),
    pre = b.phase === 'warn',
    charge = b.phase === 'charge'
  const acquiring = b.phase === 'recover'
  const hold = pre || b.phase === 'ready' || b.phase === 'wait' || acquiring
  const fold = pre ? smooth(u / 0.877) : 0
  const load = acquiring ? smooth((u - 0.547) / 0.401) : 1
  const charging = charge ? sin(u * PI) : 0
  const snap = b.phase === 'sealed' ? smooth(b.time / 0.163) : 0
  const flight = charge ? u : hold ? 0 : 1
  const lift = charging + (acquiring ? sin(u * PI) : 0)
  const hit = min(1, b.flash * 8 + (b.phase === 'fall' ? 1 : 0))
  const thrust = charge ? sin(min(1, u * 2.236) * PI) : 0
  const stun = b.weak ? smooth(b.time / 0.193) : acquiring ? 1 - smooth(u / 0.363) : 0
  const chargeUp = pre ? sin(u * PI) : 0
  const opening = b.phase === 'ready' ? sin(u * PI) ** 2 * 1.798 : 0
  const newBox = 0.017 * sin(t * 5.31) * (1 - fold)
  const y = gripY - 0.189 * (1 - fold) + newBox + 0.104 * chargeUp - 0.291 * (1 - load)
  const z = gripZ - 0.09 * chargeUp
  return {
    y,
    z,
    opening,
    hold,
    load,
    fold,
    lift,
    flight,
    hit,
    thrust,
    stun,
    snap,
    charging,
    charge: chargeUp,
  }
}
export function packer(parent, print = paper) {
  const root = group(parent),
    body = group(root)
  housing(body)
  const turn = printRoom(body, print)
  const head = monitor(body)
  const bootL = boot(root, 1),
    bootR = boot(root, -1)
  const arms = [-1, 1].map((s) => pincers(body, s))
  const box = wrapping(parent, print)
  const held = lid(body, print)
  const hold = holdGift(body, held, print)
  const pose = function (t, b) {
    const c = controls(b, t)
    body.position.y = -0.088 * c.stun - 0.043 * c.snap + 0.044 * c.hit + 0.057 * c.thrust
    body.rotation.x = 0.179 * c.stun + 0.126 * c.snap - 0.094 * c.thrust
    bootL(t, c)
    bootR(t, c)
    for (const arm of arms) arm.update(t, c)
    head(b, t, c)
    hold(c)
    const drum = t * 0.538 + c.fold * TAU + c.thrust * 2.631 + c.stun * 0.061 * sin(t * 29.12)
    turn(t, drum, c.charging + 0.839 * c.hit)
  }
  return { root, effects: box.apply, box, pose, held, arms }
}
