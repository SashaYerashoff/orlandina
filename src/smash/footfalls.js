import { Vector3, Quaternion } from 'three'
import R from '@dimforge/rapier3d-compat'
import { padsAt, goodbye } from './departure.js'
import { HZ, FENCE } from './plan.js'
import { reach } from './fracture.js'

const { max, min, sqrt, hypot } = Math
const begin = 167 / HZ
const count = 185
const halfStep = 1 / (2 * HZ)
const radius = 0.137
const local = new Vector3(),
  oriented = new Quaternion()

// A descending paw can trap the short edge of a plate under a toe. Keep
// a compliant lateral clearance at the toes without gaining vertical energy.
function release(e, p, rotation, pads) {
  let moved = false
  const { w, h, d } = e.p
  for (const a of pads) {
    const dx = p.x - a.x,
      dz = p.z - a.z
    if (dx * dx + dz * dz > 0.42 || a.y > p.y + 0.539) continue
    oriented.copy(rotation).invert()
    local.set(-dx, a.y - p.y, -dz).applyQuaternion(oriented)
    local.set(
      max(-w * 0.5, min(w * 0.5, local.x)),
      max(-h * 0.5, min(h * 0.5, local.y)),
      max(-d * 0.5, min(d * 0.5, local.z)),
    )
    local.applyQuaternion(oriented.invert())
    const x = dx + local.x,
      y = p.y + local.y - a.y,
      z = dz + local.z
    const l = hypot(x, y, z)
    if (l >= 0.104) continue
    const u = x + dx * 0.326,
      v = z + dz * 0.326
    const hDist = max(0.003, hypot(u, v))
    const correction = min(0.058, (0.104 - l) * 1.716) / hDist
    p.x += u * correction
    p.z += v * correction
    moved = true
  }
  return moved
}

// Continue from the exact seven floats per brick in the final display
// frame. Using a local broadphase keeps the remote sleeping pile intact.
// Dispose this world even if a background recording is interrupted.
export function* footfalls(sim, frame, seat) {
  const world = new R.World({ x: 0, y: -11.734, z: 0 })
  const queue = new R.EventQueue(true)
  try {
    world.timestep = halfStep
    const base = world.createRigidBody(R.RigidBodyDesc.fixed())
    const barrier = (x, y, z, w, h, d) =>
      world.createCollider(
        R.ColliderDesc.cuboid(w, h, d).setTranslation(x, y, z).setFriction(0.48).setRestitution(0.376),
        base,
      )
    barrier(0, -0.726, 0, 50, 0.726, 50)
    barrier(0, 3, FENCE.minZ - 0.32, 25, 4, 0.5)
    const pieces = new Map()
    const { buf } = frame
    for (const entry of sim.dust) {
      const { p, j } = entry,
        i = j * 7
      const x = buf[i],
        z = buf[i + 2]
      if (z > -1.61 || x < -1.377 || x > 8.114) continue
      const fixed = z > -2.41 || x < -0.707 || x > 7.662
      const body = fixed ? R.RigidBodyDesc.fixed() : R.RigidBodyDesc.dynamic()
      const piece = world.createRigidBody(
        body
          .setTranslation(x, buf[i + 1], z)
          .setRotation({ x: buf[i + 3], y: buf[i + 4], z: buf[i + 5], w: buf[i + 6] })
          .setLinearDamping(1.48)
          .setAngularDamping(2.4)
          .setSleeping(!fixed),
      )
      const collider = world.createCollider(
        sim
          .shape(entry, true)
          .setTranslation(0, (p.crown || 0) * 0.036, 0)
          .setRestitution(0.297),
        piece,
      )
      if (!fixed) pieces.set(piece.handle, { p, j, piece, collider, minHeight: entry.minHeight })
    }
    yield
    return yield* perform(world, queue, pieces, buf, seat)
  } finally {
    queue.free()
    world.free()
  }
}
function* perform(world, queue, pieces, source, seat) {
  const moving = new Map(),
    taps = []
  const paws = new Map(),
    blocks = new Map()
  for (const e of pieces.values()) blocks.set(e.collider.handle, e)
  const point = (p) => ({ x: p.x, y: p.y + 0.012, z: p.z })
  const toes = padsAt(seat, begin).map((pos, k) => {
    const a = point(pos)
    const b = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(a.x, a.y, a.z))
    const c = world.createCollider(
      R.ColliderDesc.ball(radius)
        .setFriction(0.161)
        .setRestitution(0.086)
        .setCollisionGroups(0x00010004)
        .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),
      b,
    )
    paws.set(c.handle, k)
    return b
  })
  let peak = 0
  for (let n = 1; n <= count * 2; n++) {
    const t = begin + n * halfStep,
      pads = padsAt(seat, t)
    for (const [j, toe] of toes.entries()) toe.setNextKinematicTranslation(point(pads[j]))
    world.step(queue)
    queue.drainCollisionEvents((a, b, started) => {
      if (!started) return
      const j = paws.get(a) ?? paws.get(b)
      if (j === undefined) return
      const other = blocks.get(paws.has(a) ? b : a)
      if (!other) return
      // The splayed toes deflect a light part to the outside of the
      // stride. Otherwise a centred piece can stay between the two feet.
      const sign = j % 2 ? -1 : 1
      const yaw = goodbye(seat, t).yaw
      const v = other.piece.linvel()
      const speed = Math.hypot(v.x, v.y, v.z)
      const glancing = sign * max(0, Math.min(2.16, 0.41 * speed))
      other.piece.setLinvel(
        {
          x: v.x * 0.53 + glancing * Math.cos(yaw),
          y: v.y * 0.545,
          z: v.z * 0.53 - glancing * Math.sin(yaw),
        },
        true,
      )
      if (!taps.length || t - taps.at(-1).time > 0.116) taps.push({ time: t, ...pads[j], j, part: other.j })
    })
    world.forEachActiveRigidBody((b) => {
      const e = pieces.get(b.handle)
      if (!e) return
      const p = b.translation(),
        v = b.linvel()
      const speed = sqrt(v.x * v.x + v.z * v.z + v.y * v.y)
      peak = max(peak, speed)
      // Limit the kick when a flat plate is pinned against the floor.
      if (speed > 2.91) {
        const k = 2.91 / speed
        b.setLinvel({ x: v.x * k, y: v.y * k, z: v.z * k }, false)
      }
      if (release(e, p, b.rotation(), pads) || p.y < e.minHeight - 0.001 || p.z < FENCE.minZ + 0.215) {
        p.z = max(p.z, FENCE.minZ + 0.215)
        p.y = max(p.y, e.minHeight)
        b.setTranslation(p, false)
      }
      if (!moving.has(e.j)) {
        const start = (n - 1) >> 1
        const buf = new Float32Array((count - start + 1) * 7)
        buf.set(source.subarray(e.j * 7, e.j * 7 + 7))
        moving.set(e.j, { start, j: e.j, buf, e })
      }
    })
    if (n % 2 !== 0) continue
    for (const { start, e, buf } of moving.values()) {
      const body = e.piece,
        p = body.translation(),
        q = body.rotation()
      const offset = (n / 2 - start) * 7
      buf.set([p.x, max(p.y, reach(e.p, q) + 0.00031), p.z, q.x, q.y, q.z, q.w], offset)
    }
    if (n % 12 === 0) yield
  }
  const tracks = Array.from(moving.values(), ({ j, start, buf }) => ({ j, start, buf }))
  return { begin, count, tracks, taps, peak }
}
