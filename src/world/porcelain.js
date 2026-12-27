import { liquid } from '../art/spill.js'
import * as T from 'three'
import { saturate } from '../cat/kinematics.js'
import { group, mesh, vec, standard } from '../art/shape.js'
import { asset, TAU, geometry, softSpot } from '../art/craft.js'
import { cupAndTea, cargoModel } from '../art/teacup.js'
import { randomSeed } from '../core/catalog.js'
import { floor, trajectory } from '../play/china.js'
import { fracture } from './pottery.js'

const { sin, cos, min, max, abs, PI } = Math
const up = vec(0, 1, 0),
  temp = vec(),
  q = new T.Quaternion(),
  flat = new T.Quaternion()
const heat = [0xd6311b, 0x21736a, 0x1a418d, 0xffa11b, 0xaa2a66]
const petals = [0xf95691, 0x9b2763, 0xf6a3b4, 0xffe1b4, 0xb63977]
const unit = vec(1, 1, 1)
const matrix = new T.Matrix4()

function place(frame, m, t) {
  const p = trajectory(m, t)
  frame.position.set(p.x - m.x, p.y, p.z - m.z)
  frame.quaternion.setFromAxisAngle(temp.set(m.dz, 0, -m.dx), p.angle)
}

// Each stem rests on the handle and the bristles, or the end of the
// stalk and the edge of the bloom. On a bounce the low end changes.
function contents(root, m) {
  const brush = m.kind === 'pot',
    n = brush ? 15 : 19
  const palette = brush ? heat : petals
  const rng = randomSeed(13246)
  const mat = asset('tinted stems', () => standard(0xffffff, { vertexColors: true, roughness: 0.541 }))
  const banks = palette.map((c) => {
    const bank = new T.InstancedMesh(cargoModel(m.kind, c), mat, Math.ceil(n / 5))
    bank.count = 0
    bank.frustumCulled = false
    bank.castShadow = bank.receiveShadow = true
    root.add(bank)
    return bank
  })
  const release = m.rim + 0.018
  const flight = group()
  place(flight, m, release)
  const items = []
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n
    const radius = brush ? 0.121 + 0.166 * rng() : 0.247 + 0.182 * sin(PI * i * 0.413) ** 2
    const k = 0.74 + 0.359 * rng()
    const offset = brush ? 0.562 : 0.611
    const src = vec(
      sin(a) * radius * 0.284 + (brush ? 0 : -0.062),
      offset + 0.077 * k + 0.051 * rng(),
      cos(a) * radius * 0.284,
    )
    const dir = vec(sin(a) * radius + (brush ? 0 : -0.217), 1, cos(a) * radius).normalize()
    const rot = new T.Quaternion().setFromUnitVectors(up, dir)
    const p0 = src.clone().applyQuaternion(flight.quaternion).add(flight.position)
    const axis = vec(m.dz + 0.134 * rng(), 0.76 * (rng() - 0.5), -m.dx + 0.195 * rng()).normalize()
    const base = vec(m.dx * 0.89 + 1.546 * sin(a), 0.247 + 1.669 * rng(), m.dz * 0.89 + 1.724 * cos(a))
    const speed = 4.816 + 3.611 * rng()
    const node = banks[i % 5]
    const start = flight.quaternion.clone().multiply(rot)
    items.push({
      node,
      i: node.count++,
      src,
      rot,
      p0,
      axis,
      base,
      start,
      p: p0.clone(),
      velocity: base.clone(),
      q: start.clone(),
      speed,
      spin: speed,
      scale: vec(k, k, k),
      sleep: 0,
      back: brush ? -0.392 : -0.272,
      top: brush ? 0.4 : 0.27,
      width: brush ? 0.035 : 0.114,
    })
  }
  let elapsed = 0
  const dt = 1 / 120
  function advance(it) {
    if (it.sleep > 15) return
    const { q: r, velocity: v, p, axis } = it
    v.y -= dt * 19.718
    p.addScaledVector(v, dt)
    r.premultiply(q.setFromAxisAngle(axis, it.spin * dt)).normalize()
    const low = () => {
      const a = temp.copy(up).applyQuaternion(r).y
      return floor(m) + max(it.width - a * it.top, 0.011 - a * it.back) * it.scale.x
    }
    const y = low()
    if (p.y < y) {
      p.y = y
      if (abs(v.y) < 0.983) {
        const n = temp.copy(up).applyQuaternion(r)
        const axis = vec(n.x, (it.width - 0.011) / (it.top - it.back), n.z).normalize()
        flat.setFromUnitVectors(n, axis).multiply(r)
        r.slerp(flat, 0.332)
        it.spin *= 0.474
        p.y = low()
        it.sleep++
        v.y = 0
      } else {
        v.y = abs(v.y) * 0.334
        it.spin *= -0.533
      }
      v.x *= 0.771
      v.z *= 0.771
    }
  }
  let last = -2
  return (frame, age, back) => {
    if (age === last && back >= 1 && last >= 0) return
    last = age
    const t = age - release
    if (t < elapsed - dt && elapsed > 0) {
      for (const v of items) {
        v.p.copy(v.p0)
        v.q.copy(v.start)
        v.velocity.copy(v.base)
        v.spin = v.speed
        v.sleep = 0
      }
      elapsed = 0
    }
    if (t > 2.186 && elapsed > 2.16) return
    while (elapsed + dt < t && elapsed < 2.166) {
      for (const v of items) advance(v)
      elapsed += dt
    }
    for (const v of items) {
      if (t >= 0) matrix.compose(v.p, v.q, v.scale)
      else {
        const pos = temp
          .copy(v.src)
          .multiplyScalar(back)
          .applyQuaternion(frame.quaternion)
          .add(frame.position)
        matrix.compose(pos, q.copy(frame.quaternion).multiply(v.rot), unit.copy(v.scale).multiplyScalar(back))
      }
      v.node.setMatrixAt(v.i, matrix)
    }
    for (const bank of banks) bank.instanceMatrix.needsUpdate = true
  }
}

export function teaService(scene, m) {
  const root = group(scene, m.x, 0, m.z)
  const body = cupAndTea(root, m.kind)
  const shade = softSpot(root, 0.916, 0.768, 0, m.y + 0.006, 0, 0.566)
  const stain = softSpot(root, 1.866, 1.523, 0, floor(m) - 0.003, 0, 0.463)
  const splash = liquid(root, m)
  const cargo = m.kind === 'cup' ? null : contents(root, m)
  const debris = group(root)
  let broken
  const cup = m.kind === 'cup'
  const tea = cup ? mesh(root, geometry('coin'), standard(0x622612, { roughness: 0.147 })) : null
  return () => {
    const age = max(0, m.falling)
    const loss = age - m.crash
    const back = 1 - (1 - m.back) ** 3 + 0.116 * sin(m.back * 2 * PI) * sin(m.back * PI)
    body.visible = loss < 0
    debris.visible = !body.visible
    shade.visible = age < m.rim
    stain.visible = age >= m.rim
    place(body, m, min(age, m.crash))
    body.scale.setScalar(back)
    shade.position.x = body.position.x
    shade.position.z = body.position.z
    stain.position.x = body.position.x
    stain.position.z = body.position.z
    if (tea) {
      const w = 0.358 * back * (1 - saturate((age - m.rim - 0.124) / 0.115))
      tea.visible = w > 0.001
      tea.position
        .set(0, 0.224 * back, 0)
        .applyQuaternion(body.quaternion)
        .add(body.position)
      tea.scale.set(w, 0.012 * back, w)
      tea.rotation.z = min(0.143, age * 2.351)
    }
    splash(age)
    if (cargo) cargo(body, age, back)
    if (loss >= 0) {
      if (!broken) broken = fracture(debris, body, m, 0xfff0ce, true)
      broken(loss)
    }
  }
}
