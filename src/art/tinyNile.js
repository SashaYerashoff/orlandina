const { PI, sin, cos } = Math
const TAU = 2 * PI,
  sides = [1, -1]
const yellow = 0xfbb024,
  glow = 0xffd25c,
  ochre = 0xce7729,
  ink = 0x143650,
  teal = 0x19889c,
  black = 0x201c33,
  pearl = 0xfff3cf
const face = [PI * 0.5, 0, 0]

function bastet(m, p) {
  const { mark, w, h, d, x, c } = p
  const side = x > 7.65 ? 1 : -1
  switch (mark) {
    case 'catHaunch':
      m.core(0.626, 0.63, 0.604)
      for (const s of sides) {
        m.ball(c, s * 0.819, 0.018, 0.081, 1.58, 2.657, 2.286)
        m.ball(yellow, s * 0.939, -0.931, 0.446, 1.18, 0.674, 1.545)
      }
      m.line(
        ochre,
        [
          [1.039, -0.702, -0.27],
          [1.468, -0.978, -1.078],
          [0.573, -0.988, -1.286],
          [-0.885, -0.943, -1.23],
          [-1.52, -0.939, -0.689],
          [-1.472, -0.776, 0.441],
        ],
        0.437,
        16,
        7,
      )
      break
    case 'catBody':
      m.core(0.52, 0.868, 0.526)
      m.ball(c, 0, 0.063, 0, w, h * 1.161, d)
      m.ball(glow, 0, 0.974, 0.185, w * 1.178, h * 0.56, d)
      break
    case 'catLeg':
      m.core(0.54, 0.817, 0.562)
      m.pot(c, 0, 0, 0, w, h * 1.15, d)
      m.drum(ochre, 0, -0.851, 0, 0.72, 0.112, 0.798)
      break
    case 'catFoot':
      m.core(0.539, 0.548, 0.498)
      m.ball(c, 0, 0, -0.017, w, h * 1.12, d)
      for (let j = -1; j < 2; j++) m.ball(glow, 0.293 * j, -0.047, 0.491, 0.33, 0.557, 0.801)
      break
    case 'catCollar':
      m.core(0.592, 0.881, 0.611)
      m.drum(ink, 0, 0, 0, w, h, d)
      for (const s of sides) m.drum(glow, 0, s * 0.179, 0, w * 1.017, 0.1, d * 1.04)
      m.ring(yellow, 0, -0.284, 1.172, 0.84, 0.841, 1.4)
      m.gem(0x33daca, 0, -0.299, 1.147, 0.711, 0.742, 0.464)
      break
    case 'catHead':
      m.core(0.565, 0.605, 0.593)
      m.ball(c, 0, 0.113, -0.04, w * 1.09, h * 1.074, d * 1.08)
      m.ball(yellow, 0, -0.432, 0.437, 2.725, 1.638, 1.91)
      // A tiny cobra and striped nemes.
      for (const s of sides) {
        m.line(
          ochre,
          [
            [0, 0.883, 1.078],
            [s * 0.661, 1.067, 0.65],
            [s * 1.468, 0.733, 0.394],
            [s * 1.662, 0.279, 0.306],
          ],
          0.16,
          9,
          6,
        )
        m.line(
          ink,
          [
            [0, 0.802, 1.15],
            [s * 0.756, 0.946, 0.706],
            [s * 1.518, 0.57, 0.551],
            [s * 1.726, 0.156, 0.295],
          ],
          0.087,
        )
      }
      m.gem(teal, 0, 0.99, 1.021, 0.336, 0.682, 0.382)
      m.ball(yellow, 0, 0.059, 1.233, 0.512, 1.26, 0.416)
      break
    case 'catEye': {
      m.core(0.543, 0.371, 0.4)
      const r = [-0.239, side * 0.458, side * 0.218]
      m.ball(black, -side * 0.026, 0.008, 0, 1.079, 0.637, 0.289, r)
      m.ball(0x80e8ff, 0, -0.019, 0.067, 0.875, 0.504, 0.321, r)
      m.ball(ink, 0.001, -0.017, 0.152, 0.312, 0.494, 0.21, r)
      m.ball(pearl, -0.059, 0.08, 0.251, 0.121)
      m.gem(black, side * 0.443, 0.237, -0.229, 0.733, 0.158, 0.147, [0, side * 0.459, side * 0.421])
      break
    }
    case 'catNose':
      m.core(0.586, 0.544, 0.562)
      m.ball(c, 0, -0.26, -0.049, 1.214, 0.715, 0.76)
      for (const s of sides) m.ball(glow, 0.284 * s, -0.022, 0.147, 0.891, 0.638, 0.711)
      m.gem(0xbd563d, 0, 0.163, 0.479, 0.445, 0.347, 0.267)
      m.line(
        ochre,
        [
          [-0.486, -0.143, 0.424],
          [-0.268, -0.237, 0.434],
          [0, -0.162, 0.446],
          [0.268, -0.237, 0.434],
          [0.486, -0.143, 0.424],
        ],
        0.053,
      )
      break
    case 'catEar':
      m.core(0.52, 0.617, 0.453)
      m.pot(c, 0, -0.052, 0, 1.418, 1.267, 0.947, [PI, 0, side * 0.224])
      m.pot(ochre, -0.01, -0.002, 0.224, 0.928, 1.102, 0.633, [PI, 0, side * 0.224])
      break
    case 'catTip':
      m.core(0.34, 0.453, 0.424)
      m.cone(c, 0, -0.044, 0, 1.154, 1.07, 0.824, [0, 0, -side * 0.144])
      m.cone(ochre, -side * 0.013, -0.106, 0.198, 0.703, 0.884, 0.442, [0, 0, -side * 0.144])
      break
  }
}

export function pad(m, c, d, w, h, bud = 0) {
  m.core(0.547, 0.241, 0.494)
  m.drum(c, 0, -h * 0.296, 0, w, h * 0.526, d)
  for (let i = 0; i < 6; i++) {
    const a = (TAU * i) / 6
    m.gem(
      bud % 2 ? 0xffd4ba : pearl,
      sin(a) * w * 0.193,
      h * 0.203,
      cos(a) * d * 0.174,
      w * 0.247,
      h * 0.872,
      d * 0.348,
      [-0.543, a, 0],
    )
  }
  m.ball(glow, 0, h * 0.157, 0, w * 0.282, h * 1.01, d * 0.254)
}

export function tinyNile(m, p) {
  const { mark, w, h, d, x, c, y } = p
  if (p.module === 'bastet') return bastet(m, p)
  switch (mark) {
    case 'lily':
      pad(m, 0x709c39, d, w, h)
      break
    case 'capstone':
      m.core(0.409, 0.542, 0.394)
      m.diamond(glow, 0, 0, 0, w * 1.449, h, d * 1.449)
      m.box(ochre, 0, -0.452, 0, w, 0.087, d)
      break
    case 'date':
      m.core(0.649, 0.811, 0.624)
      m.pot(0x984f2b, 0, 0, 0, w * 1.075, h * 1.092, d * 1.08)
      m.drum(0x764024, 0, 0.347, 0, w * 1.11, 0.121, d * 1.1)
      if (y > 5.4)
        for (let i = 0; i < 6; i++)
          m.ball(
            i % 2 ? ochre : 0x894026,
            0.651 * sin(i * 1.05),
            0.108,
            0.656 * cos(i * 1.05),
            0.516,
            0.817,
            0.523,
          )
      break
    case 'frond':
      m.core(0.354, 0.649, 0.783)
      m.line(
        c,
        [
          [0, -0.236, -1.367],
          [0, 0.228, -0.423],
          [0, 0.188, 0.701],
          [0, -0.227, 1.364],
        ],
        0.286,
      )
      for (let j = 0; j < 5; j++)
        for (const s of sides)
          m.gem(c, s * 0.237, 0.196 - 0.048 * (j - 2) ** 2, -0.92 + 0.492 * j, 0.537, 0.226, 1.067, [
            0.167 * (j - 2),
            s * 0.516,
            0,
          ])
      break
    case 'reed':
      m.core(0.639, 0.927, 0.629)
      m.drum(c, 0, 0, 0, w, h * 0.991, d)
      if (c === 0x1e8c99) for (const s of sides) m.drum(yellow, 0, 0.273 * s, 0, w * 1.029, 0.095, d * 1.029)
      break
    case 'pillar':
      m.core(0.612, 0.959, 0.62)
      m.drum(teal, 0, 0, 0, w * 1.308, h, d)
      for (let j = -2; j <= 2; j++) m.drum(yellow, 0, 0.818 * j, 0, w * 1.411, 0.161, d * 1.036)
      break
    case 'flute':
      m.core(0.491, 0.955, 0.49)
      m.pot(ink, 0, 0.098, 0, w, h * 1.328, d)
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6
        m.gem(i % 2 ? glow : yellow, 0.893 * sin(a), 0.073, 0.893 * cos(a), 0.551, 0.829, 0.383, [
          0.306,
          a,
          0,
        ])
      }
      m.drum(yellow, 0, -0.27, 0, 1.693, 0.133, 1.693)
      break
    case 'burner':
      m.core(0.6, 0.81, 0.56)
      m.pot(c, 0, 0, 0, w, h, d)
      m.drum(ochre, 0, 0.119, 0, w * 1.051, 0.083, d * 1.051)
      break
    case 'flame':
      m.core(0.21, 0.394, 0.221)
      m.gem(0xff8408, 0, 0, 0, w * 1.2, h * 1.228, d * 1.231, [0, 0, 0.254])
      m.gem(0xffeb73, 0.059, -0.107, 0.11, w * 0.88, h * 0.874, d * 0.943, [0, 0, -0.14])
      break
    case 'portal': {
      m.box(ochre, 0, 0, 0.133, 2.055, 3.519, 0.062)
      m.box(0x154e69, 0, 0, 0.163, 1.873, 3.364, 0.051)
      for (const s of sides)
        for (const t of sides) {
          m.gem(glow, s * 0.615, t * 1.369, 0.205, 0.384, 0.398, 0.126)
          m.box(teal, s * 0.417, t * 0.89, 0.204, 0.577, 0.179, 0.104)
        }
      m.ring(yellow, 0, 0.261, 0.189, 1.073, 0.972, 0.903)
      m.box(yellow, 0, -0.651, 0.227, 0.162, 1.021, 0.127)
      m.box(yellow, 0, -0.217, 0.228, 1.396, 0.152, 0.127)
      for (const s of sides) m.box(yellow, 0, 1.293 * s, -0.143, w, 0.089, 0.073)
      break
    }
    case 'seal':
      for (let j = 0; j < 4; j++) m.box(ink, 0, 0.786 * (j - 1.5), 0.084, 2.126, 0.733, 0.079)
      for (const s of sides) {
        m.box(yellow, s * 0.932, 0, 0.141, 0.064, 3.172, 0.076)
        m.box(yellow, 0, s * 1.555, 0.136, 1.993, 0.052, 0.061)
      }
      m.drum(yellow, 0, 0, 0.125, 1.249, 0.106, 1.249, face)
      m.gem(teal, 0, 0.01, 0.217, 0.872, 0.93, 0.16)
      break
    case 'scarab':
      m.box(ink, 0, 0.863, 0.194, 3.851, 1.281, 0.161)
      for (const s of sides)
        for (let j = 0; j < 4; j++) {
          m.gem(yellow, s * (1.053 - 0.079 * j), 1.277 - 0.219 * j, 0.312, 1.826 - 0.216 * j, 0.293, 0.276, [
            0,
            0,
            s * j * 0.106,
          ])
        }
      m.ball(yellow, 0, 0.842, 0.381, 0.762, 1.023, 0.436)
      m.ball(glow, 0, 1.598, 0.343, 0.584, 0.592, 0.374)
      break
    case 'altar':
      for (const s of sides) m.box(yellow, 0, 0.455 * s, 0, w * 1.129, 0.221, d * 1.041)
      for (let j = 0; j < 5; j++) m.box(yellow, (j - 2) * 0.314, 0, 0.357, 0.182, 0.641, 0.101)
      break
    case 'gem':
      m.core(0.31, 0.396, 0.324)
      m.gem(c, 0, 0.018, 0, w, h, d)
      m.gem(0x00aaba, 0, 0.003, 0.126, w * 0.76, h * 0.788, d * 0.984)
      m.gem(pearl, 0.153, 0.104, 0.38, 0.07, 0.309, 0.074, [0, 0, 0.413])
      break
  }
}
