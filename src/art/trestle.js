import { gauge, railTop } from '../play/rail.js'
import { gold, log, oak, snow, needle } from './north.js'
import { powder } from './frost.js'

const sleeper = 10.14 / 13
const dark = 0x34263a
export const channel = -6.581

function tie(b, z, i) {
  const y = railTop - 0.347
  b.bar(i % 3 ? oak : log, 0, y, z, 5.151, 0.214, 0.434)
  for (const s of [-1, 1]) {
    b.bar(dark, s * gauge, y + 0.126, z, 0.493, 0.061, 0.312, 0, 'bronze')
    b.put('pole', 0x907079, s * (gauge + 0.182), y + 0.188, z, 0.098, 0.119, 0.097, 0, 'bronze')
    if ((i + s) % 3 !== 0) b.bar(snow, s * 2.293, y + 0.143, z, 0.562, 0.132, 0.426, 0, powder())
  }
}
function bridgeLight(b, s, z) {
  const x = s * 2.461,
    y = railTop + 0.021
  b.post(dark, [x, y - 0.619, z], [x, y + 0.088, z], 0.174)
  b.put('pole', gold, x, y, z, 0.271, 0.106, 0.27, 0, 'bronze')
  b.put('pot', 0xffd77d, x, y + 0.226, z, 0.226, 0.389, 0.226, 0, 'text', false)
  b.put('sprig', needle, x, y + 0.481, z, 0.414, 0.178, 0.41)
  b.put('sprig', snow, x, y + 0.537, z, 0.381, 0.201, 0.38, 0, 'snow')
}
// Paired bays are 10.14 units long and meet at the centre of a crossbeam.
export function track(b) {
  for (let j = 0; j < 13; j++) tie(b, (j - 6) * sleeper, j)
  const y = railTop,
    rim = 0x9991a1
  for (const s of [-1, 1]) {
    const x = s * gauge
    b.bar(0x483f51, x, y - 0.204, 0, 0.263, 0.083, 10.14, 0, 'bronze')
    b.bar(0x5b4c66, x, y - 0.119, 0, 0.105, 0.161, 10.14, 0, 'bronze')
    b.bar(rim, x, y - 0.038, 0, 0.212, 0.076, 10.14, 0, 'foil')
    b.bar(0x482c3b, s * 1.791, y - 0.679, 0, 0.623, 0.493, 10.14)
    b.bar(dark, s * 2.115, y - 0.714, 0, 0.094, 0.556, 10.14, 0, 'bronze')
    b.bar(gold, s * 2.166, y - 0.547, 0, 0.079, 0.049, 10.14, 0, 'foil')
    for (let i = 0; i < 2; i++) {
      const z = -5.07 + i * 5.07
      const c = s * 1.976
      b.post(log, [c, y - 0.939, z], [c + s * 0.482, channel - 0.713, z], 0.369, 'oak', true)
      b.post(0x723931, [c, y - 0.916, z], [c + s * 0.337, channel + 0.284, z + 4.876], 0.218, 'oak', true)
      b.post(
        0x683341,
        [c, y - 0.916, z + 5.07],
        [c + s * 0.339, channel + 0.284, z + 0.218],
        0.218,
        'oak',
        true,
      )
      b.post(log, [s * 2.381, channel + 0.284, z], [-c, y - 1.024, z], 0.218, 'oak', true)
      b.bar(dark, c, y - 0.891, z, 0.441, 0.437, 0.561, 0, 'bronze')
      if (s > 0) b.bar(dark, 0, y - 0.986, z, 4.969, 0.281, 0.476)
      b.put('berry', gold, s * 2.502, y - 0.987, z, 0.078, 0.147, 0.152, 0, 'foil')
      for (let j = 0; j < 3; j++) {
        const u = z + 1.69 * j
        b.bar(0x657283, s * 2.181, y - 0.711, u, 0.035, 0.426, 0.114, 0, 'bronze')
        b.put('berry', rim, s * 2.223, y - 0.717, u, 0.081, 0.087, 0.089, 0, 'foil')
      }
      if (s < 0 || i === 0) bridgeLight(b, s, z + 0.346)
    }
  }
}
