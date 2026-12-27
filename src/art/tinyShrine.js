const { PI, sin, cos, min } = Math
const TAU = 2 * PI,
  sides = [1, -1]
const yellow = 0xf5a123,
  glow = 0xffd25c,
  ochre = 0xce7729,
  ink = 0x143650,
  teal = 0x19889c,
  black = 0x201c33,
  pearl = 0xfff3cf
const slate = 0x394358,
  gray = 0x505568,
  red = 0xda2712,
  scarlet = 0xff5d20,
  wood = 0x7a2820,
  ivy = 0x53913e
const face = [PI * 0.5, 0, 0]
function roof(m, p) {
  const { w, h, d, x, y, z, c, mark } = p
  const side = x < -4.53 ? -1 : 1,
    depth = z < -3.84 ? -1 : 1
  switch (mark) {
    case 'slate': {
      const n = Math.floor(w / 1.056),
        q = w / n
      for (let j = 0; j < n; j++) {
        const pos = -w * 0.5 + (j + 0.53) * q
        const len = min(d + 0.12, 1.08)
        const end = (d * 0.5 - len * 0.5) * depth
        // Small parallel barrel tiles on each successive course.
        m.box(slate, pos, 0.356, end, q * 0.947, 0.191, len, [0.397 * depth, 0, 0])
        m.drum(gray, pos - q * 0.455, 0.456, end, 0.196, len, 0.204, [PI * 0.5 + 0.397 * depth, 0, 0])
      }
      break
    }
    case 'roofTip': {
      m.core(0.664, 0.437, 0.676)
      m.box(slate, 0, 0.043, 0, w, h, d, [0, 0, side * 0.248])
      if (y < 8.72) {
        m.drum(ochre, 0.571 * side, 0.289, 0.612 * depth, 0.614, 0.233, 0.614, face)
        m.drum(glow, 0.571 * side, 0.289, 0.737 * depth, 0.452, 0.093, 0.452, face)
      }
      break
    }
    case 'ridge':
      m.drum(slate, 0, 0.261, 0, 0.664, w, 0.638, [0, 0, PI * 0.5])
      m.drum(yellow, side * w * 0.482, 0.363, 0, 0.463, 0.973, 0.443)
      m.ball(glow, side * w * 0.482, 0.819, 0, 0.649)
      break
    case 'treasure':
      m.core(0.436, 0.573, 0.511)
      m.drum(ochre, 0, -0.239, 0, w, 0.289, d)
      m.ball(yellow, 0, 0.191, 0, 0.788)
      m.gem(glow, 0, 0.747, 0, 0.371, 0.623, 0.36)
      break
    case 'lintel':
      m.box(scarlet, 0, -0.264, 0, 1.393, 0.236, 0.961)
      m.box(wood, 0, 0.217, 0, 1.634, 0.193, 1.204)
      m.gem(yellow, 0, -0.021, depth * 0.663, 0.397, 0.38, 0.266)
      break
    case 'chochin':
      m.core(0.547, 0.636, 0.52)
      m.ball(0xffad33, 0, 0, 0, w * 1.155, h, d * 1.163)
      for (let j = -2; j < 3; j++) {
        const a = 0.883 * Math.sqrt(1 - (j * 0.329) ** 2)
        m.drum(red, 0, 0.232 * j, 0, a, 0.063, a)
      }
      for (const s of sides) m.drum(black, 0, 0.678 * s, 0, 0.549, 0.184, 0.546)
      break
  }
}

export function tinyShrine(m, p) {
  const { w, h, d, x, y, z, c, mark } = p
  if (p.module === 'bridge') {
    const n = Math.round((x + 2.79) / 1.19)
    const a = (PI * n) / 8
    const pitch = Math.atan(((1.47 * PI) / 8 / 1.19) * cos(a))
    const dz = z > 4.27 ? 1 : -1
    if (mark === 'upright') {
      m.core(0.542, 0.86, 0.54)
      m.drum(c, 0, 0, 0, w, h, d)
      for (const s of sides) m.drum(yellow, 0, 0.363 * s, 0, 0.476, 0.089, 0.51)
    } else if (mark === 'board') {
      m.core(0.49, 0.563, 0.849)
      m.box(c, 0, 0.056, 0, 1.174 / cos(pitch), 0.437, d, [0, 0, pitch])
      for (const s of sides) {
        m.box(wood, 0, -0.147, s * 1.647, 1.205 / cos(pitch), 0.618, 0.326, [0, 0, pitch])
        m.drum(yellow, 0, -0.122, s * 1.804, 0.199, 0.097, 0.199, face)
      }
    } else {
      m.core(0.622, 0.532, 0.54)
      m.box(red, 0, 0, 0, w / cos(pitch), 0.297, d, [0, 0, pitch])
      m.box(c, 0, -0.16, dz * 0.019, w / cos(pitch), 0.125, d * 0.937, [0, 0, pitch])
      if (n % 2 === 0) {
        m.drum(wood, 0, 0.019, 0, 0.492, 0.637, 0.526)
        m.drum(ochre, 0, 0.316, 0, 0.539, 0.124, 0.546)
        m.ball(glow, 0, 0.513, 0, 0.37)
      }
    }
    return
  }
  switch (mark) {
    case 'lilypad':
      m.core(0.64, 0.574, 0.63)
      m.drum(c, 0, 0, 0, w, h, d)
      break
    case 'lotus':
      m.core(0.436, 0.522, 0.413)
      for (let j = 0; j < 6; j++) {
        const a = (j * TAU) / 6
        m.gem(c, sin(a) * 0.231, 0.012, cos(a) * 0.234, 0.324, 0.433, 0.382, [-0.541, a, 0])
      }
      m.ball(glow, 0, 0.044, 0, 0.288)
      break
    case 'bamboo':
      m.core(0.65, 0.928, 0.636)
      m.drum(c, 0, 0, 0, w, h, d)
      for (let j = -2; j <= 2; j++) {
        const y = j * h * 0.199
        m.drum(0x9cad34, 0, y, 0, w * 1.1, 0.089, d * 1.12)
        if (j > 0)
          for (let k = -1; k <= 1; k++) {
            const a = j * 2.345 + k * 1.829
            m.gem(ivy, 0.601 * sin(a), y + 0.061, 0.601 * cos(a), 0.391, 0.164, 1.343, [0.206, a, 0.148])
          }
      }
      break
    case 'crag':
      m.core(0.45, 0.663, 0.468)
      m.flakes(c, 0, -0.107, 0, w * 1.145, h * 1.141, d * 1.166)
      m.flakes(ivy, 0.176, -h * 0.309, 0.312, 0.855, 0.763, 0.653)
      break
    case 'garden': {
      for (let i = 0; i < 5; i++) {
        const r = 0.712 + i * 0.203
        m.ring(i % 2 ? 0xeed3a1 : pearl, 0, 0.122, 0, 2.77 * r, 1.987 * r, 0.754, face)
      }
      break
    }
    case 'koi':
      m.core(0.43, 0.628, 0.543)
      m.ball(c, 0, 0.021, -0.11, w, h, d * 0.844)
      m.ball(scarlet, 0.029, 0.109, -0.453, 0.447, 0.307, 0.545)
      m.ball(0xe63c15, -0.081, 0.085, 0.113, 0.468, 0.282, 0.477)
      for (const s of sides) {
        m.gem(pearl, 0.153 * s, 0.087, 0.609, 0.344, 0.202, 0.581, [0.195, s * 0.626, 0])
        m.gem(pearl, 0.297 * s, 0.04, -0.093, 0.372, 0.162, 0.491, [0, 0.72 * s, 0])
        m.ball(ink, 0.224 * s, 0.088, -0.563, 0.108)
      }
      break
    default:
      roof(m, p)
  }
}
