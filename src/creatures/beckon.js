import * as T from 'three'
import { stopAngle } from '../play/coins.js'
import { asset, Craft, TAU, turned } from '../art/craft.js'
import { patch, standard, color, sweep, table, vec, smooth, lerp } from '../art/shape.js'
import { sculpture } from '../art/sculpture.js'
import { glaze, ivory, black, ink, red, plum, gold, glint, copper, orange } from './porcelain.js'

const { PI, sin, cos, min, max, exp, abs } = Math

function stud(d, x, y, z, s, r) {
  const lathe = (rows, tint) => {
    const part = turned(rows, 18)
    part
      .rotateZ((-PI / 2) * s)
      .scale(r, r, r)
      .translate(x, y, z)
    d.coat(part, tint)
  }
  lathe(
    [
      [0, -0.637],
      [0.967, -0.634],
      [1.046, -0.541],
      [0.997, -0.183],
      [0.909, -0.014],
      [0.247, 0.024],
      [0, 0.024],
    ],
    black,
  )
  lathe(
    [
      [0, 0.0],
      [0.946, -0.133],
      [0.963, -0.051],
      [0.917, 0.013],
      [0.81, 0.062],
      [0, 0.063],
    ],
    gold,
  )
  lathe(
    [
      [0, 0.024],
      [0.71, 0.037],
      [0.701, 0.076],
      [0.634, 0.104],
      [0, 0.104],
    ],
    copper,
  )
  lathe(
    [
      [0.004, 0.088],
      [0.453, 0.09],
      [0.473, 0.169],
      [0.337, 0.307],
      [0, 0.314],
    ],
    gold,
  )
  d.coat(
    new T.BoxGeometry(r * 0.041, r * 0.423, r * 0.117).rotateX(0.536).translate(x + s * r * 0.32, y, z),
    black,
  )
}

export function earring(s) {
  return asset('lucky ear joint/' + s, () => {
    const d = sculpture()
    stud(d, 0, 0, 0, s, 0.137)
    return d.combine()
  })
}
function shoulder(s) {
  return asset('neko-shoulder/' + s, () => {
    const d = sculpture()
    d.ball([s * 0.069, -0.011, 0.036], [0.181, 0.194, 0.197], ivory, 24, 16)
    stud(d, s * 0.284, -0.014, 0.016, s, 0.137)
    const shape = patch(
      24,
      7,
      (u, v) => {
        const a = u * TAU
        const x = sin(a) * 0.481 * v
        const y = cos(a) * 0.389 * v
        const turn = (0.427 + x) * s
        const pitch = y - 0.391
        return [
          0.069 * s + 0.184 * sin(turn) * cos(pitch),
          -0.011 + 0.197 * sin(pitch),
          0.036 + 0.2 * cos(turn) * cos(pitch),
        ]
      },
      s < 0,
      true,
    )
    d.coat(shape, s > 0 ? orange : ink)
    const arm = [
      [-0.482, 0.107, 0.136, -0.005],
      [-0.432, 0.127, 0.144, 0.0],
      [-0.286, 0.129, 0.143, 0.029],
      [-0.174, 0.153, 0.12, 0.034],
      [-0.143, 0.134, 0.103, 0.031],
      [-0.082, 0.099, 0.063, 0.029],
    ]
    const forearm = patch(
      26,
      21,
      (u, v) => {
        const y = arm[0][0] + 0.4 * v
        const r = table(arm, y, 1)
        const a = u * TAU
        const x = table(arm, y, 2) * s + r * sin(a)
        const z = table(arm, y, 3) + r * cos(a)
        return [x, y, z]
      },
      false,
      true,
    )
    d.coat(forearm, ivory)
    for (const [a, y, r, h] of [
      [0.136, -0.468, 0.132, 0.047],
      [0.144, -0.424, 0.134, 0.022],
      [0.12, -0.168, 0.155, 0.026],
    ]) {
      const band = turned(
        [
          [0, -h],
          [r * 0.961, -h],
          [r, -h * 0.819],
          [r, h * 0.672],
          [r * 0.967, h],
          [0, h],
        ],
        22,
      )
      d.coat(band.translate(s * a, y, y < -0.4 ? 0 : 0.034), gold)
      d.coat(
        new T.TorusGeometry(r * 0.983, 0.004, 5, 21)
          .rotateX(PI / 2)
          .translate(s * a, y - h * 0.74, y < -0.4 ? 0 : 0.033),
        copper,
      )
    }
    for (const a of [-0.781, 0.149, 0.997]) {
      d.ball(
        [s * (0.139 + 0.129 * sin(a)), -0.299, 0.024 + 0.128 * cos(a)],
        [0.016, 0.016, 0.017],
        gold,
        9,
        6,
      )
    }
    return d.combine()
  })
}
const glove = [
  [-0.301, 0.011, 0.054, 0.012],
  [-0.287, 0.073, 0.059, 0.074],
  [-0.233, 0.149, 0.054, 0.125],
  [-0.158, 0.183, 0.041, 0.163],
  [-0.076, 0.164, 0.028, 0.138],
  [-0.016, 0.128, 0.021, 0.118],
  [0.023, 0.073, 0.014, 0.078],
  [0.031, 0.029, 0.012, 0.021],
]
function hand(s) {
  return asset('neko-mitten/' + s, () => {
    const d = sculpture()
    const c = s > 0 ? gold : ivory
    const enamel = s > 0 ? 0xb65516 : 0xc88165
    d.coat(
      patch(
        42,
        21,
        (u, v) => {
          const a = TAU * u,
            t = -0.301 + 0.331 * v
          const r = table(glove, t, 1)
          const x = sin(a) * r,
            z = table(glove, t, 2) + table(glove, t, 3) * cos(a)
          return [x, t, z, color(c).multiplyScalar(0.773 + 0.242 * sin(PI * v) ** 0.474)]
        },
        false,
        true,
      ),
    )
    // The grooves at the fingertips remain dark when the palm is lit.
    for (let i = -1; i <= 1; i++) {
      const x = 0.11 * i
      const z = 0.087
      d.ball([x, -0.229 + 0.031 * i * i, z], [0.074, 0.108, 0.103], c, 16, 10)
      d.ball([x * 0.857, -0.239 + 0.021 * i * i, -0.073 + 0.01 * i * i], [0.031, 0.042, 0.022], enamel, 12, 8)
    }
    for (const dir of [-1, 1]) {
      d.line(
        [
          [dir * 0.055, -0.316, 0.121],
          [dir * 0.057, -0.243, 0.152],
          [dir * 0.059, -0.211, 0.178],
          [dir * 0.063, -0.178, 0.195],
          [dir * 0.057, -0.144, 0.196],
        ],
        (t) => 0.002 + 0.004 * sin(t * PI),
        s > 0 ? copper : gold,
        13,
        5,
      )
    }
    d.ball([0, -0.123, -0.119], [0.089, 0.061, 0.023], enamel, 16, 8)
    d.ball([0, -0.157, -0.121], [0.059, 0.047, 0.021], enamel, 12, 8)
    return d.combine()
  })
}

export function arm(parent, s) {
  const lifted = s === 1
  const mount = new Craft(parent, s * 0.518, 0.723, 0.158)
  mount.put(shoulder(s), 0xffffff, 0, 0, 0, 1, 1, 1, 0, glaze(false, true))
  const wrist = new Craft(mount.node, s * 0.139, -0.461, 0.01)
  wrist.put(hand(s), 0xffffff, 0, 0, 0, 1, 1, 1, 0, glaze(lifted, true))
  mount.bake()
  wrist.bake()
  return (time, b) => {
    const t = b.time / b.duration
    const start = b.phase === 'ready'
    const wave = b.phase === 'volley'
    const warn = b.phase === 'warn'
    const strike = b.phase === 'charge'
    const weak = b.phase === 'dizzy' || b.phase === 'fall'
    const back = b.phase === 'recover'
    const stuck = b.jammed && (weak || back)
    const compress = weak ? exp(-b.time * 5.2) * cos(32 * b.time) : 0
    const jam = stuck ? 1 : 0
    const stuckAngle = lifted ? stopAngle + 1.514 * jam + (stuck ? 0.113 * compress : 0) : 0.732 - 0.216 * jam
    const ready = lifted ? 2.986 + 0.144 * sin(time * 4.741) : 0.769 + 0.089 * cos(time * 4.02)
    let reach = ready
    let twist = lifted ? 0.163 : 0.143
    let curl = lifted ? 0.221 + 0.154 * sin(time * 7.048) : 0.482
    if (start) {
      reach += smooth(t * 0.919) * (lifted ? 0.276 : 0.571)
      curl += sin(PI * t) * 0.209
    } else if (wave) {
      const cast = 1 - smooth(t * 0.69)
      reach += cast * (lifted ? 0.276 : 0.571) - sin(t * PI) ** 0.448 * (lifted ? 1.154 : 0.219)
      twist += sin(PI * t) * 0.296
      curl += 0.157 * sin(time * 11.388)
    } else if (warn || strike) {
      const up = 3.357 + 0.164 * sin(time * 17.331)
      const lean = lifted ? up : 1.291
      const launch = strike ? smooth((t - 0.186) / 0.814) : 0
      reach = lerp(lerp(ready, lean, warn ? smooth(t * 2.761) : 1), stuckAngle, launch)
      twist += 0.261 * sin(launch * PI)
      curl *= 1 - launch
    } else if (weak || back) {
      const mix = back ? smooth(t * 1.52) : 0
      reach = lerp(stuckAngle, ready, mix)
      curl = lerp(stuck ? 0.21 + 0.092 * compress : 0, curl, mix)
    }
    mount.node.rotation.set(-reach, s * 0.067, s * twist, 'YXZ')
    wrist.node.rotation.set(curl, -s * 0.079, s * 0.045, 'YXZ')
  }
}
