import * as T from 'three'
import { asset, TAU, turned } from '../art/craft.js'
import { color, patch, sweep } from '../art/shape.js'
import { plaque } from '../art/placard.js'
import { brass, glint } from '../art/props.js'

const { cos, sin, PI } = Math
const black = 0x20323d,
  blue = 0x1767b4,
  cobalt = 0x0f467b,
  white = 0xffeed3,
  steel = 0x645559
const rubber = 0x213040,
  yellow = 0xfaaf35
const cool = [0x487590, 0x325473, 0x34516d, 0x2a4664, 0x264967]
function skin() {
  return asset('blue-car', () => {
    // Horizontal sweep with straight doors, a soft shoulder and rolled sill.
    const rings = [
      [0.001, -3.017, black],
      [0.884, -3.016, black],
      [0.925, -2.887, black],
      [0.933, -2.834, cobalt],
      [0.968, -2.782, blue],
      [0.998, -2.677, cobalt],
      [1, -2.59, blue],
      [1, -1.933, blue],
      [1.006, -1.919, cobalt],
      [1.006, -1.88, cobalt],
      [1.003, -1.865, white],
      [1.001, -1.742, white],
      [1, -1.732, 0x9caabb],
      [0.994, -1.709, white],
      [0.98, -0.451, white],
      [0.948, -0.389, white],
      [0.956, -0.388, 0x52667c],
      [1.018, -0.336, cobalt],
      [1.011, -0.245, blue],
      [0.97, -0.138, blue],
      [0.91, -0.071, 0x4389b8],
      [0.797, -0.029, 0x719cb4],
      [0.012, -0.015, 0x6799b3],
    ]
    return patch(
      128,
      rings.length - 1,
      (u, v) => {
        const a = u * TAU
        const [k, y, c] = rings[Math.round((rings.length - 1) * v)]
        const x = sin(a),
          z = cos(a)
        return [
          Math.sign(x) * Math.abs(x) ** 0.258 * k * 0.5,
          y,
          Math.sign(z) * Math.abs(z) ** 0.212 * k * 0.5,
          color(c),
        ]
      },
      false,
      true,
    )
  })
}
function pane(b, x, y, z, w, h, tint) {
  b.put('block', black, x, y, z, w, h, 0.048, 0, 'bronze')
  b.put('block', tint, x, y, z + 0.016, w - 0.099, h - 0.107, 0.053, 0, 'glaze')
  b.bar(0x779fae, x, y + h * 0.181, z + 0.045, w - 0.102, 0.035, 0.01, 0, 'glaze')
  b.bar(0xb9c9b9, x, y + h * 0.402, z + 0.05, w - 0.133, 0.049, 0.015, 0, 'foil')
}
function lamps(b, w) {
  for (const s of [-1, 1]) {
    const x = s * w * 0.293
    b.put('coin', black, x, -2.322, 0.021, 0.394, 0.156, 0.392, [PI / 2, 0, 0], 'bronze')
    b.put('coin', glint, x, -2.322, 0.111, 0.331, 0.077, 0.327, [PI / 2, 0, 0], 'foil')
    b.put('coin', 0xffe6aa, x, -2.322, 0.146, 0.271, 0.078, 0.273, [PI / 2, 0, 0], 'bulb')
    b.put('coin', 0xec6026, x, -2.038, 0.052, 0.167, 0.112, 0.166, [PI / 2, 0, 0], 'bulb')
    b.bar(black, x * 0.526, -1.376, 0.019, 0.036, 0.649, 0.037, [0, 0, -s * 0.59], 'bronze')
  }
  b.box(steel, 0, -2.783, 0, w * 0.787, 0.153, 0.379, 0, 'bronze')
  b.box(black, 0, -3.074, 0.136, 0.383, 0.18, 0.504, 0, 'bronze')
  b.box(white, 0, -2.307, 0.028, 0.596, 0.059, 0.02)
  b.put('hoop', white, 0, -2.307, 0.047, 0.299, 0.297, 0.659)
}
function bow(b, x, y, z, dir) {
  const start = [x, y, z]
  const a = [x + dir * 0.874, y + 0.927, z]
  const c = [x - dir * 0.023, y + 1.723, z]
  for (const s of [-1, 1]) {
    const dz = s * 0.157
    b.post(0xb53627, [start[0], start[1], z + dz], [a[0], a[1], z + dz], 0.066, 'bronze')
    b.post(0xb53627, [a[0], a[1], z + dz], [c[0], c[1], z + dz], 0.062, 'bronze')
    b.post(black, [start[0], start[1], z + dz], [x - dir * 0.071, y + 0.151, z + dz], 0.099, 'bronze')
  }
  b.post(steel, [a[0], a[1], z - 0.221], [a[0], a[1], z + 0.221], 0.133, 'bronze')
  b.post(rubber, [c[0], c[1], z - 0.469], [c[0], c[1], z + 0.469], 0.096, 'bronze')
  b.box(cobalt, x, 0.042, z, 0.737, 0.108, 0.83)
}
export function rigaTram(b, f) {
  const { d: w, w: d } = f
  const forward = f.index === 15
  const number = forward ? '11' : '5'
  const next = forward ? 'Vērmanes dārzs' : 'Kaķu iela'
  const material = asset(
    'trolley-paint',
    () => new T.MeshStandardMaterial({ roughness: 0.332, metalness: 0.136, vertexColors: true }),
  )
  b.put(skin(), 0xffffff, 0, 0, 0, w, 1, d, PI / 2, material)
  b.box(black, 0, -3.053, 0, d * 0.826, 0.407, w * 0.746, 0, 'bronze')
  b.box(0x538cb0, 0, -0.076, 0, d * 0.833, 0.137, w * 0.866)
  for (let i = -5; i < 6; i++)
    b.bar(0x8dbcd4, -0.314, -0.006, i * w * 0.051, d * 0.638, 0.052, 0.039, 0, 'glaze')
  const wheelY = -(f.y + 3.31) + 0.484
  for (const s of [-1, 1]) {
    const end = b.at(s * (d * 0.5 - 0.059), 0, 0, (s * PI) / 2)
    for (let i = -1; i <= 1; i++) pane(end, i * w * 0.245, -1.217, -0.047, w * 0.241, 0.878, 0x2c4864)
    plaque(end, number + '   ' + next, 0, -0.608, -0.013, w * 0.559, 0.239, 0, 'paper')
    lamps(end, w)
    const side = b.at(0, 0, s * (w * 0.5 - 0.011), s < 0 ? PI : 0)
    for (let j = -2; j <= 2; j++) {
      if (Math.abs(j) === 2) {
        const x = j * 1.153
        side.bar(cobalt, x, -1.66, 0.018, 1.088, 2.369, 0.076, 0, 'bronze')
        for (const v of [-1, 1]) {
          const a = x + v * 0.262
          side.bar(white, a, -1.636, 0.068, 0.477, 2.207, 0.065)
          pane(side, a, -1.181, 0.097, 0.412, 0.944, 0x285069)
          side.bar(yellow, a, -2.615, 0.096, 0.413, 0.073, 0.031)
          side.bar(steel, a - v * 0.131, -1.993, 0.133, 0.032, 0.362, 0.063, 0, 'bronze')
        }
      } else {
        pane(side, j * 1.124, -1.107, 0.018, 1.092, 1.149, cool[(j + f.index) % 5])
        side.bar(white, j * 1.124, -0.836, 0.068, 1.112, 0.037, 0.046, 0, 'glaze')
      }
    }
    plaque(side, next, 0, -2.286, 0.035, 1.736, 0.383, 0, 'paper')
    plaque(side, number, -1.219, -2.289, 0.039, 0.41, 0.426, 0, 'red')
    for (let k = 0; k < 4; k++)
      side.bar(cobalt, 1.291, -2.198 - k * 0.079, 0.026, 0.55, 0.031, 0.039, 0, 'bronze')
    side.bar(0xcee2d5, 0, -1.771, 0.057, d * 0.782, 0.069, 0.061, 0, 'glaze')
    side.bar(cobalt, 0, -0.102, 0.021, d * 0.769, 0.132, 0.093, 0, 'glaze')
    b.bar(white, 0, -0.034, s * w * 0.414, d * 0.816, 0.11, 0.094, 0, 'glaze')
    for (const dir of [-1, 1]) {
      const x = dir * d * 0.311
      b.put('coin', black, x, wheelY, s * 0.981, 0.824, 0.266, 0.824, [PI / 2, 0, 0], 'bronze')
      b.put('coin', steel, x, wheelY, s * 1.124, 0.683, 0.064, 0.683, [PI / 2, 0, 0], 'bronze')
      b.put('coin', 0x2c3437, x, wheelY, s * 1.158, 0.206, 0.078, 0.206, [PI / 2, 0, 0], 'bronze')
    }
    for (let j = 0; j < 7; j++) {
      b.bar(0x314d61, s * d * 0.28, -0.022, (j - 3) * 0.153, 0.687, 0.124, 0.076, 0, 'bronze')
    }
    b.bar(0x8db8ce, s * d * 0.28, 0.016, 0, 0.867, 0.052, 1.276, 0, 'glaze')
  }
  const dir = forward ? 1 : -1
  bow(b, -dir * d * 0.403, 0.067, -0.942, dir)
}
export function crossTrack(b, f) {
  const y = f.y + 3.31
  for (const s of [-1, 1]) {
    b.bar(black, 0, 0.025, s * 0.998, 20, 0.059, 0.188, 0, 'bronze')
    b.bar(0xc3b5a2, 0, 0.056, s * 0.979, 20, 0.048, 0.078, 0, 'bronze')
    b.post(black, [s * 8.112, 0, -0.942], [s * 8.112, y + 2.331, -0.942], 0.158, 'bronze')
    b.post(steel, [s * 8.112, y + 2.156, -0.942], [s * 6.811, y + 1.837, -0.942], 0.057, 'bronze')
    for (let j = 0; j < 2; j++)
      b.put('pot', 0x33746b, s * 8.112, 0.244 + j * 0.264, -0.942, 0.238, 0.436, 0.229, 0, 'bronze')
  }
  b.post(black, [-8.23, y + 1.839, -0.942], [8.231, y + 1.839, -0.942], 0.023, 'bronze')
}
