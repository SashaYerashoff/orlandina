import * as T from 'three'
import { asset, Craft, TAU } from '../art/craft.js'
import { color, group, lerp, mesh, patch, sat, smooth, standard, sweep, table, vec } from '../art/shape.js'
import { sculpture } from '../art/sculpture.js'
import { winged } from '../art/winged.js'

const { sin, cos, PI, abs, pow } = Math
const gold = 0xffbb33,
  rim = 0xffd06a,
  lapis = 0x20358b,
  ink = 0x171b46,
  glass = 0x14b8bd,
  ruby = 0xb72d20
const polish = () =>
  asset('Gold champleve', () =>
    standard(0xffffff, { vertexColors: true, side: T.DoubleSide, metalness: 0.292, roughness: 0.323 }),
  )

// Sweep the striped nemes from a soft brow into the two broad, pointed
// lappets. Each strip has a curled brass hem and tapers behind the neck.
function headdress() {
  const { coat, ball, line, combine } = sculpture()
  const profile = [
    [0, 0, 0.191, 0.379, 0.0, 0.319, -0.398],
    [0.191, 0.215, 0.173, 0.347, 0.101, 0.303, -0.399],
    [0.318, 0.334, 0.129, 0.277, 0.175, 0.273, -0.372],
    [0.436, 0.39, 0.051, 0.157, 0.21, 0.211, -0.348],
    [0.636, 0.385, -0.107, 0.197, 0.278, 0.068, -0.326],
    [0.823, 0.347, -0.282, 0.261, 0.326, 0.029, -0.276],
    [1, 0.317, -0.596, 0.211, 0.357, 0.293, -0.252],
  ]
  for (const s of [-1, 1]) {
    function point(u, v, thick = 0) {
      const x = table(profile, v, 1),
        y = table(profile, v, 2),
        z = table(profile, v, 3)
      const ax = table(profile, v, 4),
        ay = table(profile, v, 5),
        back = table(profile, v, 6)
      const roll = sin(PI * u)
      const bulge = pow(Math.max(0, roll), 0.81) * (1 + 0.028 * sin(PI * u * 3)) + thick
      const drape = 0.096 * pow(v, 4) * sin(2 * PI * u)
      return [
        s * (x + ax * bulge),
        y + ay * bulge + drape,
        lerp(z, back, 0.5 - 0.5 * cos(u * PI)) - 0.104 * roll * v,
      ]
    }
    const parts = 15
    for (let i = 0; i < parts; i++) {
      const blue = i % 2 === 0
      const shade = blue ? lapis : gold
      coat(
        patch(
          27,
          6,
          (u, v) => {
            const a = (i + v) / parts
            const c = color(shade).multiplyScalar(0.866 + 0.172 * sin(PI * v))
            if (!blue) c.lerp(color(rim), 0.634 * (1 - smooth(v / 0.353)))
            return [...point(u, a, 0.027 * sin(PI * v)), c]
          },
          s > 0,
        ),
      )
      if (i)
        line(
          Array.from({ length: 16 }, (_, j) => point(j / 15, i / parts, 0.018)),
          0.0056,
          0xb77919,
          28,
          5,
        )
    }
    line(
      Array.from({ length: 29 }, (_, j) => point(0, j / 28, 0.009)),
      (v) => 0.016 + 0.011 * sin(v * PI),
      gold,
      50,
      8,
    )
    line(
      Array.from({ length: 24 }, (_, j) => point(j / 23, 1)),
      0.013,
      gold,
      36,
      7,
    )
    line(
      Array.from({ length: 28 }, (_, j) => point(1, j / 27)),
      0.015,
      0xc17a1c,
      32,
      7,
    )
    // Shade the inside of the folded cloth behind each shoulder.
    coat(
      patch(
        24,
        18,
        (u, v) => {
          const [x, y, z] = point(u, 0.53 + v * 0.47)
          const shade = color(0x743707).lerp(color(0xd38c2d), 0.764 * pow(sin(u * PI), 2))
          return [x - s * 0.082 * sin(u * PI), y - 0.014 * sin(PI * u), z, shade]
        },
        s < 0,
      ),
    )
  }
  // A hooded cobra with a small faience sun between its brows.
  line(
    [
      [0, 0.191, 0.392],
      [0, 0.247, 0.421],
      [0, 0.343, 0.412],
      [0, 0.438, 0.453],
      [0, 0.422, 0.534],
    ],
    (v) => 0.028 + 0.013 * sin(PI * v),
    gold,
    24,
    10,
  )
  for (const s of [-1, 1]) {
    coat(
      patch(9, 18, (u, v) => {
        const x = 0.017 + 0.094 * sin(PI * v) ** 0.834 * u
        const c = color(gold).lerp(color(0x995516), 0.431 * u)
        return [s * x, 0.399 - 0.18 * v, 0.446 - 0.054 * u + 0.017 * sin(PI * v), c]
      }),
    )
    line(
      [
        [0, 0.373, 0.459],
        [s * 0.056, 0.381, 0.46],
        [s * 0.094, 0.368, 0.422],
        [s * 0.069, 0.304, 0.422],
        [0, 0.248, 0.439],
      ],
      0.008,
      rim,
      27,
    )
    ball([s * 0.038, 0.447, 0.487], [0.012, 0.013, 0.024], ink)
  }
  ball([0, 0.431, 0.461], [0.047, 0.048, 0.077], gold)
  ball([0, 0.416, 0.525], [0.032, 0.023, 0.024], glass)
  for (let j = 0; j < 5; j++) {
    const y = 0.238 + j * 0.025
    line(
      [
        [-0.028, y, 0.455],
        [0, y - 0.006, 0.462],
        [0.028, y, 0.455],
      ],
      0.0067,
      0xb86c18,
      8,
    )
  }
  return combine()
}
export function nemes(parent) {
  return mesh(parent, asset('Nemes and uraeus', headdress), polish())
}

// Each stone is housed in a tapered, slightly cupped well in the wide
// collar. The highlighted edges stay distinct when the camera pulls back.
function inlay() {
  const { coat, line, ball, combine } = sculpture()
  const point = (u, v, h = 0) => {
    const a = TAU * u
    const width = 0.31 + 0.246 * v
    return [
      width * sin(a),
      1.197 - 0.176 * v - 0.029 * cos(a) - 0.018 * v * cos(a) + h,
      (0.254 + 0.168 * v) * cos(a) + 0.03,
    ]
  }
  coat(patch(77, 10, point), gold)
  for (const v of [0, 0.121, 0.867, 1])
    line(
      Array.from({ length: 51 }, (_, j) => point(j / 50, v)),
      v === 1 ? 0.021 : 0.011,
      v === 1 ? rim : gold,
      90,
      8,
    )
  const n = 28
  for (let j = 0; j < n; j++) {
    const c = j % 2 === 0 ? lapis : j % 4 === 1 ? glass : 0x168396
    coat(
      patch(4, 6, (u, v) => {
        const well = sin(PI * u) * sin(PI * v)
        return [
          ...point((j + 0.067 + 0.866 * u) / n, 0.19 + 0.622 * v, 0.011 + 0.023 * well),
          color(c).multiplyScalar(1 + 0.108 * well),
        ]
      }),
    )
    const bead = point((j + 0.5) / n, 0.964)
    ball(bead, [0.021, 0.031, 0.023], gold, 9, 6)
  }
  ball([0, 1.046, 0.428], [0.103, 0.106, 0.042], gold)
  ball([0, 1.047, 0.451], [0.072, 0.081, 0.042], glass)
  return combine()
}

export function treasures(parent) {
  const b = new Craft(parent)
  const cloak = asset('Abydos broad collar', inlay)
  b.put(cloak, 0xffffff, 0, 0, 0, 1, 1, 1, 0, polish())
  b.put('coin', ink, 0, 0.657, 0, 0.584, 0.493, 0.479, 0, 'foil')
  const hem = asset('Plated apron', () =>
    patch(47, 17, (u, v) => {
      const a = (u - 0.5) * 1.183
      const y = 0.218 + 0.293 * v - 0.034 * cos(a * 3)
      const w = 0.43 - 0.047 * v
      const c = color(u < 0.071 || u > 0.929 || abs(u - 0.5) < 0.065 || v < 0.094 ? gold : lapis)
      return [w * sin(a), y, (0.384 + 0.022 * cos(4 * a)) * cos(a), c]
    }),
  )
  b.put(hem, 0xffffff, 0, 0, 0, 1, 1, 1, 0, polish())
  winged(b, 0, 0.478, 0.401, 0.198)
  for (const v of [0.472, 0.436]) {
    b.put('hoop', gold, 0, v, 0, 0.776, 0.699, 0.878, [PI / 2, 0, 0], 'foil')
  }
  for (let i = 0; i < 6; i++) {
    const s = i / 5
    b.put(
      'hoop',
      i % 2 ? gold : glass,
      0,
      0.571 + 0.069 * i,
      0,
      0.647 + 0.071 * s,
      0.529 + 0.068 * s,
      0.387,
      [PI / 2, 0, 0],
      'foil',
    )
  }
  // Under the central winding, a jewellery mount opens towards the
  // viewer after the edge of the second strip has cleared the studs.
  b.bake()
  const treasure = new Craft(parent, 0, 0.739, 0.236)
  treasure.box(ink, 0, 0, -0.044, 0.423, 0.216, 0.12, 0, 'foil', 'cushion')
  treasure.box(gold, 0, 0, 0, 0.373, 0.169, 0.113, 0, 'foil', 'cushion')
  for (let j = -1; j <= 1; j++) {
    for (let i = 0; i < 2; i++)
      treasure.put(
        'coin',
        rim,
        j * 0.102,
        -0.0395 + 0.079 * i,
        0.071,
        0.067,
        0.039,
        0.061,
        [PI / 2, 0, 0],
        'foil',
      )
  }
  const jewel = treasure.bake()
  return (b) => {
    const lifted = b.hp === 2 ? smooth(((b.rope?.turn ?? 0) - 0.842) / 0.155) : Number(b.hp === 1)
    jewel.visible = lifted > 0.001
    jewel.position.z = 0.235 + 0.102 * lifted
    return lifted
  }
}
