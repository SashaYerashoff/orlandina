import * as T from 'three'
import { randomSeed } from '../core/catalog.js'
import { lerp, smooth } from '../art/shape.js'

const { PI, sin, cos, floor, max, min, exp } = Math
const TAU = 2 * PI
const size = 512
let map
// Bind-space masks. The red channel is the ear membrane. Green and blue
// cover a much smaller patch at the end of the snout. Stored as coverage
// rather than geometry so even a sleeping close-up sees no floating dots.
export function skinMarks() {
  if (map) return map
  const bytes = new Uint8Array(size * size * 4)
  const rand = randomSeed(147536)
  function dab(c, u, v, sx, sy, ink) {
    const x = u * size,
      y = v * size,
      r = max(0.61, sx * size),
      h = max(0.61, sy * size)
    const left = max(0, floor(x - 2 * r)),
      right = min(size, x + 2 * r)
    const top = max(0, floor(y - 2 * h)),
      bottom = min(size, y + 2 * h)
    for (let j = top; j < bottom; j++) {
      for (let i = left; i < right; i++) {
        const a = (i + 0.5 - x) / r,
          b = (j + 0.5 - y) / h
        const k = (j * size + i) * 4 + c
        bytes[k] = max(bytes[k], 255 * ink * exp(-a * a - b * b))
      }
    }
  }
  // Faint vessels fan out from the concha. Local curvature and a taper
  // leave a band of clear skin along the rolled outer rim.
  function vessel(width, alpha, ...points) {
    const curve = new T.CatmullRomCurve3(
      points.map(([x, y]) => new T.Vector3((x - 0.14) / 0.7, (y + 0.045) / 0.846, 0)),
    )
    const steps = Math.ceil(size * curve.getLength() * 1.34)
    const wave = rand() * TAU
    for (let i = 0; i < steps; i++) {
      const t = i / steps,
        p = curve.getPoint(t)
      const r = width * (1 - 0.683 * t)
      const v = alpha * (1 - smooth((t - 0.623) / 0.38)) * smooth(t / 0.063)
      p.x += 0.0012 * sin(t * 24 + wave)
      p.y += 0.0016 * cos(t * 37 + wave)
      dab(0, p.x, p.y, r, r * 0.848, v)
      dab(0, p.x, p.y, r * 2.35, r * 2, v * 0.323)
    }
  }
  vessel(
    0.0055,
    0.912,
    [0.441, 0.211],
    [0.482, 0.293],
    [0.505, 0.37],
    [0.577, 0.431],
    [0.604, 0.533],
    [0.658, 0.612],
    [0.669, 0.652],
  )
  vessel(0.0042, 0.762, [0.492, 0.339], [0.499, 0.417], [0.532, 0.471], [0.55, 0.516], [0.612, 0.581])
  vessel(0.0025, 0.569, [0.505, 0.428], [0.466, 0.45], [0.429, 0.46])
  vessel(0.0031, 0.491, [0.55, 0.512], [0.523, 0.534], [0.516, 0.574])
  vessel(0.0028, 0.616, [0.584, 0.441], [0.635, 0.479], [0.679, 0.491], [0.731, 0.544])
  vessel(0.0034, 0.623, [0.632, 0.571], [0.621, 0.611], [0.637, 0.659], [0.659, 0.684])
  vessel(
    0.0046,
    0.763,
    [0.461, 0.188],
    [0.553, 0.227],
    [0.61, 0.268],
    [0.621, 0.354],
    [0.649, 0.419],
    [0.64, 0.484],
  )
  vessel(0.0037, 0.592, [0.621, 0.285], [0.668, 0.341], [0.703, 0.352], [0.741, 0.397])
  vessel(0.0026, 0.625, [0.621, 0.33], [0.613, 0.363], [0.584, 0.392], [0.58, 0.432])
  vessel(0.0024, 0.518, [0.612, 0.389], [0.63, 0.399], [0.65, 0.438], [0.68, 0.457])
  vessel(0.0026, 0.476, [0.585, 0.452], [0.572, 0.486], [0.531, 0.498], [0.517, 0.514])
  vessel(0.0024, 0.562, [0.59, 0.523], [0.624, 0.507], [0.701, 0.567], [0.707, 0.613])
  vessel(0.0029, 0.592, [0.617, 0.57], [0.578, 0.543], [0.551, 0.59], [0.55, 0.637])
  vessel(0.0023, 0.641, [0.653, 0.611], [0.704, 0.621], [0.729, 0.654], [0.733, 0.706])
  vessel(0.0029, 0.472, [0.549, 0.226], [0.578, 0.204], [0.607, 0.198], [0.623, 0.168])
  vessel(0.0025, 0.382, [0.599, 0.261], [0.645, 0.249], [0.686, 0.257], [0.703, 0.274])
  // Follicles in offset, slightly raked rows. A bright lower bank
  // surrounds the tiny indent, lit independently from the warm freckles.
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 5 - j; i++) {
      const x = 0.061 + 0.0225 * i + 0.006 * j + 0.004 * rand()
      const y = -0.188 - 0.019 * j + 0.006 * rand() + 0.17 * (x - 0.083)
      const r = (0.0028 + 0.0018 * rand()) * (1 - 0.071 * i - 0.035 * j)
      const k = 0.761 + 0.219 * rand()
      const u = x / 0.234,
        v = (y + 0.32) / 0.353
      dab(1, u, v, r / 0.234, (r * 0.786) / 0.353, k)
      dab(1, u, v, (1.77 * r) / 0.234, (r * 1.409) / 0.353, k * 0.419)
      dab(2, u, v - 0.0039 / 0.353, (r * 1.22) / 0.234, (r * 0.899) / 0.353, k)
    }
  }
  for (let i = 0; i < 72; i++) {
    const x = 0.094 + (rand() + rand() - 1) * 0.109
    if (x < 0.043) continue
    const y = -0.195 + (rand() + rand() - 1) * 0.081 + 0.143 * (x - 0.081)
    const r = 0.00089 + rand() * 0.00189
    dab(1, x / 0.234, (y + 0.32) / 0.353, r / 0.234, r / 0.353, 0.151 + 0.338 * rand())
  }
  // Tiny strokes on the velour that covers the bridge of the nose.
  for (let i = 0; i < 2580; i++) {
    const x = 0.099 * rand(),
      y = lerp(-0.182, 0.032, rand())
    const strength = 0.391 + rand() * 0.607
    const len = 0.0019 + rand() * 0.0051
    const tilt = rand() * 0.42 + x * 2.85
    for (let j = 0; j < 4; j++) {
      const t = j / 3
      dab(
        3,
        (x + tilt * len * t) / 0.234,
        (y + 0.32 + len * t) / 0.353,
        0.00241,
        0.00221,
        strength * (1 - 0.59 * t),
      )
    }
  }
  map = new T.DataTexture(bytes, size, size)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.userData.shared = true
  map.needsUpdate = true
  return map
}
