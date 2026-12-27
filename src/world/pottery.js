import * as T from 'three'
import { color, group, mesh, vec } from '../art/shape.js'
import { TAU, Craft, softSpot } from '../art/craft.js'
import { amphora } from '../art/nileBank.js'
import { gold, enamel, lapis } from '../art/temple.js'
import { randomSeed } from '../core/catalog.js'
import { tipPose, profile as amphoraProfile } from '../play/earthenware.js'

const { cos, sin, abs } = Math
const step = 1 / 120
const axis = vec(),
  up = vec(0, 1, 0),
  temp = vec(),
  rot = new T.Quaternion(),
  flat = new T.Quaternion(),
  pole = vec()

function angleAt(m, age, frame) {
  const pose = tipPose(m, age)
  const { dx, dz } = m.toss
  frame.position.set(pose.x, pose.y, pose.z)
  frame.quaternion.setFromAxisAngle(axis.set(dz, 0, -dx), pose.angle)
}

// Split along the lathe profile with irregular vertical seams. Neighbouring
// shards use the same cuts. Their interior and fracture edges show bare clay.
export function fracture(parent, frame, m, dye, porcelain = false) {
  const profile = porcelain ? m.profile : amphoraProfile
  const thick = porcelain ? 0.016 : 0.032
  const rng = randomSeed(13421 + m.f.index * 91 + m.side)
  const angle = porcelain ? m : m.toss
  const positions = [],
    tints = [],
    index = [],
    shards = []
  const k = porcelain ? 7 : 9
  const cuts = profile.map(() => Array.from({ length: k }, (_, i) => ((i + rng() * 0.389) * TAU) / k))
  const rows = porcelain
    ? m.kind === 'cup'
      ? [0, 1, 2, 3, 4, 5]
      : [0, 2, 3, 4, 5, 7, 8]
    : [0, 2, 3, 4, 5, 7, 9, 11]
  const scale = m.size ?? 1
  const place = (r, h, phi) => vec(r * sin(phi), h, r * cos(phi)).multiplyScalar(scale)
  function vertex(p, c) {
    positions.push(...p.toArray())
    tints.push(...color(c).toArray())
  }
  for (let layer = 0; layer < rows.length - 1; layer++) {
    const first = rows[layer],
      last = rows[layer + 1]
    for (let i = 0; i < k; i++) {
      const start = positions.length / 3
      const side = 4 * (last - first + 1)
      const coat = porcelain
        ? layer === rows.length - 2
          ? 0xd18c2d
          : layer === 1
            ? 0x29498b
            : dye
        : layer === 1 || layer === 3 || layer === 6
          ? gold
          : dye
      for (let inside = 0; inside < 2; inside++) {
        for (let row = first; row <= last; row++) {
          const [r, h] = profile[row]
          const a = cuts[row][i],
            b = cuts[row][(i + 1) % k] + (i === k - 1 ? TAU : 0)
          for (let j = 0; j < 4; j++) {
            const v = positions.length / 3
            const phi = a + ((b - a) * j) / 3
            vertex(
              place(Math.max(0.001, r - inside * thick), h, phi),
              inside ? (porcelain ? 0xfef1de : 0xd99361) : j === 1 && layer === 2 ? 0x127c90 : coat,
            )
            if (j < 3 && row < last) {
              if (inside) index.push(v, v + 4, v + 1, v + 5, v + 1, v + 4)
              else index.push(v, v + 1, v + 4, v + 5, v + 4, v + 1)
            }
          }
        }
      }
      const rim = (a, b) => index.push(a, b, a + side, b + side, a + side, b)
      for (let j = 0; j < 3; j++) {
        rim(start + j + 1, start + j)
        rim(start + side - 4 + j, start + side - 3 + j)
      }
      for (let row = 0; row < last - first; row++) {
        const begin = start + 4 * row
        rim(begin, begin + 4)
        rim(begin + 7, begin + 3)
      }
      const end = positions.length / 3
      const p = vec(),
        v = vec()
      for (let j = start; j < end; j++) p.add(v.fromArray(positions, j * 3))
      p.divideScalar(end - start)
      const normal = vec(p.x, 0.17 * (rng() - 0.5), p.z).normalize()
      for (let j = start; j < end; j++)
        v.fromArray(positions, j * 3)
          .sub(p)
          .toArray(positions, j * 3)
      p.applyQuaternion(frame.quaternion).add(frame.position)
      const velocity = p.clone().addScaledVector(vec(angle.dx, 0, angle.dz), -0.661)
      velocity.multiplyScalar(1.261 + rng() * 1.895)
      velocity.x += 2.422 * (rng() - 0.5)
      velocity.z += 2.422 * (rng() - 0.5)
      velocity.y = 0.179 + rng() ** 1.5 * 4.77
      if (porcelain) {
        const speed = rng() * 0.91 - 0.321
        velocity.x = (p.x - frame.position.x) * 3.21 + 2.99 * (rng() - 0.5) + angle.dx * speed
        velocity.z = (p.z - frame.position.z) * 3.21 + 2.99 * (rng() - 0.5) + angle.dz * speed
        velocity.y = 0.121 + rng() ** 1.126 * 2.881
      }
      const spin = vec(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize()
      shards.push({
        start,
        end,
        p,
        normal,
        velocity,
        q: frame.quaternion.clone(),
        spin,
        speed: 5.891 + 13.82 * rng(),
        sleep: false,
        settle: 0,
      })
    }
  }
  const g = new T.BufferGeometry()
  const vertices = new Float32Array(positions)
  const xyz = new T.BufferAttribute(vertices, 3)
  xyz.setUsage(T.DynamicDrawUsage)
  g.setIndex(index)
  g.setAttribute('position', xyz)
  g.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  const shape = mesh(
    parent,
    g,
    new T.MeshStandardMaterial({ roughness: 0.348, side: T.DoubleSide, vertexColors: true }),
  )
  shape.frustumCulled = false
  shape.renderOrder = 3
  let elapsed = 0
  const starts = porcelain
    ? shards.map((s) => ({ p: s.p.clone(), q: s.q.clone(), velocity: s.velocity.clone(), speed: s.speed }))
    : null

  function advance(s) {
    const { p, velocity, q, spin } = s
    if (s.sleep) return
    velocity.y -= step * 19.881
    p.addScaledVector(velocity, step)
    q.premultiply(rot.setFromAxisAngle(spin, step * s.speed)).normalize()
    if (p.y < -4.712) {
      s.sleep = true
      return
    }
    if (porcelain) {
      // The side of the chest catches inward-moving fragments.
      const gap = p.x * m.dx + p.z * m.dz - m.edge
      if (gap < 0.071 && p.y < m.y + 0.047) {
        const force = Math.min(0, velocity.x * m.dx + velocity.z * m.dz)
        p.x += m.dx * (0.071 - gap)
        p.z += m.dz * (0.071 - gap)
        velocity.x -= 1.359 * m.dx * force
        velocity.z -= 1.359 * m.dz * force
      }
      if (p.y > 0.218) return
    } else if (p.y > 0.636 || abs(p.x + m.u) > m.f.w * 0.5 || abs(p.z + m.v) > m.f.d * 0.5) return
    const floor = () => {
      let h = 0
      for (let j = s.start; j < s.end; j++)
        h = Math.min(h, temp.fromArray(positions, j * 3).applyQuaternion(q).y)
      return (porcelain ? (m.kind === 'pot' ? 0.018 : 0.023) : 0.007) - h
    }
    const height = floor()
    if (p.y > height || velocity.y > 0) return
    p.y = height
    if (abs(velocity.y) < 1.213) {
      // At low energy a curved shard rolls onto its convex or concave
      // side. Re-evaluate the exact lowest vertex as it comes to rest.
      const n = temp.copy(s.normal).applyQuaternion(q)
      pole.copy(up).multiplyScalar(n.y < 0 ? -1 : 1)
      flat.setFromUnitVectors(n, pole)
      flat.multiply(q)
      q.slerp(flat, 0.329)
      p.y = floor()
      s.speed *= 0.586
      velocity.y = 0
      s.settle++
      if (s.settle > 13) s.sleep = true
    } else {
      velocity.y *= -0.386
      s.speed *= 0.739
    }
    velocity.x *= 0.712
    velocity.z *= 0.712
  }
  return (age) => {
    const time = Math.max(0, age)
    if (porcelain) {
      if (elapsed > time + step) {
        elapsed = 0
        for (const [j, s] of shards.entries()) {
          const a = starts[j]
          s.p.copy(a.p)
          s.q.copy(a.q)
          s.velocity.copy(a.velocity)
          s.speed = a.speed
          s.sleep = false
          s.settle = 0
        }
      } else if (elapsed > 2.25 && time > 2.25) return
    }
    while (elapsed + step <= time && elapsed < 2.26) {
      for (const shard of shards) advance(shard)
      elapsed += step
    }
    const fade = porcelain ? 1 : Math.min(1, Math.max(0, (4.1 - time) * 1.98))
    for (const shard of shards) {
      for (let j = shard.start; j < shard.end; j++) {
        temp
          .fromArray(positions, j * 3)
          .multiplyScalar(fade)
          .applyQuaternion(shard.q)
          .add(shard.p)
          .toArray(vertices, j * 3)
      }
    }
    xyz.needsUpdate = true
    g.computeVertexNormals()
  }
}
export function breakableJug(parent, m) {
  const root = group(parent, m.x, m.y + 0.002, m.z)
  const frame = new Craft(root)
  const dye = m.side < 0 ? enamel : lapis
  amphora(frame, 0, 0, 0, m.size, 0, dye)
  frame.bake()
  frame.node.renderOrder = 3
  const shadow = softSpot(root, 1.43, 1.49, 0, 0.014, 0, 0.571)
  let broken
  return (t, p) => {
    const tip = m.toss
    const age = tip ? t - tip.at : 0
    root.visible = m.z < p.z + 4.718 && m.z > p.z - 34 && age < 4.631
    if (!root.visible || !tip) return
    const loss = age - tip.duration
    frame.node.visible = loss < 0
    shadow.visible = loss < 0
    if (loss < 0) {
      angleAt(m, age, frame.node)
      shadow.position.set(frame.node.position.x, 0.014, frame.node.position.z)
    } else {
      if (!broken) {
        angleAt(m, tip.duration, frame.node)
        broken = fracture(root, frame.node, m, dye)
      }
      broken(loss)
    }
  }
}
