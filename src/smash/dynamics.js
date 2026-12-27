import R from '@dimforge/rapier3d-compat'
import { Vector3, Quaternion } from 'three'
import { randomSeed } from '../core/catalog.js'
import { fractures, reach, height, uncouple } from './fracture.js'
import { HZ, TAIL, FENCE, HALF_DEPTH } from './plan.js'
import { footfalls } from './footfalls.js'

let ready
export const initPhysics = () => (ready ??= R.init())
const { max, min, sqrt } = Math
const Y_AXIS = new Vector3(0, 1, 0)
const vec = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
const rect = (x, y, z) => R.ColliderDesc.cuboid(x * 0.5, y * 0.5, z * 0.5)
const fixed = R.RigidBodyDesc.fixed
const staticGroup = 0x0001ffff,
  intact = 0x00020001,
  fragment = 0x0004000d,
  attached = 0x00080005
const temp = vec(),
  q = new Quaternion()
const writeBody = (buf, i, pos, rot) => {
  const k = i * 7
  buf[k] = pos.x
  buf[k + 1] = pos.y
  buf[k + 2] = pos.z
  buf[k + 3] = rot.x
  buf[k + 4] = rot.y
  buf[k + 5] = rot.z
  buf[k + 6] = rot.w
}

export class Tumble {
  constructor(plan) {
    this.plan = plan
    this.rng = randomSeed(plan.seed)
    const world = (this.world = new R.World({ x: 0, y: -11.734, z: 0 }))
    this.queue = new R.EventQueue(true)
    world.timestep = 1 / 120
    world.numSolverIterations = 3
    world.maxCcdSubsteps = 1
    this.frame = 0
    this.split = -1
    this.dust = null
    this.hits = new Map()
    this.stats = { peakSpeed: 0, below: 0, first: -1, asleep: 0, finished: 0, contacts: 0 }
    this.makeRoom()
    this.initialFall()
  }
  makeRoom() {
    const { plan, world } = this
    const here = world.createRigidBody(fixed())
    const block = (x, y, z, w, h, d, r = 0.39, f = 0.54) => {
      const desc = rect(w, h, d)
        .setTranslation(x, y, z)
        .setRestitution(r)
        .setFriction(f)
        .setCollisionGroups(staticGroup)
      return world.createCollider(desc, here)
    }
    const floor = block(0, -0.726, 0, 50, 1.452, 50, 0.523, 0.48)
    // The solid build fractures on its first corner contact. The floor only
    // responds to the separate pieces so it never imparts a second impulse.
    floor.setCollisionGroups(0x0001000c)
    floor.setActiveEvents(R.ActiveEvents.COLLISION_EVENTS)
    this.floor = floor.handle
    block(-4.996, plan.shelf - plan.lip * 0.5, 0, 9.992, plan.lip, HALF_DEPTH * 2, 0.183, 0.36)
    const stop = FENCE
    // Allow enough depth beyond the skirting to retain a fast antler
    // tip at the longer 60 Hz time step, keeping the inside face fixed.
    for (const x of [stop.minX, stop.maxX]) block(x + Math.sign(x) * 0.394, 4, 0, 1.118, 9.5, 23)
    for (const z of [stop.minZ, stop.maxZ]) block(0, 4, z + Math.sign(z) * 0.38, 30, 9.5, 1.12)
    for (const x of [-0.526, -6.11]) {
      for (const z of [-1.732, 1.732]) block(x, plan.shelf * 0.48, z, 0.314, plan.shelf, 0.321, 0.334)
    }
  }
  initialFall() {
    const { world, plan } = this
    const { side, depth, impulse } = plan
    const frame = R.RigidBodyDesc.dynamic()
      .setTranslation(plan.release, plan.shelf + 0.003, 0)
      .setLinearDamping(0.031)
      .setAngularDamping(0.016)
    const body = (this.body = world.createRigidBody(frame))
    // Only the base will touch the table. The other boxes distribute mass
    // above it and reproduce the off-centre inertia of a top-heavy build.
    const add = (x, y, z, w, h, d, density) => {
      world.createCollider(
        rect(w, h, d)
          .setTranslation(x, y, z)
          .setDensity(density)
          .setRestitution(0.111)
          .setFriction(0.281)
          .setCollisionGroups(intact),
        body,
      )
    }
    add(0, 0.044, 0, side - 0.014, 0.088, depth - 0.011, 1.48)
    for (const section of plan.sets) {
      let mass = 0,
        x = 0,
        y = 0,
        z = 0
      for (let i = section.n; i < section.n + section.count; i++) {
        const p = plan.parts[i]
        const v = p.w * p.h * p.d
        mass += v
        x += v * p.x
        y += v * p.y
        z += v * p.z
      }
      const w = 0.842 * plan.breadth,
        d = 0.686 * plan.breadth
      const h = max(0.139, (2 * y) / mass - 0.117)
      add(x / mass, y / mass + 0.074, z / mass, w, h, d, (0.547 * mass) / (w * d * h))
    }
    body.setLinvel({ x: impulse.x, y: 0.124, z: impulse.z }, true)
    body.setAngvel({ x: impulse.spin * 0.416, y: impulse.spin, z: impulse.roll }, true)
  }
  // Measure against the real tilted faces, not a bounding sphere.
  groundDistance() {
    const pos = this.body.translation()
    q.copy(this.body.rotation()).invert()
    const n = temp.copy(Y_AXIS).applyQuaternion(q)
    let low = Infinity
    for (const p of this.plan.parts) low = min(low, height(p, n))
    return pos.y + low
  }
  shape(e, free) {
    const { p } = e
    const cap = p.crown || 0
    const pad = this.plan.all ? 0.928 : 0.944
    return rect(max(0.012, p.w * pad), max(0.011, p.h * 0.954 + cap * 0.069), max(0.012, p.d * pad))
      .setFriction(e.friction)
      .setRestitution(free ? e.bounce : 0.137)
      .setMass(e.mass)
      .setCollisionGroups(free ? fragment : attached)
  }
  burst() {
    const { body, world, plan, rng } = this
    const anchor = vec().copy(body.translation())
    const rot = new Quaternion().copy(body.rotation())
    const velocity = vec().copy(body.linvel())
    const spin = vec().copy(body.angvel())
    world.removeRigidBody(body)
    this.body = null
    this.split = this.frame
    this.stats.first = this.frame / HZ
    const { entries, chunks, contact, massCentre } = fractures(plan, anchor, rot)
    this.contact = contact
    this.centre = massCentre
    this.origin = new Float32Array(7)
    writeBody(this.origin, 0, anchor, rot)
    this.dust = entries
    this.chunks = chunks
    this.stats.sections = chunks.length
    this.stats.released = 0
    this.stats.shocks = 0
    this.stats.lastBreak = this.stats.mainBreak = 0
    this.incident = Math.abs(velocity.y)
    this.modules = {}
    for (const g of chunks)
      if (g.module) {
        const members = g.members.map((e) => e.j)
        this.modules[g.module] = { members, launch: -1, breakup: -1, anchor: members[0] }
      }
    for (const e of entries) {
      e.friction = 0.458 + rng() * 0.159
      e.bounce = 0.354 + rng() * 0.242
      e.random = Array.from({ length: 7 }, rng)
    }
    for (const g of chunks) {
      const at = g.local.clone().applyQuaternion(rot).add(anchor)
      const pivot = at.clone().sub(massCentre)
      const rel = spin.clone().cross(pivot).add(velocity)
      if (g.module) g.breakAt = max(1, g.breakAt)
      if (!g.breakAt) {
        this.shatter(g, at, rot, rel, spin, 0)
        continue
      }
      // The first impulse travels up the rigid base. Until connectors
      // yield there is no random kick and the fastened parts cannot
      // collide with each other, even across a seam between two patches.
      rel.y *= 0.672
      rel.x *= 0.893
      const frame = R.RigidBodyDesc.dynamic()
        .setTranslation(at.x, at.y, at.z)
        .setRotation(rot)
        .setLinvel(rel.x, rel.y, rel.z)
        .setAngvel(spin)
        .setLinearDamping(0.074)
        .setAngularDamping(0.221)
      const assembly = (g.body = world.createRigidBody(frame))
      for (const e of g.members) {
        const a = e.local
        const shape = this.shape(e, false).setTranslation(a.x, a.y, a.z).setRotation(e.rotation)
        const c = world.createCollider(shape, assembly)
        this.hits.set(c.handle, e)
        e.collider = c
        e.vertical = rel.y
      }
    }
  }
  shatter(g, centre, rot, velocity, spin, substep) {
    const { world, plan, contact } = this
    for (const e of g.members) {
      const { p, random: r } = e
      const scale = Math.cbrt(p.w * p.h * p.d)
      const radial = e.local.clone().applyQuaternion(rot)
      const at = radial.clone().add(centre)
      const orientation = e.rotation.clone().premultiply(rot)
      const rel = spin.clone().cross(radial).add(velocity)
      const pivot = at.clone().sub(this.centre)
      const d = at.distanceTo(contact)
      const light = max(0.588, min(1.438, 0.122 / scale))
      // Unclipping studs frees stored elastic energy. Nearby light pieces
      // can fly clear, the heavy masonry mostly keeps its angular momentum.
      const strike = (0.77 + 1.116 * r[0]) * Math.exp(-0.238 * d) * (plan.all ? 1.683 : 1.55)
      const kick = strike * light * (plan.all ? 0.916 : 0.963)
      const back = g.struck ? 0.678 : 1
      let x = rel.x * 0.727 + (1.565 * pivot.x + (r[1] - 0.5) * 4.594) * kick
      let z = rel.z * 0.778 + (1.732 * pivot.z + (r[2] - 0.5) * 4.589) * kick
      let y = rel.y * (substep ? 0.811 : 0.533) + kick * (r[3] * 3.434 + 0.383) * back
      // No single thin strip should inherit the rotational energy of
      // its entire support. Soften the high end of the impulse only.
      if (y > 6.36) y = 6.36 + 1.116 * Math.tanh((y - 6.36) / 1.116)
      const speed = Math.hypot(x, y, z)
      if (speed > 13) {
        const damping = (13 + 0.94 * Math.tanh(speed - 13)) / speed
        x *= damping
        y *= damping
        z *= damping
      }
      const twist = 11.2 + min(21, 1.412 / scale)
      const avel = {
        x: spin.x + (r[4] - 0.5) * twist,
        y: spin.y + (r[5] - 0.5) * twist,
        z: spin.z + (r[6] - 0.5) * twist,
      }
      const def = R.RigidBodyDesc.dynamic()
        .setTranslation(at.x, at.y, at.z)
        .setRotation(orientation)
        .setLinvel(x, y, z)
        .setAngvel(avel)
        .setLinearDamping(0.136)
        .setAngularDamping(0.946)
        .setCanSleep(true)
      if (max(p.w, p.h, p.d) > 10 * min(p.h, p.w, p.d)) def.setSoftCcdPrediction(0.035)
      const piece = world.createRigidBody(def)
      const box = this.shape(e, true).setTranslation(0, (p.crown || 0) * 0.036, 0)
      e.collider = world.createCollider(box, piece)
      this.hits.set(e.collider.handle, e)
      e.piece = piece
      e.vertical = y
      e.release = substep
      e.group = null
    }
    this.stats.released += g.members.length
    this.stats.lastBreak = substep / (2 * HZ)
    if (!g.module) this.stats.mainBreak = this.stats.lastBreak
  }
  fracturesAt(n) {
    for (const g of this.chunks) {
      if (!g.body) continue
      const centre = vec().copy(g.body.translation())
      const rot = new Quaternion().copy(g.body.rotation())
      let floor = 0
      if (centre.y < 1.097) {
        for (const e of g.members) {
          temp.copy(e.local).applyQuaternion(rot).add(centre)
          q.copy(e.rotation).premultiply(rot)
          floor = max(floor, reach(e.p, q) + 0.00031 - temp.y)
        }
      }
      if (floor > 0) {
        // Keep the entire patch rigid at substep resolution. Catch
        // pointy corners between rapier's discrete contact events.
        centre.y += floor
        g.struck = true
      }
      if (g.depart && n - g.depart < 11) {
        if (floor) g.body.setTranslation(centre, true)
        g.struck = false
      }
      if (g.module) {
        const speed = g.body.linvel().y
        // The bridge can land on the heap before reaching the boards.
        // Compare vertical velocity across this substep to detect the
        // upward impulse. Ordinary flight always decreases vertical speed.
        if (
          !g.struck &&
          g.depart &&
          n - g.depart > 27 &&
          centre.y < 1.239 &&
          g.vertical < -1.297 &&
          speed - g.vertical > 0.801
        ) {
          g.struck = true
          g.onPile = true
        }
        g.vertical = speed
      }
      if (!g.struck && n < g.breakAt) continue
      const velocity = vec().copy(g.body.linvel())
      const spin = vec().copy(g.body.angvel())
      if (g.module) {
        const marker = this.modules[g.module]
        if (!g.depart) {
          uncouple(g, velocity, spin, this.incident, n, this.plan.all)
          if (floor) g.body.setTranslation(centre, true)
          marker.launch = n / (2 * HZ)
          g.vertical = velocity.y
          continue
        }
        marker.breakup = n / (2 * HZ)
        marker.contact = centre.toArray()
        marker.hard = !!g.struck
        marker.onPile = !!g.onPile
        this.secondaries.push({
          module: g.module,
          x: centre.x,
          y: centre.y,
          z: centre.z,
          count: g.members.length,
          hard: marker.hard,
          onPile: marker.onPile,
        })
      }
      // A light trim strip striking the parquet can spin quickly. Prevent
      // its inertia from being applied a second time to every daughter.
      spin.clampLength(0, 20)
      if (g.struck) this.stats.shocks++
      for (const e of g.members) this.hits.delete(e.collider.handle)
      this.world.removeRigidBody(g.body)
      g.body = null
      this.shatter(g, centre, rot, velocity, spin, n)
    }
  }
  advance() {
    const world = this.world
    this.frame++
    const elapsed = this.split < 0 ? -1 : (this.frame - this.split) / HZ
    const steps = elapsed < 0.688 ? 2 : 1
    world.timestep = 1 / (steps * HZ)
    this.secondaries = []
    let hits = 0,
      force = 0,
      pan = 0
    for (let sub = 0; sub < steps; sub++) {
      world.step(this.queue)
      if (this.body) {
        const clearance = this.groundDistance()
        if (clearance <= 0.006 || this.frame >= 1.8 * HZ) {
          const pos = this.body.translation()
          pos.y += 0.004 - clearance
          this.body.setTranslation(pos, true)
          this.burst()
          break
        }
      }
      if (this.dust) {
        this.queue.drainCollisionEvents((a, b, begin) => {
          if (!begin) return
          const k = a === this.floor ? b : b === this.floor ? a : -1
          const entry = this.hits.get(k)
          if (!entry) return
          if (entry.group) entry.group.struck = true
          const vel = max(0, -(entry.group?.vertical ?? entry.vertical))
          if (vel > 0.47) {
            this.stats.contacts++
            hits++
            if (vel > force) {
              force = vel
              pan = (entry.piece ?? entry.group.body).translation().z
            }
          }
        })
        if (this.stats.released < this.dust.length)
          this.fracturesAt((this.frame - this.split - 1) * 2 + ((sub + 1) * 2) / steps)
      }
    }
    if (this.dust && elapsed > 0) {
      let rest = 0
      for (const e of this.dust) {
        const { piece } = e
        if (!piece) continue
        if (piece.isSleeping()) {
          rest++
          continue
        }
        const vel = piece.linvel()
        // Limit fast rotation of slender rods about their length
        // when they are momentarily wedged between much larger parts.
        const omega = piece.angvel()
        const angular2 = omega.x ** 2 + omega.y ** 2 + omega.z ** 2
        if (angular2 > 3025) {
          const damping = 55 / sqrt(angular2)
          piece.setAngvel({ x: omega.x * damping, y: omega.y * damping, z: omega.z * damping }, false)
        }
        // Snap the rare tiny cap that crossed the floor between two
        // discrete steps. Only restore vertical energy on a moving strike.
        const c = piece.translation()
        if (
          c.x > FENCE.maxX - 0.74 ||
          c.x < FENCE.minX + 0.74 ||
          c.z > FENCE.maxZ - 0.76 ||
          c.z < FENCE.minZ + 0.76
        ) {
          if (!e.guarded) {
            piece.enableCcd(true)
            e.guarded = true
          }
          // The CCD solver can defer a very thin tip's collision by
          // one frame. Resolve any crossing of the inner wall here.
          for (const axis of ['x', 'z']) {
            const x = axis === 'x'
            const a = (x ? FENCE.minX : FENCE.minZ) + (x ? 0.165 : 0.18)
            const b = (x ? FENCE.maxX : FENCE.maxZ) - (x ? 0.165 : 0.18)
            if (c[axis] >= a && c[axis] <= b) continue
            const sign = c[axis] > b ? 1 : -1
            const edge = sign === 1 ? b : a
            const gap = sign * (c[axis] - edge) + e.minHeight
            c[axis] = edge - sign * (e.minHeight + 0.392 * gap)
            if (vel[axis] * sign > 0) vel[axis] *= -0.392
            piece.setTranslation(c, false)
            piece.setLinvel(vel, false)
          }
        }
        if (c.y < e.minHeight - 0.0021) {
          c.y = e.minHeight
          piece.setTranslation(c, false)
          if (vel.y < -0.369) {
            const speed = -vel.y
            vel.y *= -0.428
            piece.setLinvel(vel, false)
            if (speed > force) {
              force = speed
              pan = c.z
            }
            hits++
          }
        }
        e.vertical = vel.y
        const v = vel.x * vel.x + vel.y * vel.y + vel.z * vel.z
        if (v > this.stats.peakSpeed ** 2) this.stats.peakSpeed = sqrt(v)
        if (v < 0.0178 && elapsed > 0.632) {
          if (angular2 < 1.6) {
            if (++e.quiet > 14) {
              piece.sleep()
              rest++
            }
          } else e.quiet = 0
        } else e.quiet = 0
      }
      this.stats.asleep = rest
    }
    this.crackle = { hits, force, pan }
    if (this.secondaries.length) this.crackle.extra = this.secondaries
  }
  snapshot() {
    const count = this.dust?.length ?? 1
    const buf = new Float32Array(count * 7)
    if (this.body) {
      writeBody(buf, 0, this.body.translation(), this.body.rotation())
    } else {
      for (const g of this.chunks)
        if (g.body) {
          const at = g.body.translation()
          const rot = new Quaternion().copy(g.body.rotation())
          for (const e of g.members) {
            temp.copy(e.local).applyQuaternion(rot).add(at)
            q.copy(e.rotation).premultiply(rot)
            writeBody(buf, e.j, temp, q)
          }
        }
      for (const item of this.dust) {
        if (!item.piece) continue
        const p = item.piece.translation(),
          rot = item.piece.rotation()
        if (p.y < -0.01) this.stats.below++
        // A stud cap and the bevel are finer than the collision proxy.
        // Keep the visible rim above the wood even on a face-down plate.
        if (p.y < item.p.w + item.p.h + item.p.d) p.y = max(p.y, reach(item.p, rot) + 0.00031)
        writeBody(buf, item.j, p, rot)
      }
    }
    const impact = this.frame === this.split
    const end = this.done ? { ...this.stats, finished: this.frame / HZ, modules: this.modules } : null
    return {
      n: this.frame,
      buf,
      released: this.stats.released ?? 0,
      crackle: this.crackle ?? null,
      split: this.split,
      end,
      origin: impact ? this.origin : null,
      contact: impact ? this.contact : null,
    }
  }
  // Yield empty slices while refining the epilogue. The fallback can
  // respond to input between slices, just like during the main collision.
  *track() {
    for (;;) {
      const frame = this.snapshot()
      if (frame.end && this.plan.seat) frame.steps = yield* footfalls(this, frame, this.plan.seat)
      yield frame
      if (frame.end) return
      this.advance()
    }
  }
  get done() {
    return this.split >= 0 && (this.frame >= this.split + TAIL * HZ || this.stats.asleep === this.dust.length)
  }
  free() {
    this.queue.free()
    this.world.free()
  }
}
