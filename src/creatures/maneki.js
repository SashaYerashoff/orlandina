import * as T from 'three'
import { asset, Craft, TAU } from '../art/craft.js'
import { sculpture } from '../art/sculpture.js'
import { color, group, patch, table, smooth, lerp } from '../art/shape.js'
import { goldRain, minted } from './koban.js'
import { arm, earring } from './beckon.js'
import { works, glaze, seated, collar, ivory, red, ink, black, gold, orange, vermilion } from './porcelain.js'
import { form, line } from './common.js'

const { sin, cos, PI, exp, sqrt, max, min, abs } = Math
const face = [
  [-0.072, 0.061, 0.142],
  [0.003, 0.466, 0.364],
  [0.126, 0.598, 0.438],
  [0.319, 0.601, 0.475],
  [0.491, 0.513, 0.38],
  [0.657, 0.275, 0.246],
  [0.694, 0.013, 0.012],
]
function zAt(x, y) {
  return sqrt(max(0, 1 - (x / table(face, y, 1)) ** 2)) * table(face, y, 2)
}
function china() {
  return asset('neko face and paint', () => {
    const d = sculpture()
    d.coat(
      patch(
        48,
        36,
        (u, v) => {
          const y = -0.072 + 0.766 * v
          const x = table(face, y, 1) * sin(u * TAU),
            z = table(face, y, 2) * cos(u * TAU)
          const tone = color(ivory).multiplyScalar(0.756 + 0.244 * min(1, v * 3.48))
          return [x, y, z, tone]
        },
        false,
        true,
      ),
    )
    // Loose copper and black brush marks on the crown.
    for (const s of [-1, 1]) {
      d.coat(
        patch(
          31,
          13,
          (u, v) => {
            const a = u * TAU
            const t = v * (1 + 0.087 * cos(3 * a + 0.173) + 0.113 * sin(a * 5.24))
            const x = (s < 0 ? 0.177 : 0.119) * t * sin(a) + (s < 0 ? -0.183 : 0.146)
            const z = (s < 0 ? 0.134 : 0.117) * t * cos(a) + (s < 0 ? 0.168 : 0.119)
            let low = 0.374,
              high = 0.694
            for (let i = 0; i < 16; i++) {
              const y = (low + high) * 0.5
              if ((x / table(face, y, 1)) ** 2 + (z / table(face, y, 2)) ** 2 > 1) high = y
              else low = y
            }
            return [x, 0.005 + low, z]
          },
          true,
          true,
        ),
        s < 0 ? orange : ink,
      )
      for (let j = 0; j < 3; j++) {
        const path = Array.from({ length: 14 }, (_, i) => {
          const t = i / 13
          const y = 0.326 - j * 0.06 + (1 - j) * t * t * 0.056
          const x = s * (0.267 + 0.195 * t)
          return [x, y, zAt(x, y) + 0.003]
        })
        d.line(path, (t) => 0.014 * sin(PI * t) ** 0.44 + 0.001, vermilion, 16, 6)
      }
    }
    return d.combine()
  })
}
function eye(s) {
  return asset('neko/laughing eye ' + s, () => {
    const d = sculpture()
    const line = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12
      const x = s * (0.097 + 0.241 * t)
      const y = 0.391 + 0.024 * t + 0.062 * (1 - (2 * t - 1) ** 2)
      return [x, y, zAt(x, y) + 0.0065]
    })
    d.line(line, (t) => 0.022 * sin(PI * t) ** 0.516 + 0.001, ink, 22, 8)
    return d.combine()
  })
}

const spiral = () =>
  asset('coin-spiral', () => {
    const d = sculpture()
    const steps = Array.from({ length: 38 }, (_, i) => {
      const u = i / 37
      return [sin(TAU * u * 1.969) * 0.098 * u, cos(TAU * u * 1.969) * 0.091 * u, 0.01 * cos(u * 3.9)]
    })
    d.line(steps, 0.012, black, 33, 6)
    d.ball([0, 0, 0.009], [0.017, 0.017, 0.011], black, 7, 5)
    return d.combine()
  })
function portrait(head) {
  const enamel = glaze(false, true)
  head.put(china(), 0xffffff, 0, 0, 0, 1, 1, 1, 0, enamel)
  const ears = form(
    'neko tall ear',
    [
      [0, 0.151, 0.113],
      [0.051, 0.182, 0.147],
      [0.226, 0.141, 0.09],
      [0.397, 0.062, 0.047],
      [0.441, 0.012, 0.009],
    ],
    false,
    32,
    28,
  )
  const eyes = []
  const happy = new Craft(head.node)
  for (const s of [-1, 1]) {
    head.put(ears, s > 0 ? ink : ivory, s * 0.373, 0.353, 0.011, 1, 1, 1, [-0.139, 0, -s * 0.286], glaze())
    head.put(ears, red, s * 0.369, 0.388, 0.072, 0.77, 0.801, 0.931, [0.084, 0, -s * 0.286], 'velvet')
    head.put(earring(s), 0xffffff, s * 0.639, 0.211, 0.051, 1, 1, 1, 0, glaze(true, true))
    happy.put(eye(s), 0xffffff, 0, 0, 0, 1, 1, 1, 0, enamel)
    const b = new Craft(head.node, s * 0.212, 0.41, zAt(0.212, 0.41) + 0.018)
    b.node.rotation.set(-0.368, 0.334 * s, 0, 'YXZ')
    b.put(spiral(), 0xffffff, 0, 0, 0, 1, 1, 1, 0, enamel)
    eyes.push(b.bake())
  }
  happy.bake()
  const grin = new Craft(head.node, 0, 0.317, 0.464)
  const smile = asset('laughing mouth', () => {
    const d = sculpture()
    d.coat(
      patch(
        41,
        9,
        (u, v) => {
          const a = TAU * u,
            t = v
          const x = sin(a) * 0.164 * t
          const y = cos(a) * 0.129 * t - 0.071 + 0.78 * x * x
          const z = zAt(x, y + 0.317) - 0.446 + 0.016 * (1 - t * t)
          return [x, y, z, color(0x501420).lerp(color(0x8a2735), 0.58 * (1 - cos(a)))]
        },
        false,
        true,
      ),
    )
    d.ball([0, -0.139, 0.035], [0.099, 0.056, 0.021], 0xf46465, 18, 11)
    d.line(
      [
        [0, -0.101, 0.051],
        [0.001, -0.125, 0.057],
        [0, -0.151, 0.053],
      ],
      (t) => 0.003 * sin(PI * t),
      0xe55050,
      8,
      6,
    )
    return d.combine()
  })
  grin.put(smile, 0xffffff, 0, 0, 0, 1, 1, 1, 0, glaze(false, true))
  grin.bake()
  for (const s of [-1, 1])
    head.ball(ivory, s * 0.078, 0.333, 0.474, 0.177, 0.118, 0.089, [0, 0.15 * s, 0.114 * s], glaze())
  const nose = form(
    'maneki nose',
    [
      [0, 0.003, 0.014],
      [0.017, 0.025, 0.02],
      [0.052, 0.059, 0.041],
      [0.078, 0.042, 0.026],
      [0.086, 0.011, 0.002],
    ],
    false,
    20,
    11,
  )
  head.put(nose, red, 0, 0.331, 0.503, 1, 1, 1, 0, glaze())
  head.bake()
  return (time, state) => {
    const weak = state.weak
    const warn = state.phase === 'warn',
      charge = state.phase === 'charge'
    const t = min(1, state.time / state.duration)
    const attack = charge
      ? smooth((t - 0.532) * 2.12)
      : weak
        ? 1
        : state.phase === 'recover'
          ? 1 - smooth(t * 3)
          : 0
    const pulse = weak ? exp(-state.time * 3.4) * sin(state.time * 27.33) : 0
    const back = state.phase === 'recover' ? 1 - smooth(t * 3.24) : 0
    const stun = weak ? 1 : back
    const cheerful = state.phase === 'wait' || state.phase === 'ready'
    head.node.rotation.z = 0.049 * sin(time * 4.77) + (state.jammed ? -0.205 : 0.171) * stun + 0.223 * pulse
    head.node.rotation.y = (0.116 * sin(time * 2.7) + 0.031 * sin(time * 5.23)) * (1 - attack)
    head.node.rotation.x =
      (cheerful ? -0.046 * sin(time * 2.721) : 0) -
      0.122 * (warn ? smooth(t * 3) : charge ? 1 - attack : 0) +
      attack * 0.124 -
      0.221 * pulse
    happy.node.visible = stun < 0.523
    const dazed = state.jammed && weak
    for (const [j, g] of eyes.entries()) {
      g.visible = !happy.node.visible
      if (g.visible) {
        g.rotation.z = time * (j === 0 ? 6.735 : -6.104)
        g.scale.setScalar(stun * (dazed ? 1.154 : 0.963))
      }
    }
    const f = cheerful ? 0.967 + 0.06 * cos(time * 6.92) : 1
    grin.node.scale.set(lerp(f, state.jammed ? 0.453 : 0.73, stun), f + 0.121 * pulse, 1)
  }
}

function brokenClock(parent) {
  const b = new Craft(parent)
  b.put(minted(), 0xffffff, 0, 0, 0, 0.513, 0.513, 0.513, 0, glaze(true, true))
  b.bake()
  return (time, state) => {
    const back = state.phase === 'recover'
    b.node.visible = state.jammed && (state.weak || (back && state.time < 0.514))
    if (!b.node.visible) return
    const stutter = exp(-state.time * 4.67)
    const off = back ? state.time / 0.514 : 0
    b.node.position.set(0.037 + off * 0.241, 0.243 - 0.124 * off + 0.38 * sin(off * PI), 0.557 + 0.31 * off)
    b.node.rotation.set(0.632 + 3.46 * off, 0.259 + off * 12, 0.3 + 0.177 * stutter * sin(time * 62.76))
    b.node.scale.setScalar(1 - off * off)
  }
}

export function maneki(parent) {
  const root = group(parent),
    body = new Craft(root)
  const gears = works(body, root)
  seated(body)
  const chime = collar(body, root)
  body.bake()
  const face = portrait(new Craft(root, 0, 0.864, 0))
  const stuck = brokenClock(root)
  const arms = [arm(root, -1), arm(root, 1)]
  const effects = goldRain(parent)
  return {
    root,
    effects,
    pose(t, state) {
      gears(t, state)
      chime(t, state)
      face(t, state)
      stuck(t, state)
      for (const animate of arms) animate(t, state)
    },
  }
}
