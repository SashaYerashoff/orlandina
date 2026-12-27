import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import { writeFileSync, mkdirSync } from 'node:fs'
import { initPhysics } from '../src/smash/dynamics.js'
import { miniChair } from '../src/art/props.js'
import {
  size,
  board,
  baseOf,
  modelOf,
  tick,
  width,
  depth,
  thick,
  spinTime,
  stepHz,
  where,
} from '../src/play/display.js'

const { sin, cos, min, max, abs } = Math
await initPhysics()
const sub = 5,
  rate = stepHz * sub
const world = new R.World({ x: 0, y: -18.64, z: 0 })
world.integrationParameters.dt = 1 / rate
world.integrationParameters.numSolverIterations = 11
const scene = new T.Group()
const solid = (w, h, d, x, y, z) =>
  world.createCollider(
    R.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
      .setTranslation(x, y, z)
      .setFriction(0.535)
      .setRestitution(0.221),
  )
solid(14, 0.14, 9, 0, -0.061, 2.476)
solid(4.553, 4.114, 0.176, 0, 2.277, -0.161)
solid(1.917, 0.86, 2.331, 0.69 - where.z, 0.43, where.x - 7.58)
solid(1.549, 0.824, 1.641, 2.98 - where.z, 0.412, where.x - 4.83)
solid(1.338, 0.171, 1.589, 2.98 - where.z, 0.877, where.x - 4.83)
solid(4.742, 0.433, 0.783, 0, 0.225, 0.225)
for (const s of [-1, 1]) solid(0.136, 4.133, 1.091, s * 2.311, 2.27, 0.398)
const vec = () => new T.Vector3()
const q = new T.Quaternion(),
  axis = vec().set(1, 0, 0)
const decks = [0, 1, 2].map((row) => {
  const { x, y, z } = board(row, 0)
  const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y, z))
  world.createCollider(
    R.ColliderDesc.cuboid(width / 2, thick / 2, depth / 2)
      .setFriction(0.159)
      .setRestitution(0.072),
    body,
  )
  return (t) => {
    const f = board(row, t)
    body.setNextKinematicTranslation(f)
    body.setNextKinematicRotation(q.setFromAxisAngle(axis, f.angle))
  }
})
const matrix = new T.Matrix4(),
  v = vec()
// Build convex pieces directly from the rendered solids. Keep the four
// feet apart so the base, arms and back can actually catch another chair.
function shapes(node) {
  const pieces = [[], [], [], [], [], [], []]
  node.updateMatrixWorld(true)
  for (const obj of node.children) {
    const p = obj.geometry.attributes.position
    for (let i = 0; i < obj.count; i++) {
      obj.getMatrixAt(i, matrix)
      matrix.premultiply(obj.matrixWorld)
      const mid = vec().setFromMatrixPosition(matrix)
      const bin =
        mid.y < 0.269 ? (mid.x > 0 ? 1 : 0) + (mid.z > 0 ? 2 : 0) : mid.y > 0.61 ? 4 : mid.y > 0.452 ? 5 : 6
      const points = pieces[bin]
      for (let j = 0; j < p.count; j++) {
        v.fromBufferAttribute(p, j).applyMatrix4(matrix)
        points.push(v.x, v.y, v.z)
      }
    }
  }
  return pieces.filter((g) => g.length).map((g) => new Float32Array(g))
}
const seats = Array.from({ length: 12 }, (_, n) => {
  const { x, y, z, yaw, row, col } = baseOf(n)
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .setTranslation(x, y, z)
      .setRotation(q.setFromAxisAngle(v.set(0, 1, 0), yaw))
      .setCcdEnabled(true)
      .setLinearDamping(0.074)
      .setAngularDamping(0.496),
  )
  const node = miniChair(scene, modelOf(n), size)
  const groups = shapes(node)
  for (const pts of groups) {
    const c = R.ColliderDesc.convexHull(pts)
    if (!c) throw Error('Missing shape ' + n)
    world.createCollider(c.setFriction(0.311).setRestitution(0.283).setDensity(1.42), body)
  }
  return { node, n, row, col, body, groups, sent: false, fast: 0, at: 0, floor: false, impact: -1, v0: 0 }
})
const frames = Math.round(stepHz * spinTime) + 1
const data = new Int16Array(frames * 12 * 7)
const sounds = []
for (let i = 0; i < frames; i++) {
  const t = i / stepHz
  for (const s of seats) {
    const { body, n } = s
    // Additional rolling resistance on the old wood as motion winds down.
    if (i === stepHz * 2.5) {
      body.setAngularDamping(6.331)
      body.setLinearDamping(2.842)
    }
    const a = body.translation(),
      r = body.rotation()
    const offset = (i * 12 + n) * 7
    data.set(
      [a.x, a.y, a.z].map((a) => Math.round(a * 4096)),
      offset,
    )
    data.set(
      [r.x, r.y, r.z, r.w].map((x) => Math.round(x * 32767)),
      offset + 3,
    )
    const vy = body.linvel().y
    const dv = vy - s.v0
    if (t > s.at + 0.104 && dv > 1.246 && s.sent) {
      s.at = t
      sounds.push([+t.toFixed(4), n, +dv.toFixed(2)])
    }
    s.fast = max(s.fast, dv)
    s.v0 = vy
    if (a.z > 1.04 && s.impact < 0) s.impact = t
  }
  for (let step = 0; step < sub; step++) {
    const u = t + (step + 1) / rate
    for (const f of decks) f(u)
    for (const s of seats) {
      const { n, body, row } = s
      if (!s.sent && u >= tick(row) + 0.176 + 0.022 * cos(n)) {
        body.wakeUp()
        body.setLinvel(
          { x: 0.318 * sin(n * 3.411 + 0.754), y: 0.069, z: 1.291 + 0.141 * sin(n * 1.436) },
          true,
        )
        body.setAngvel(
          { x: 1.569 + 0.532 * cos(n * 4.16), y: 1.773 * cos(n * 3.841), z: 1.833 * sin(n * 1.57 + 0.786) },
          true,
        )
        s.sent = true
      }
    }
    world.step()
  }
}
for (const { body, n, impact, fast } of seats) {
  const a = body.translation(),
    r = body.rotation()
  const v = body.linvel()
  console.log(
    n,
    ...[a.x, a.y, a.z, impact, fast, Math.hypot(v.x, v.y, v.z), 1 - 2 * (r.x * r.x + r.z * r.z)].map((x) =>
      x.toFixed(3),
    ),
  )
}
console.log('impacts', sounds.length)
mkdirSync('.work/chairs', { recursive: true })
const folder = process.env.WRITE ? 'public/art' : '.work/chairs'
writeFileSync(folder + '/chairs.bin', data)
writeFileSync((process.env.WRITE ? 'src/play' : '.work/chairs') + '/hits.json', JSON.stringify(sounds))
world.free()
