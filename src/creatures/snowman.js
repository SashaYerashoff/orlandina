import { asset, Craft, TAU, softSpot, halo } from '../art/craft.js'
import { group, sweep } from '../art/shape.js'
import { powder, pattern } from '../art/frost.js'
import { berry, spruce, needle, gold, cream, log, snow } from '../art/north.js'
import { form, line, pair, mint, ink } from './common.js'
import { snowScale, windmill } from '../play/snowball.js'
const { sin, cos, PI, min } = Math
const teal = 0x137677,
  coal = 0x281b2b,
  red = 0xe82e28

function snowHat(parent) {
  const a = parent.at(0.009, 0.384, -0.027).tilt(0.081, -0.171)
  a.put('coin', needle, 0, 0, 0, 0.931, 0.079, 0.886, 0, 'glaze')
  a.put('coin', teal, 0, 0.049, 0, 0.849, 0.023, 0.803, 0, 'glaze')
  a.put('pot', needle, 0, 0.219, 0, 0.572, 0.407, 0.576, 0, 'velvet')
  a.put('pot', berry, 0, 0.113, 0, 0.511, 0.123, 0.515, 0, 'velvet')
  a.put('pole', gold, 0, 0.175, 0, 0.536, 0.024, 0.537, 0, 'foil')
  a.put('coin', teal, 0, 0.41, 0, 0.618, 0.061, 0.612, 0, 'glaze')
  a.ball(snow, 0, 0.448, 0, 0.611, 0.141, 0.608, 0, powder())
  for (let i = 0; i < 5; i++) {
    const angle = (i * TAU) / 5
    a.put(
      'berry',
      snow,
      0.217 * sin(angle),
      0.432,
      0.217 * cos(angle),
      0.186,
      0.104 + 0.066 * sin(angle * 2),
      0.162,
      0,
      powder(),
    )
  }
  for (let i = 0; i < 3; i++) {
    a.put('leaf', spruce, -0.17 - i * 0.031, 0.157 + 0.032 * i, 0.213, 0.641, 0.491, 0.213, [
      -1.261,
      0.219,
      -i * 0.468,
    ])
    a.put('berry', red, -0.196 + 0.04 * i, 0.126 + 0.041 * (i % 2), 0.249, 0.079, 0.081, 0.073, 0, 'glaze')
  }
}
function knit(b) {
  const yarn = pattern(3)
  b.put('pole', 0xffffff, 0, 0.839, 0.014, 0.759, 0.186, 0.661, 0, yarn)
  for (const s of [-1, 1])
    b.put('hoop', berry, 0, 0.834 + s * 0.084, 0.012, 0.807, 0.711, 0.556, [PI / 2, 0, 0], 'velvet')
  for (const s of [-1, 1]) {
    const flap = b.at(0.215 + s * 0.047, 0.737, 0.334, 0.36).tilt(0.067, -s * 0.208 + 0.412)
    flap.box(berry, 0, -0.222, 0, 0.174, 0.465, 0.081, 0, 'velvet')
    flap.box(0xffffff, 0, -0.213, 0.041, 0.161, 0.426, 0.031, 0, yarn)
    for (let i = 0; i < 6; i++)
      flap.bar(
        i % 3 ? cream : berry,
        (i - 2.5) * 0.026,
        -0.491,
        0.013,
        0.024,
        0.106,
        0.034,
        [0.18 * i, 0, s * 0.179],
        'velvet',
      )
  }
  b.ball(berry, 0.239, 0.785, 0.292, 0.239, 0.216, 0.213, 0, 'velvet')
}
function twig(parent, s) {
  const b = new Craft(parent, s * 0.296, 0.715, 0.044)
  line(
    b,
    'twig arm ' + s,
    log,
    [
      [0, 0, 0],
      [0.191 * s, 0.116, 0.127],
      [0.34 * s, 0.167, 0.136],
      [0.528 * s, 0.378, 0.129],
      [0.627 * s, 0.421, 0.139],
    ],
    (t) => 0.043 - 0.016 * t,
    'oak',
  )
  b.post(0x743c2e, [0.338 * s, 0.166, 0.127], [0.576 * s, 0.21, 0.286], 0.046, 'oak')
  b.put('berry', cream, s * 0.573, 0.214, 0.284, 0.064, 0.071, 0.061, 0, 'oak')
  const mitten = b.at(0.629 * s, 0.416, 0.113).tilt(-0.114, -s * 0.663)
  mitten.ball(berry, 0, 0.021, 0, 0.273, 0.329, 0.257, 0, 'velvet')
  mitten.ball(red, -s * 0.112, 0.012, 0.074, 0.134, 0.167, 0.144, [0.249, 0, 0.441 * s], 'velvet')
  mitten.put('pot', cream, 0, -0.109, 0, 0.243, 0.132, 0.231, 0, 'velvet')
  mitten.put('pole', teal, 0, -0.116, 0, 0.242, 0.026, 0.228, 0, 'velvet')
  for (let j = 0; j < 4; j++)
    mitten.bar(cream, 0, 0.043, 0.124, 0.021, 0.081, 0.018, [0, 0, (PI * j) / 4], 'velvet')
  return b.bake()
}
function projectile(parent) {
  const a = new Craft(parent)
  a.ball(0xffffff, 0, 0, 0, 0.428, 0.428, 0.428, 0, powder())
  for (let i = 0; i < 8; i++) {
    const t = i * 0.125 * TAU
    a.put(
      'berry',
      i % 3 ? 0xe1eaff : snow,
      0.189 * sin(t),
      0.086 * cos(3 * t),
      0.172 * cos(t),
      0.071,
      0.093,
      0.076,
      0,
      powder(),
    )
  }
  const ball = a.bake()
  const glow = halo(ball, 0, 0, 0, 0x68ddff, 1.246, 0.239)
  const shadow = softSpot(parent, 0.932, 0.871, 0, 0, 0, 0.54)
  const tail = new Craft(parent)
  tail.put('berry', snow, 0, 0, 0, 0.079, 0.082, 0.081, 0, 'text', false)
  tail.put('berry', 0xb7f2ff, 0.082, 0.015, -0.014, 0.043, 0.046, 0.048, 0, 'text', false)
  tail.bake()
  return (t, e, on) => {
    const q = e.pitch
    ball.visible = !!(on && !e.dead && q?.ball)
    shadow.visible = tail.node.visible = !!(ball.visible && q.from)
    if (!ball.visible) return
    const v = q.ball
    ball.position.set(v.x, v.y, v.z)
    ball.rotation.set(t * 9.217, t * 12.33, t * 7.361)
    ball.scale.setScalar(q.size)
    glow.material.opacity = q.reflected ? 0.72 : 0.321
    glow.material.color.set(q.reflected ? 0xffde41 : 0x78edff)
    shadow.position.set(v.x, e.y + 0.044, v.z)
    tail.node.position.set(
      v.x + 0.227 * sin(t * 21.43),
      v.y + 0.209 * cos(t * 16.243),
      v.z + 0.184 * sin(t * 19.127),
    )
  }
}
export function snowman(parent) {
  const root = group(parent),
    body = new Craft(root)
  const figure = form('snowfolk', [
    [0, 0.299, 0.297],
    [0.118, 0.429, 0.452],
    [0.316, 0.477, 0.457],
    [0.471, 0.42, 0.394],
    [0.539, 0.328, 0.333],
    [0.628, 0.365, 0.332],
    [0.742, 0.342, 0.314],
    [0.913, 0.213, 0.249],
    [0.963, 0.015, 0.025],
  ])
  body.put(figure, 0xffffff, 0, 0, 0, 1.071, 1, 1.093, 0, powder())
  for (const [j, z] of [0.486, 0.481, 0.364].entries()) {
    const x = 0.062 * sin(j * 2.412 + 0.411)
    body.put(
      'berry',
      coal,
      x,
      0.225 + j * 0.192,
      z,
      0.121,
      0.113,
      0.089,
      [0.382, j * 0.074, j * 3.13],
      'glaze',
    )
    body.put('berry', 0xc6b4d7, x - 0.021, 0.251 + j * 0.192, z + 0.042, 0.023, 0.018, 0.017)
  }
  knit(body)
  body.bake()
  const h = new Craft(root, 0, 0.931, 0.011)
  h.ball(0xffffff, 0, 0.173, 0.018, 0.866, 0.671, 0.772, 0, powder())
  for (const s of [-1, 1])
    h.ball(0xff9889, s * 0.258, 0.077, 0.289, 0.199, 0.119, 0.054, [0.127, s * 0.662, 0])
  pair(h, 0.162, 0.237, 0.364, 0.892, 1.016, mint)
  const carrot = asset('carrot', () =>
    sweep(
      [
        [0, 0.12, 0.348],
        [0.016, 0.134, 0.477],
        [0.051, 0.15, 0.602],
        [0.093, 0.186, 0.761],
      ],
      (t) => 0.094 * (1 - t ** 1.161) + 0.005,
      14,
      9,
    ),
  )
  h.put(carrot, 0xff7320, 0, 0, 0, 1, 1, 1, 0, 'glaze')
  for (let i = -3; i <= 3; i++) {
    const x = 0.059 * i
    h.put('berry', coal, x, 0.036 + 0.009 * i * i, 0.391 - 0.62 * x * x, 0.041, 0.046, 0.045, i * 0.817)
  }
  snowHat(h)
  h.bake()
  const right = twig(root, 1),
    left = twig(root, -1)
  const effects = projectile(parent)
  return {
    root,
    effects,
    pose(t, e, clock) {
      root.scale.multiplyScalar(snowScale / 1.04)
      const w = sin(t * 3.442)
      const thrower = e.pitch
      const u = thrower ? min(1, (clock - thrower.start) / 0.596) : 0
      body.node.rotation.z = 0.057 * w
      h.node.rotation.z = -0.143 * w + 0.264 * sin(u * PI)
      h.node.rotation.x = 0.066 * sin(t * 4.371) - 0.244 * sin(u * PI)
      h.node.rotation.y = 0.136 * cos(t * 2.241)
      const [angle, roll] = windmill(clock, e)
      right.rotation.set(angle, 0, roll, 'XYZ')
      left.rotation.z = 0.39 * sin(t * 4.716) - 0.264 * sin(u * PI)
      left.rotation.x = 0.391 * cos(t * 6.73) + 0.571 * sin(u * PI)
    },
  }
}
