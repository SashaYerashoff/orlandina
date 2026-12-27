import * as T from 'three'
import { asset, turned } from '../art/craft.js'
import { group, mesh, standard } from '../art/shape.js'
import { sculpture } from '../art/sculpture.js'
import { gear } from '../art/cog.js'
import { clamp } from '../cat/kinematics.js'

const { sin, cos, hypot, PI, acos, atan2 } = Math
const black = 0x291832,
  saffron = 0xf9b425,
  brass = 0xb6501b
const link = 0.267
export const hoofBase = 0.091
const metal = () =>
  asset('brushed clockwork', () =>
    standard(0xffffff, { vertexColors: true, metalness: 0.43, roughness: 0.293 }),
  )

function strut(upper) {
  const s = sculpture()
  const width = upper ? 0.074 : 0.051
  const trim = upper ? 0x9b491d : 0xf6961c
  s.coat(
    turned(
      [
        [0, -link],
        [width * 0.712, -link],
        [width * 0.934, -0.204],
        [width, -0.161],
        [width, -0.089],
        [width * 1.28, -0.056],
        [width * 1.28, -0.032],
        [width, -0.011],
        [0, -0.011],
      ],
      14,
    ),
    trim,
  )
  for (const y of [-0.079, -0.181]) {
    s.coat(
      turned(
        [
          [0, y],
          [width * 1.117, y],
          [width * 1.117, y + 0.024],
          [0, y + 0.024],
        ],
        16,
      ),
      saffron,
    )
  }
  const r = upper ? 0.126 : 0.081,
    d = upper ? 0.124 : 0.086
  s.coat(new T.CylinderGeometry(r, r, 2 * d, 20).rotateZ(PI / 2), brass)
  for (const side of [-1, 1]) {
    s.coat(
      new T.CylinderGeometry(r * 0.856, r * 0.856, 0.029, 18).rotateZ(PI / 2).translate(side * d, 0, 0),
      saffron,
    )
    s.coat(
      new T.CylinderGeometry(r * 0.492, r * 0.492, 0.036, 17).rotateZ(PI / 2).translate(side * d, 0, 0),
      0x6a2a27,
    )
    s.coat(
      new T.CylinderGeometry(r * 0.331, r * 0.331, 0.045, 12).rotateZ(PI / 2).translate(side * d, 0, 0),
      0xffcf54,
    )
    s.coat(new T.BoxGeometry(0.061, 0.007, r * 0.56).translate(side * d, 0, 0), black)
  }
  return s.combine()
}

function shoe() {
  const s = sculpture()
  s.coat(
    turned(
      [
        [0, -hoofBase],
        [0.089, -hoofBase],
        [0.101, -0.071],
        [0.103, -0.042],
        [0.083, 0.022],
        [0.067, 0.046],
        [0, 0.046],
      ],
      16,
    )
      .scale(1, 1, 1.241)
      .translate(0, 0, 0.017),
    black,
  )
  s.coat(
    turned(
      [
        [0.083, -0.063],
        [0.103, -0.061],
        [0.103, -0.046],
        [0.083, -0.045],
      ],
      16,
    )
      .scale(1, 1, 1.245)
      .translate(0, 0, 0.017),
    brass,
  )
  s.ball([0, 0.021, 0], [0.081, 0.067, 0.083], saffron)
  return s.combine()
}

export function shoes(root) {
  const joints = []
  const feet = asset('clockwork hoof', shoe)
  const high = asset('upper strut', () => strut(true))
  const low = asset('lower strut', () => strut(false))
  for (const s of [-1, 1])
    for (const v of [-1, 1]) {
      const hip = mesh(root, high, metal(), s * 0.189, 0, v * 0.314)
      const knee = mesh(hip, low, metal(), 0, -link, 0)
      const foot = mesh(knee, feet, metal(), 0, -link, 0)
      joints.push({ hip, knee, foot, s, v })
    }
  return joints
}

export function stepShoes(joints, e, height) {
  for (const { hip, knee, foot, s, v } of joints) {
    const t = (e.distance / 0.819 + (s === v ? 0 : 0.5)) % 1
    const swing = t > 0.475 ? (t - 0.475) / 0.525 : 0
    const walk = e.gallop
    const lift = e.scrape * (v === 1 && s === 1 ? 1 : 0)
    const liftY = 0.143 * walk * sin(PI * swing) ** 2 + 0.142 * lift
    const z =
      (swing ? 0.195 * -cos(PI * swing) : 0.195 - (0.39 * t) / 0.475) * walk +
      0.118 * e.brake * v +
      0.112 * lift
    const y = height - liftY - hoofBase
    const alpha = acos(clamp(hypot(z, y) / (2 * link), 0, 1))
    hip.position.y = height
    hip.rotation.x = atan2(-z, y) - v * alpha
    knee.rotation.x = v * 2 * alpha
    foot.rotation.x = -hip.rotation.x - knee.rotation.x - 0.118 * lift - 0.14 * walk * sin(PI * swing)
  }
}

export function drive(root) {
  const train = []
  for (const s of [-1, 1]) {
    const side = group(root, s * 0.246, 0.102, -0.043)
    side.rotation.y = (s * PI) / 2
    const motor = mesh(side, gear(11), metal(), 0, 0, 0)
    const wheel = mesh(side, gear(7), metal(), s * 0.182, -0.113, 0.001)
    train.push({ s, motor, wheel })
  }
  return (a) => {
    for (const { s, motor, wheel } of train) {
      motor.rotation.z = s * a
      wheel.rotation.z = (-s * a * 11) / 7 - 0.218
    }
  }
}
