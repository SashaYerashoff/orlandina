import { Craft, asset, TAU } from '../art/craft.js'
import { vec, lerp, smooth, sweep } from '../art/shape.js'
import { gold, berry, cream, lacquer } from '../art/north.js'
import { greenWrap, paper, ribbon } from '../art/joulu.js'
import { ink } from './common.js'

const { sin, cos, PI } = Math
const bordeaux = 0x801e24,
  copper = 0xac5417,
  glint = 0xffd58f
const facing = [PI / 2, 0, 0]
export const pressScale = 2.676
export const lidScale = 0.584
export const gripZ = 1.021,
  gripY = 0.832

const wall = (fold) => 1 - smooth(fold / 0.603)
export function holdGift(parent, top, print = paper) {
  const box = new Craft(parent)
  for (const s of [-1, 1]) {
    box.bar(0xffffff, s * 0.315, 0, 0, 0.033, 0.331, 0.61, 0, print(greenWrap))
    box.bar(0xffffff, 0, 0, s * 0.291, 0.648, 0.333, 0.036, 0, print(greenWrap))
    box.bar(berry, 0, 0, 0.313 * s, 0.102, 0.341, 0.021, 0, 'glaze')
    box.bar(gold, 0, 0.161, s * 0.291, 0.662, 0.014, 0.046, 0, 'foil')
    box.bar(gold, s * 0.314, 0.161, 0, 0.043, 0.014, 0.622, 0, 'foil')
    box.bar(gold, 0.197 * s, 0.169, -0.297, 0.106, 0.019, 0.032, 0, 'foil')
  }
  box.bar(0x0e5839, 0, -0.157, 0, 0.639, 0.044, 0.589, 0, 'velvet')
  const knot = box.at(0, -0.013, 0.323).tilt(PI / 2)
  ribbon(knot, 0, 0, 0, 0.545, lacquer)
  box.bake()
  const cap = top
  return ({ fold, hold, y, z, load, opening }) => {
    const height = wall(fold)
    const showing = hold && load > 0.001
    box.node.visible = showing && height > 0.006
    cap.visible = showing
    if (!showing) return
    box.node.position.set(0, y, z)
    box.node.scale.set(load, load * height, load)
    cap.scale.setScalar((load * lidScale) / pressScale)
    cap.position.set(-0.334 * (1 - cos(opening)), y + (0.188 + 0.333 * sin(opening)) * height * load, z)
    cap.rotation.z = opening
  }
}
function pincer(parent, s, j) {
  const b = new Craft(parent, -s * 0.039, j * 0.082, 0.076)
  const ca = [0, j * 0.029, 0]
  const elbow = [-0.025 * s, j * 0.052, 0.092]
  const tip = [-0.065 * s, j * 0.019, 0.209]
  b.post(gold, ca, elbow, 0.083, 'foil', true)
  b.post(copper, elbow, tip, 0.074, 'foil', true)
  b.post(gold, [-s * 0.032, j * 0.073, 0.087], [-s * 0.067, j * 0.037, 0.211], 0.067, 'foil', true)
  b.put('pole', glint, -s * 0.026, j * 0.053, 0.097, 0.083, 0.086, 0.084, [0, 0, PI / 2], 'foil')
  b.put('pole', bordeaux, s * 0.014, j * 0.054, 0.096, 0.037, 0.019, 0.035, [0, 0, PI / 2], 'bronze')
  b.box(gold, -s * 0.075, j * 0.021, 0.233, 0.119, 0.084, 0.093, 0, 'foil')
  b.box(ink, -s * 0.079, -j * 0.027, 0.234, 0.121, 0.026, 0.067, 0, 'glaze')
  // The rubber pads meet the rim with equal pressure on both sides.
  const hinge = b.bake()
  return { hinge, j }
}

export function pincers(parent, s) {
  const bracket = new Craft(parent, 0.429 * s, 0.817, 0.289)
  bracket.put('coin', ink, 0, 0, 0, 0.341, 0.187, 0.342, facing, 'glaze')
  bracket.put('coin', gold, 0, 0, 0.073, 0.301, 0.104, 0.307, facing, 'foil')
  bracket.put('coin', copper, 0, 0, 0.124, 0.236, 0.043, 0.233, facing, 'bronze')
  for (let j = 0; j < 6; j++) {
    const a = (TAU * j) / 6
    bracket.put('berry', glint, 0.131 * sin(a), 0.131 * cos(a), 0.123, 0.023, 0.024, 0.021, 0, 'foil')
  }
  bracket.bake()
  const cuff = new Craft(parent)
  cuff.put('coin', bordeaux, 0, 0, -0.034, 0.294, 0.214, 0.298, facing, 'glaze')
  cuff.put('coin', lacquer, 0, 0, 0, 0.289, 0.118, 0.292, facing, 'glaze')
  cuff.put('coin', gold, 0, 0, -0.083, 0.321, 0.071, 0.32, facing, 'foil')
  cuff.put('coin', gold, 0, 0, 0.046, 0.314, 0.048, 0.314, facing, 'foil')
  cuff.put('coin', ink, 0, 0, 0.081, 0.221, 0.069, 0.221, facing, 'bronze')
  cuff.put('coin', copper, 0, 0, 0.102, 0.182, 0.056, 0.182, facing, 'foil')
  for (const d of [-1, 1]) cuff.put('berry', cream, d * 0.145, 0, -0.036, 0.027, 0.029, 0.028, 0, 'foil')
  const wrist = cuff.bake()
  const claws = [-1, 1].map((j) => pincer(wrist, s, j))
  const arm = new Craft(parent)
  const worm = asset('pincer spring', () =>
    sweep(
      Array.from({ length: 76 }, (_, j) => {
        const a = (j * 6.341 * TAU) / 75
        return [0.081 * cos(a), 0.081 * sin(a), j / 75]
      }),
      0.023,
      91,
      7,
    ),
  )
  arm.put(worm, 0x927678, 0, 0, 0, 1, 1, 1, 0, 'bronze')
  arm.put('pole', 0x2a2632, 0, 0, 0.5, 0.136, 1.017, 0.137, facing, 'bronze')
  const shaft = arm.bake()
  const from = vec(0.429 * s, 0.817, 0.397)
  const forward = vec(0, 0, 1),
    delta = vec()
  shaft.position.copy(from)
  const update = (t, driver) => {
    const { fold, stun, snap, hit, load, y, z, hold, thrust, flight } = driver
    const bob = sin(t * 5.433 + s * 1.459)
    const ready = hold ? load : 1 - smooth(flight / 0.226)
    const retract = smooth(flight / 0.816)
    const x = 0.51 - 0.012 * (1 - wall(fold)) + 0.306 * thrust + 0.127 * snap + 0.122 * stun + 0.119 * hit
    const free = 0.929 + 0.359 * thrust + 0.142 * snap + 0.076 * bob - stun * 0.457
    const vz = 0.741 + 0.193 * thrust - 0.19 * retract - 0.109 * stun + 0.042 * hit
    wrist.position.set(x * s, lerp(free, y, ready), lerp(vz, z - 0.311, ready))
    wrist.rotation.set(
      -0.614 * thrust - 0.289 * snap + stun * 0.671 + 0.137 * hit,
      -s * 0.027 * (1 - ready),
      s * (0.226 * retract + 0.453 * hit + 0.131 * stun),
    )
    delta.subVectors(wrist.position, from)
    shaft.scale.z = delta.length()
    shaft.quaternion.setFromUnitVectors(forward, delta.normalize())
    for (const { hinge, j } of claws) {
      const gap = j > 0 ? -0.0466 : 0.0518
      const bend = lerp(gap, -0.198, wall(fold))
      hinge.rotation.x =
        j *
        (hold
          ? bend
          : lerp(gap, -0.062 - 0.274 * thrust - 0.161 * snap - 0.077 * bob, smooth(flight / 0.116)))
    }
  }
  return { update, claws, wrist }
}
