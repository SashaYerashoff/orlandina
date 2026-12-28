import { tapAt } from '../cat/acting.js'
import { Craft, halo, softSpot } from './craft.js'
import { group, sat } from './shape.js'

const { PI, sin, cos } = Math
const silk = [0xef2e3e, 0x039579, 0x2346c7]
const gold = 0xffb31d,
  blue = 0x122756,
  ivory = 0xfff1cc
const sides = [-1, 1]

// Each little sailor has a different scarf. The same toy rolls on
// tiny wheels in the attic after its maiden voyage.
function sailor(parent, n, size, roller = false) {
  const skipper = n === -1
  const root = group(parent)
  root.scale.setScalar(size)
  const jacket = skipper ? blue : silk[n]
  const shell = skipper ? ivory : 0xffc017
  const b = new Craft(root)
  b.ball(shell, 0, 0.332, -0.09, 0.812, 0.574, 1.013, 0, 'glaze')
  b.ball(shell, 0, 0.459, -0.425, 0.459, 0.262, 0.527, [0.644, 0, 0], 'glaze')
  b.ball(jacket, 0, 0.535, 0.129, 0.635, 0.174, 0.618, 0, 'glaze')
  for (const s of sides) {
    b.ball(
      skipper ? 0xfff9ed : 0xffd537,
      s * 0.337,
      0.366,
      -0.092,
      0.228,
      0.349,
      0.66,
      [0.237, s * 0.153, 0],
      'glaze',
    )
    b.ball(
      skipper ? 0xfff9ed : 0xffd537,
      s * 0.32,
      0.421,
      -0.28,
      0.196,
      0.183,
      0.457,
      [0.455, s * 0.21, 0],
      'glaze',
    )
    b.ball(jacket, s * 0.117, 0.465, 0.349, 0.289, 0.147, 0.162, [0, 0, s * 0.381], 'glaze')
    if (roller)
      for (const z of [-0.314, 0.194]) {
        b.put('pole', blue, s * 0.274, 0.071, z, 0.223, 0.09, 0.223, [0, 0, PI / 2])
        b.put('pole', gold, s * 0.314, 0.071, z, 0.138, 0.047, 0.138, [0, 0, PI / 2])
      }
  }
  b.ball(skipper ? gold : jacket, 0, 0.46, 0.39, 0.148, 0.148, 0.148, 0, 'glaze')
  const h = new Craft(root, 0, 0.597, 0.177)
  h.ball(shell, 0, 0.225, 0, 0.783, 0.719, 0.775, 0, 'glaze')
  h.ball(0x9b3010, 0, 0.093, 0.423, 0.433, 0.061, 0.341, 0, 'glaze')
  h.ball(0xfb600b, 0, 0.067, 0.404, 0.421, 0.123, 0.338, -0.011, 'glaze')
  h.ball(0xff7c0b, 0, 0.157, 0.413, 0.493, 0.144, 0.403, [-0.108, 0, 0], 'glaze')
  for (const s of sides) {
    const cheek = h.at(s * 0.245, 0.281, 0.287, s * 0.68)
    cheek.ball(0x291733, 0, 0, 0.002, 0.131, 0.163, 0.077, 0, 'glaze')
    cheek.ball(0xffffff, -0.017, 0.031, 0.038, 0.045, 0.045, 0.023, 0, 'glaze')
    cheek.ball(0xff8840, s * 0.031, -0.108, -0.009, 0.127, 0.066, 0.044, 0, 'glaze')
    h.ball(0xb64613, s * 0.077, 0.223, 0.449, 0.037, 0.019, 0.041, 0, 'glaze')
  }
  if (skipper) {
    const cap = h.at(0, 0.554, -0.047, 0.14).tilt(0.052, 0.102)
    cap.ball(blue, 0, 0.038, 0.222, 0.61, 0.077, 0.455, 0, 'glaze')
    cap.put('coin', blue, 0, 0.071, 0, 0.664, 0.142, 0.664)
    cap.put('coin', gold, 0, 0.111, 0, 0.673, 0.025, 0.673)
    cap.ball(0xfffbeb, 0, 0.212, -0.023, 0.831, 0.259, 0.798, 0, 'glaze')
    cap.ball(gold, 0, 0.126, 0.341, 0.164, 0.174, 0.058, 0, 'glaze')
    cap.ball(blue, 0, 0.126, 0.361, 0.107, 0.116, 0.041, 0, 'glaze')
    cap.ball(gold, 0, 0.126, 0.385, 0.061, 0.057, 0.024, 0, 'glaze')
  } else {
    h.ball(shell, 0, 0.548, -0.135, 0.172, 0.177, 0.339, [0.608, 0, 0], 'glaze')
  }
  const head = h.bake()
  let key
  if (!skipper) {
    b.put('pole', blue, 0, 0.574, -0.359, 0.167, 0.119, 0.167)
    const wind = new Craft(root, 0, 0.607, -0.359)
    wind.put('pole', gold, 0, 0.168, 0, 0.074, 0.357, 0.074, 0, 'foil')
    for (const s of sides) wind.put('hoop', gold, s * 0.126, 0.364, 0, 0.316, 0.298, 0.59, 0, 'foil')
    key = wind.bake()
  }
  b.bake()
  return { root, key, head }
}

// Painted cork, brass rope guides and a smaller ring on the inside.
function lifeRing(parent) {
  const b = new Craft(parent)
  b.put('hoop', 0xff3c16, 0, 0, 0, 1.658, 1.658, 3.019, [PI / 2, 0, 0], 'glaze')
  b.put('ring', ivory, 0, 0.043, 0, 2.033, 2.033, 0.894, [PI / 2, 0, 0])
  for (let n = 0; n < 8; n++) {
    const a = PI * 0.25 * n
    const band = b.at(0.743 * sin(a), 0, 0.743 * cos(a), a)
    if (n % 2 === 0) band.put('pole', ivory, 0, 0, 0, 0.332, 0.327, 0.302, [0, 0, PI / 2])
    band.box(gold, 0, 0.032, 0.157, 0.076, 0.083, 0.194, -0.006, 'foil')
  }
  const toy = sailor(b.node, 0, 0.428)
  toy.root.position.set(0.638, 0.124, 0.372)
  toy.root.rotation.y = -0.634
  return b.bake()
}

// Use the short forepaw reach only within the actual reach of the
// rig. A player already jumping towards the next boat keeps control.
export function windPose(stage) {
  const { p, time, flock } = stage
  const d = flock?.recent
  if (!d || time - d.at > 1.3 || p.floor !== d.f || p.spin || p.paw || p.burst || p.stagger || p.showOff)
    return null
  const age = time - d.at
  const dx = p.x - d.x,
    dz = p.z - d.z
  const bearing = Math.atan2(dx, dz) - p.yaw
  const delta = Math.atan2(sin(bearing), cos(bearing))
  const dist = Math.hypot(dx, dz)
  if (age < 0.32 && Math.abs(delta) < 0.592 && dist > 0.718 && dist < 1.453 && p.moveAmount < 1.955) {
    return tapAt(age, Math.min(1.34, dist), 0.294)
  }
  const k = sat(age * 5.2) * sat((1.3 - age) * 3.369) * sat((4.7 - p.moveAmount) * 0.4)
  return {
    look: Math.max(-1, Math.min(1, delta)) * k,
    pitch: Math.atan2(d.y - p.y - 0.347, dist) * k,
    cant: 0.132 * k,
    alert: 0.41 + 0.48 * k,
  }
}

export function flotilla(scene, stage) {
  const { flock } = stage
  const node = group(scene)
  const queen = sailor(node, -1, 1.13)
  let buoy
  const minis = flock.ducks.map((d) => {
    const actor = sailor(node, d.n, 0.841)
    actor.glint = halo(actor.key, 0, 0.413, -0.01, 0xffcb29, 1.02)
    actor.contact = softSpot(node, 1.014, 0.86, 0, 0, 0, 0.594)
    return actor
  })
  return (t, p) => {
    node.visible = p.z < flock.near + 53 && p.z > flock.far - 21
    if (!node.visible) return
    if (flock.ring) {
      const { x, z, at } = flock.ring
      const age = t - at
      if (age < 1.663) {
        buoy ??= lifeRing(node)
        const swell = 1 - Math.exp(-7.363 * age) * cos(16.473 * age)
        const sink = sat((age - 1.144) / 0.518)
        buoy.visible = true
        buoy.scale.setScalar(0.74 + 0.26 * swell)
        buoy.position.set(x, flock.water.y - 0.28 + 0.368 * swell - 0.987 * sink * sink, z)
        buoy.rotation.set(0.113 * sin(10.24 * age), 0.127 * age, 0.131 * sin(9.56 * age))
      } else if (buoy) buoy.visible = false
    }
    queen.root.position.set(flock.x, flock.water.y - 0.176 + 0.036 * sin(4.1 * t), flock.z)
    queen.root.rotation.set(0.044 * sin(t * 3.13), flock.yaw, 0.096 * sin(t * 3.01), 'YXZ')
    queen.head.rotation.y = 0.589 * sin(t * 1.993)
    queen.head.rotation.x = 0.14 * cos(t * 3.68)
    for (const d of flock.ducks) {
      const { root, key, head, glint, contact } = minis[d.n]
      const a = 3.71 * t + d.n * 2.613
      const ready = d.at === null && !d.wet
      const clock = ready ? 0 : d.at === null ? 10 : t - d.at
      const hop = sin(sat((clock - 0.293) / 0.593) * PI)
      const dive = sat((clock - 0.887) / 0.35)
      const near = stage.prompt?.m === d
      const water = d.wet ? -0.151 + 0.031 * sin(a) - sin(PI * dive) * 0.12 : 0
      root.position.set(d.x, d.y + water - 0.027, d.z)
      root.rotation.set(
        d.wet ? 0.072 * cos(a) : -0.583 * hop * cos((clock - 0.293) * 4.91),
        d.yaw,
        d.wet ? 0.112 * sin(a * 1.23) : 0.023 * cos(a),
        'YXZ',
      )
      contact.visible = !d.wet && clock < 0.34
      if (contact.visible) contact.position.set(d.x, d.f.y + 0.031, d.z)
      const glance = ready ? 0.319 * sin(0.637 * a) + 0.312 : 0
      head.rotation.set(0.095 * sin(a) + 0.371 * hop, glance, near ? -0.228 : 0.079 * sin(0.746 * a))
      key.rotation.y = ready
        ? -0.75 + 0.16 * cos(a)
        : clock < 0.5
          ? -0.75 + 19.96 * clock
          : 9.23 + 4.046 * (clock - 0.5)
      if (d.at === null && d.wet) key.rotation.y = 4.046 * t + d.n * 2
      glint.visible = ready
      glint.material.opacity = near ? 0.943 : 0.44 + 0.378 * cos(a)
    }
  }
}

export function duckParade(scene, stage) {
  const parade = stage.toys.ducks.map((d) => {
    const obj = group(scene)
    const actor = sailor(obj, d.n, 0.474, true)
    softSpot(obj, 0.78, 0.973, 0, 0.014, 0, 0.674)
    return { d, obj, ...actor }
  })
  return (t) => {
    const { distance, ratchet } = stage.toys
    const blink = stage.profile.data.settings.motion ? t : 0
    for (const { obj, root, d, head, key } of parade) {
      const turn = distance * 9.637 + d.n * 2
      obj.position.set(d.x, 0, d.z)
      obj.rotation.y = d.yaw
      root.position.y = 0.024 + 0.007 * cos(2 * turn)
      root.rotation.z = 0.093 * sin(turn)
      key.rotation.y = distance * 3.31
      head.rotation.set(
        (ratchet > 0 ? 0.19 : 0.043) * cos(turn),
        0.304 * sin(blink * 1.47 + d.n),
        0.076 * sin(turn * 0.683),
      )
    }
  }
}
