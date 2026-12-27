const { PI, sin, cos, min } = Math
const TAU = 2 * PI,
  sides = [1, -1]
const yellow = 0xfcaf19,
  glow = 0xffd25c,
  ochre = 0xc47020,
  ink = 0x143650,
  teal = 0x19889c,
  black = 0x251b25,
  pearl = 0xfff3cf
const snow = 0xfff8ef,
  ice = 0xc9f1fb,
  cranberry = 0xd9161a,
  berry = 0xff4222,
  cream = 0xffedbd,
  oak = 0xba5e24,
  wood = 0x54211b
const face = [PI * 0.5, 0, 0]
function reindeer(m, p) {
  const { mark, w, h, d, x, c } = p
  const side = x > 7.5 ? 1 : -1
  switch (mark) {
    case 'hoof':
      m.core(0.532, 0.877, 0.513)
      m.pot(oak, 0, 0.073, 0, 0.673, 1.56, 0.694)
      m.drum(wood, 0, -0.583, 0, 0.617, 0.426, 0.701)
      m.drum(glow, 0, -0.417, 0, 0.64, 0.087, 0.711)
      break
    case 'flank':
      m.core(0.604, 0.535, 0.642)
      m.ball(oak, 0, 0, 0, w, h * 1.231, d * 1.113)
      m.ball(ochre, 0, -0.123, 0.932, w * 0.84, h * 1.146, d * 0.573)
      m.ball(cream, 0, 0.571, -1.746, 0.731, 0.719, 1.036, [0.718, 0, 0])
      m.ball(oak, 0, 0.349, 1.072, w * 0.73, h * 1.458, 1.674, [0.282, 0, 0])
      for (const s of sides)
        for (const dz of [0.89, -1.081]) m.ball(oak, s * 0.667, -0.501, dz, 0.844, 1.162, 1.257)
      m.line(
        wood,
        [
          [-0.979, -0.221, -0.29],
          [-1.001, 0.605, -0.352],
          [-0.587, 0.911, -0.331],
          [0, 1.013, -0.356],
          [0.765, 0.807, -0.282],
          [1.038, 0.311, -0.29],
          [1.014, -0.329, -0.211],
        ],
        0.168,
        13,
      )
      break
    case 'scarf':
      m.core(0.619, 0.811, 0.642)
      m.pot(berry, 0, -0.028, 0.051, 1.8, 0.963, 1.803, [PI, 0, 0])
      m.drum(cranberry, 0, 0.024, 0.021, 1.952, 0.493, 1.977)
      m.gem(yellow, 0, -0.197, 1.039, 0.594, 0.726, 0.479)
      m.line(
        berry,
        [
          [-0.521, 0.072, 0.881],
          [-0.983, -0.321, 0.674],
          [-1.138, -0.917, 0.703],
        ],
        0.326,
      )
      break
    case 'doe':
      m.core(0.576, 0.539, 0.648)
      m.ball(oak, 0, 0.064, 0, w * 1.111, h * 1.153, d * 1.094)
      m.ball(ochre, 0, 0.301, 0.22, 1.832, 1.623, 1.761)
      m.gem(cream, 0, 0.396, 0.988, 0.248, 0.917, 0.312)
      for (const s of sides) {
        m.ball(oak, 1.193 * s, 0.551, -0.066, 1.27, 0.684, 0.538, [0, s * 0.138, s * 0.476])
        m.ball(cream, 1.233 * s, 0.588, 0.059, 0.841, 0.491, 0.401, [0, s * 0.138, s * 0.476])
      }
      break
    case 'muzzle':
      m.core(0.441, 0.557, 0.618)
      m.ball(c, 0, 0, 0, w * 1.164, h * 1.113, d * 1.339)
      m.line(
        wood,
        [
          [-0.281, -0.149, 0.561],
          [-0.102, -0.207, 0.582],
          [0.09, -0.193, 0.578],
          [0.246, -0.127, 0.562],
        ],
        0.059,
      )
      break
    case 'rouge':
      m.core(0.589, 0.47, 0.379)
      m.ball(cranberry, 0, 0.056, 0.031, w, h, d * 1.155)
      m.ball(0xffbf94, 0.152, 0.173, 0.257, 0.131)
      break
    case 'pupil':
      m.core(0.445, 0.521, 0.466)
      m.ball(cream, 0, 0.023, -0.032, w * 1.241, h * 1.281, d)
      m.ball(black, 0.026 * side, 0.019, 0.081, w, h, d * 0.889)
      m.ball(snow, -0.051, 0.15, 0.19, 0.132)
      break
    case 'stem':
      m.core(0.281, 0.686, 0.382)
      m.line(
        pearl,
        [
          [-side * 0.047, -0.856, 0],
          [side * 0.129, -0.257, 0.021],
          [side * 0.083, 0.307, 0],
          [-side * 0.074, 0.803, 0.023],
        ],
        0.361,
        10,
        7,
      )
      m.line(
        pearl,
        [
          [side * 0.037, 0.047, 0],
          [-side * 0.307, 0.223, 0.171],
          [-side * 0.453, 0.451, 0.14],
        ],
        0.271,
      )
      m.ball(pearl, -side * 0.074, 0.803, 0.023, 0.361)
      m.ball(pearl, -side * 0.453, 0.451, 0.14, 0.279)
      break
    case 'rack':
      m.core(0.604, 0.623, 0.493)
      m.line(
        pearl,
        [
          [-side * 0.507, -0.138, 0.074],
          [0, -0.043, 0.061],
          [side * 0.361, 0.09, 0.047],
          [side * 0.604, 0.242, 0],
        ],
        0.354,
        9,
        7,
      )
      m.line(
        pearl,
        [
          [0, -0.01, 0],
          [side * 0.155, 0.384, 0.134],
          [side * 0.119, 0.611, 0.156],
        ],
        0.264,
      )
      m.ball(pearl, side * 0.119, 0.611, 0.156, 0.269)
      break
    case 'tine':
      m.core(0.391, 0.635, 0.471)
      m.line(
        pearl,
        [
          [0, -0.432, 0],
          [side * 0.106, -0.027, 0],
          [side * 0.018, 0.348, -0.082],
        ],
        0.316,
      )
      m.ball(pearl, side * 0.018, 0.348, -0.082, 0.316)
      break
  }
}

export function tinyGifts(m, p, seed) {
  const { mark, w, h, d, x, y, c } = p
  if (p.module === 'deer') {
    reindeer(m, p)
    return true
  }
  const side = x < -2.09 ? -1 : 1
  switch (mark) {
    case 'evergreen':
    case 'snow': {
      m.core(0.483, 0.762, 0.485)
      const white = mark === 'snow'
      const color = white ? snow : 0x176047
      const angle = x + y
      m.pot(color, 0, 0.036, 0, w * 1.046, h * 1.105, d * 1.046, [PI, 0, 0])
      const count = min(9, Math.ceil(w * 1.928) + 2)
      for (let j = 0; j < count; j++) {
        const a = (j * TAU) / count + angle
        if (white)
          m.flakes(
            snow,
            0.403 * w * sin(a),
            -0.146 * h,
            d * 0.405 * cos(a),
            w * 0.312,
            h * 1.382,
            w * 0.361,
            [0.621, a, 0],
          )
        else
          m.gem(
            j % 2 ? 0x167444 : 0x2a8851,
            w * 0.357 * sin(a),
            -0.011,
            d * 0.357 * cos(a),
            w * 0.414,
            h * 0.912,
            w * 0.511,
            [0.66, a, 0.117],
          )
      }
      if (white && w / h < 2.291) m.cone(snow, 0, 0.686 * h, 0, 1.01 * w, h * 1.857, 1.01 * w)
      break
    }
    case 'icicle':
      m.box(snow, 0, 0.122, 0.153, 1.093, 0.611, 0.677, [0, 0, -side * 0.281])
      m.cone(ice, 0, -0.554, 0.027, 0.378, 0.963 + seed * 0.478, 0.365, [PI, 0, 0])
      if (seed > 0.391) m.cone(snow, 0.337, -0.304, 0.083, 0.271, 0.746, 0.31, [PI, 0, 0])
      break
    case 'eaves':
      m.box(0x9c2024, 0, -0.219, 0.092, w, 0.155, 0.137)
      m.box(0xfe6453, 0, 0.226, 0.103, w, 0.116, 0.064)
      break
    case 'arch':
      for (let j = 0; j < 7; j++) m.box(0xa32a1d, (j - 3) * 0.361, 0.01, 0.208, 0.352, 4.146, 0.116)
      for (const s of sides) {
        m.box(wood, s * 1.309, 0, 0.186, 0.17, 4.377, 0.271)
        m.box(yellow, 0, 0.176 + 1.013 * s, 0.279, 2.501, 0.106, 0.157)
      }
      m.line(
        snow,
        [
          [-1.66, 1.776, 0.216],
          [-1.179, 2.062, 0.219],
          [0, 2.262, 0.217],
          [1.179, 2.059, 0.213],
          [1.66, 1.787, 0.222],
        ],
        0.363,
        13,
        6,
      )
      break
    case 'hatch':
      m.box(0xffbf41, 0, 0, 0.162, 1.577, 1.541, 0.123)
      for (const s of sides) {
        m.box(wood, 0, 0.802 * s, 0.206, 1.827, 0.137, 0.141)
        m.box(wood, s * 0.828, 0, 0.22, 0.141, 1.686, 0.122)
        m.box(wood, 0, 0, 0.214, 0.091, 2.031, 0.126, [0, 0, s * 0.794])
      }
      break
    case 'wreath':
      m.core(0.566, 0.492, 0.637)
      m.flakes(c, 0, 0, 0, 1.31, 1.102, 0.767)
      for (let j = 0; j < 5; j++) {
        const a = (j * TAU) / 5 + seed
        m.gem(j % 2 ? 0x307635 : 0x127243, 0.344 * sin(a), 0.326 * cos(a), 0.147, 0.42, 0.71, 0.475, [
          0,
          0.111,
          -a,
        ])
      }
      m.ball(seed > 0.518 ? berry : yellow, 0.023, 0.041, 0.333, 0.337)
      break
    case 'bow':
      m.core(0.39, 0.601, 0.56)
      for (const s of sides) {
        m.flakes(berry, s * 0.484, 0, 0.109, 0.958, 0.747, 0.549)
        m.box(cranberry, s * 0.346, -0.426, 0.009, 0.334, 1.142, 0.243, [0, 0, s * 0.411])
      }
      m.ball(yellow, 0, 0, 0.204, 0.593)
      break
    case 'rim':
      m.box(black, 0, 0.172, 0, w * 0.691, 0.072, d * 0.653)
      m.flakes(snow, 0.674, 0.094, 0.407, 0.896, 0.496, 0.953)
      break
    case 'present': {
      const paper = c === 0x298157 ? cranberry : 0x249053
      m.box(c, 0, h * 0.311, 0, w * 1.079, h * 0.262, d * 1.079)
      for (const a of [0, PI * 0.5]) m.box(yellow, 0, 0, 0, w * 0.197, h * 1.067, d * 1.117, a)
      for (const s of sides)
        m.ball(paper, s * 0.174 * w, 0.566 * h, 0.017, 0.441 * w, 0.21 * h, 0.241 * d, [0, 0, s * 0.296])
      break
    }
    default:
      return false
  }
  return true
}
