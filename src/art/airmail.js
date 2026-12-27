import * as T from 'three'
import { Craft, asset, halo, TAU } from './craft.js'

const { sin, cos, PI, max, min } = Math
const white = 0xfff3d9,
  blue = 0x2a608b,
  tomato = 0xd2372b,
  gold = 0xffba39,
  line = 0x975340
function seal(b) {
  b.put('coin', 0xa72127, 0, 0, 0, 0.544, 0.037, 0.544)
  b.put('coin', tomato, 0, 0.018, 0, 0.474, 0.045, 0.474, 0, 'glaze')
  b.ball(gold, 0, 0.043, 0.046, 0.2, 0.031, 0.147, 0, 'foil')
  for (let i = 0; i < 4; i++) {
    const a = (1.196 * (i - 1.5)) / 1.5
    b.ball(gold, 0.162 * sin(a), 0.044, 0.033 - 0.167 * cos(a), 0.069, 0.029, 0.094, -a, 'foil')
  }
}

function letter(b, trim) {
  b.box(0xd79c68, 0, -0.089, 0, 3.117, 0.151, 2.21)
  b.box(white, 0, -0.035, 0, 3.11, 0.08, 2.204)
  for (const s of [-1, 1]) {
    if (trim) {
      for (let j = 0; j < 12; j++)
        b.box(j % 2 ? tomato : blue, j * 0.25 - 1.375, 0.003, s * 1.032, 0.142, 0.019, 0.119, -0.42)
      for (let j = 0; j < 8; j++)
        b.box(j % 2 ? blue : tomato, s * 1.483, 0.003, j * 0.25 - 0.875, 0.119, 0.019, 0.142, -0.42)
    }
    b.post(0xc89265, [1.394 * s, 0.009, 0.956], [s * 0.423, 0.009, -0.023], 0.025)
    b.post(line, [1.411 * s, 0.017, -0.953], [0, 0.017, 0.197], 0.04)
    b.post(0xfffcdd, [1.408 * s, 0.034, -0.988], [0, 0.034, 0.155], 0.05)
  }
  seal(b.at(0, 0.026, 0.148))
}

export function windSign(b, f) {
  const { dir } = f.fork
  const post = b.at((f.w * 0.5 - 0.146) * dir, 0, 0.742, -dir * 0.361)
  post.put('pole', blue, 0, 0.83, 0, 0.112, 1.66, 0.112)
  for (let i = 0; i < 4; i++) post.put('pole', white, 0, 0.122 + i * 0.244, 0, 0.119, 0.124, 0.119)
  post.put('pole', 0xa56a33, 0, 0.112, 0, 0.362, 0.224, 0.362)
  post.box(blue, 0, 1.337, 0, 1.196, 0.925, 0.128)
  letter(post.at(0, 1.34, 0.082, 0, 0.322).tilt(PI * 0.5))
  post.ball(gold, 0, 1.88, 0, 0.197, 0.191, 0.197, 0, 'foil')
  for (const s of [-1, 1]) {
    post.post(
      gold,
      [dir * 0.643, 1.345 + s * 0.282, 0.042],
      [dir * 0.944, 1.345, 0.042],
      0.141,
      'paint',
      true,
    )
  }
}

// Folded sheets with a shallow crown and a shaded keel. Narrow red and
// indigo bands follow the actual diagonal edges of the wings.
function plane(b) {
  const paper = asset(
    'airmail-stock',
    () => new T.MeshStandardMaterial({ roughness: 0.72, side: T.DoubleSide, vertexColors: true }),
  )
  const wing = asset('airmail-dart', () => {
    const pos = [],
      tints = [],
      temp = new T.Color()
    const tri = (a, b, c, tint) => {
      pos.push(...a, ...b, ...c)
      temp.set(tint)
      for (let j = 0; j < 3; j++) tints.push(temp.r, temp.g, temp.b)
    }
    const tip = [0, 0.117, -2.631]
    for (const s of [-1, 1]) {
      const root = [s * 0.317, -0.021, 1.89]
      const middle = [0, 0.061, 1.977],
        keel = [0, -0.813, 1.56]
      tri(tip, middle, root, 0xd3dfe2)
      tri(tip, root, keel, 0xb7bacb)
      tri(root, middle, keel, 0x877b93)
      const point = (w) => [s * (0.317 + w * 2.15), -0.021 + w * w * 0.218, 1.89 - 0.371 * w]
      const widths = [0, 0.6, 0.639, 0.706, 0.843, 0.973, 1]
      const scheme = [0xfff6df, blue, white, tomato, white, blue]
      for (let i = 0; i < scheme.length; i++) tri(tip, point(widths[i]), point(widths[i + 1]), scheme[i])
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
    g.computeVertexNormals()
    return g
  })
  b.put(wing, 0xffffff, 0, 0, 0, 1, 1, 1, 0, paper)
  for (const s of [-1, 1]) {
    b.post(blue, [0, 0.111, -2.625], [s * 2.463, 0.193, 1.52], 0.033)
    if (s === 1) b.post(0xfaf0dc, [0, 0.111, -2.625], [0, 0.061, 1.977], 0.031)
    seal(b.at(s * 0.973, 0.056, 1.017, 0, 1.373).tilt(0.003, s * 0.077))
  }
}

export function mailDeck(b, f) {
  const { k, lane } = f.lane
  if (k === 2) {
    plane(b)
    const lamp = new Craft(b.node, 0, 1.584, -0.681)
    const flag = lamp.at(0, 0, 0, 0, 0.312).tilt(PI / 2)
    letter(flag, true)
    lamp.put('hoop', gold, 0, 0, -0.164, 1.291, 1.291, 0.835, 0, 'foil')
    const icon = lamp.bake()
    halo(icon, 0, 0, -0.197, 0xffd958, 2.91, 0.54)
    return (t) => {
      icon.visible = !lane.flying
      icon.position.y = 1.581 + 0.113 * sin(t * 3.4)
      icon.rotation.y = 0.379 * sin(t * 1.791)
    }
  }
  letter(b.at(0, 0, 0, 0, [1, 1, 1.51]), true)
  const x = lane.dir * 1.513
  // Tether the far corner. Keep the end facing the launch pad clear.
  for (let i = 0; i < 2; i++) {
    const bx = x + lane.dir * (i ? 0.03 : 0.385),
      by = 1.488 + 0.344 * i,
      bz = -1.477 + 0.333 * i
    b.post(0x714535, [x, 0, -1.519], [bx, by, bz], 0.025)
    b.ball(i ? tomato : blue, bx, by, bz, 0.551, 0.748, 0.546, 0, 'glaze')
    b.ball(white, bx - 0.102, by + 0.132, bz + 0.222, 0.105, 0.177, 0.058)
    b.put('pot', i ? tomato : blue, bx, by - 0.392, bz, 0.103, 0.096, 0.103)
  }
}

function postmark(scene, r) {
  const b = new Craft(scene, r.x, r.y, r.z)
  b.put('hoop', 0xc76c13, 0, 0, 0, 2.792, 2.792, 1.35, 0, 'foil')
  b.put('ring', 0xffd740, 0, 0, 0.073, 2.678, 2.678, 0.704, 0, 'bulb', false)
  b.put('ring', 0xfffaad, 0, 0, 0.103, 2.526, 2.526, 0.621, 0, 'bulb', false)
  const flash = new Craft(b.node)
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12
    flash.box(
      i % 3 ? 0xffbe24 : 0xfff4a1,
      1.422 * sin(a),
      1.422 * cos(a),
      0.002,
      0.137,
      i % 3 ? 0.188 : 0.392,
      0.126,
      [0, 0, -a],
      'bulb',
    )
  }
  const disk = new Craft(b.node)
  letter(disk.at(0, 0, 0, 0, 0.243).tilt(PI / 2), true)
  const glint = halo(disk.node, 0, 0, -0.132, 0xffcd28, 3.78, 0.598)
  const icon = disk.bake(),
    rays = flash.bake(),
    root = b.bake()
  root.visible = false
  let size = 0
  return (time, dt) => {
    if (!r.state) {
      root.visible = true
      root.scale.setScalar(1)
      icon.visible = true
      size = 0
      icon.rotation.z = sin(time * 2.91) * 0.123
      glint.material.opacity = 0.513 + 0.294 * sin(time * 3.812)
      rays.rotation.z = time * 0.38
    } else {
      size = min(1, size + dt * 4.697)
      if (size >= 1) root.visible = false
      icon.visible = false
      rays.rotation.z += dt * 6.37
      root.scale.setScalar(max(0.001, r.state > 0 ? 1 + 0.771 * sin(PI * size) - size : 1 - size))
    }
  }
}

export function postRings(scene, lane) {
  const pack = new T.Group()
  scene.add(pack)
  pack.visible = false
  const draw = lane.rings.map((r) => postmark(pack, r))
  return (t, p, dt) => {
    pack.visible = !!lane.flying
    if (pack.visible) for (const step of draw) step(t, dt)
  }
}
