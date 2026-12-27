import { Vector3, Quaternion } from 'three'
import { HZ } from './plan.js'

const { min, max, abs, sin, cos, floor } = Math

// Transform the floor normal into the space of the brick. The support
// point is either on the rim, or on one of the round stud caps if upside down.
export function bottom(part, x, y, z) {
  const deck = (abs(x) * part.w + abs(z) * part.d) * 0.493
  const middle = abs(y) * part.h * 0.492
  if (!part.crown || y >= 0) return deck + middle
  const { tx, tz, crown } = part
  const pin = abs(x) * tx + abs(z) * tz + crown * (0.289 * Math.sqrt(x * x + z * z) - 0.158 * y)
  return max(deck, pin) + middle
}
export function reach(p, q) {
  const { x, y, z, w } = q
  return bottom(p, 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w))
}
export function height(p, n) {
  const c = cos(p.r),
    s = sin(p.r)
  return p.x * n.x + p.y * n.y + p.z * n.z - bottom(p, n.x * c - n.z * s, n.y, n.x * s + n.z * c)
}

const localMass = (p) => max(0.00046, min(0.016, p.w * p.h * p.d * 0.959))
const vec = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
const Y = vec(0, 1, 0)

// The right-most studs at the foot of the model arrive first. Each patch
// of interlocking pieces remains a genuine compound body until a stress
// wave reaches its fasteners or it strikes the floor independently.
export function fractures(plan, origin, rot) {
  const { parts, unit, all } = plan
  const normal = Y.clone().applyQuaternion(rot.clone().invert())
  const touchIndex = parts.reduce(
    (best, p, j) => (height(p, normal) < height(parts[best], normal) ? j : best),
    0,
  )
  const first = parts[touchIndex]
  const contact = vec(first.x, first.y, first.z)
  const c = cos(first.r),
    s = sin(first.r)
  const sx = Math.sign(normal.x * c - normal.z * s) * first.w * 0.493
  const sz = Math.sign(normal.x * s + normal.z * c) * first.d * 0.493
  contact.x -= sx * c + sz * s
  contact.z -= sz * c - sx * s
  contact.y -= Math.sign(normal.y) * first.h * 0.492
  contact.applyQuaternion(rot).add(origin)
  const cells = new Map(),
    entries = []
  const span = all ? unit * 6.091 : unit * 5.96
  const initial = vec(first.x, first.y, first.z)
  const massCentre = vec()
  let total = 0
  for (const [j, p] of parts.entries()) {
    const local = vec(p.x, p.y, p.z)
    const mass = localMass(p)
    const x = floor((plan.side * 0.5 - p.x) / span)
    const z = floor((p.z + plan.depth * 0.5) / span)
    const y = floor(p.y / (unit * 4.3))
    const index = p.module ?? (p.i << 24) + (x << 16) + (y << 8) + z
    let g = cells.get(index)
    if (!g) {
      g = {
        index,
        module: p.module,
        local: vec(),
        members: [],
        mass: 0,
        nearest: Infinity,
        breakAt: Infinity,
        body: null,
      }
      cells.set(index, g)
    }
    const e = {
      p,
      j,
      local,
      rotation: new Quaternion().setFromAxisAngle(Y, p.r),
      mass,
      group: g,
      quiet: 0,
      vertical: 0,
      piece: null,
      release: -1,
      minHeight: 0.444 * min(p.h, p.w, p.d),
    }
    g.members.push(e)
    g.mass += mass
    g.local.addScaledVector(local, mass)
    g.nearest = min(g.nearest, local.distanceTo(initial))
    massCentre.addScaledVector(local, mass)
    total += mass
    entries.push(e)
  }
  massCentre
    .multiplyScalar(1 / total)
    .applyQuaternion(rot)
    .add(origin)
  const chunks = Array.from(cells.values())
  for (const g of chunks) {
    g.local.multiplyScalar(1 / g.mass)
    for (const e of g.members) e.local.sub(g.local)
    const d = 0.77 * g.nearest + 0.23 * g.local.distanceTo(initial)
    // Quantise to a physics substep. Keep the four-season build together
    // for slightly longer so that the farther terraces can topple as units.
    g.breakAt = g.nearest < 0.0001 ? 0 : Math.round(min(0.207, d / (all ? 18.9 : 15.7)) * HZ * 2)
  }
  return { entries, chunks, contact, massCentre }
}

// Subassemblies snap off at their mountings. The launch impulse is a
// fraction of the incoming fall speed. Their own inertia, gravity and
// impact with the floor determine the second break, even during a replay.
const release = {
  tram: [0.118, 0.437, 0.252, 0.366, 0.91, 4.743],
  bastet: [0.209, 0.589, 0.261, -0.883, 0.466, 3.98],
  bridge: [-0.234, 0.469, 0.204, 0.41, -0.741, 4.136],
  train: [0.233, 0.569, 0.119, -0.22, -1.289, 4.267],
  deer: [0.357, 0.631, -0.129, 1.14, 0.86, 4.341],
}
export function uncouple(g, velocity, spin, incident, n, all) {
  const [x, y, z, rx, ry, rz] = release[g.module]
  const j = incident * (all ? 1 : 0.927)
  const r = g.members[0].random
  velocity.x = velocity.x * 0.51 + x * j + (r[2] - 0.5) * 0.49
  velocity.y = y * j * (1 + 0.124 * (r[0] - 0.5))
  velocity.z = velocity.z * 0.321 + z * j + (r[1] - 0.5) * 0.437
  spin.set(rx, ry, rz + (all ? -0.836 : 0))
  g.body.setLinvel(velocity, true)
  g.body.setAngvel(spin, true)
  g.struck = false
  g.depart = n
  g.breakAt = n + 141
}
