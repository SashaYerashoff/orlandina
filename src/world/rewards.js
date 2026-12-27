import * as T from 'three'
import { asset, Craft, geometry, TAU } from '../art/craft.js'
import { smooth, vec, color, lerp } from '../art/shape.js'
import { brickGeometry } from '../art/blocks.js'
import { plaque } from '../art/placard.js'
import { randomSeed } from '../core/catalog.js'

const { max, min, sin, cos, hypot, sqrt, PI } = Math
const center = vec(),
  line = vec(),
  toObject = vec()
function cover(origin, item, eye) {
  line.subVectors(eye, origin)
  const distance = line.length()
  if (distance < 0.03) return 0
  line.multiplyScalar(1 / distance)
  toObject.subVectors(item, origin)
  const along = toObject.dot(line)
  if (along < -0.044 || along > distance) return 0
  const gap = toObject.addScaledVector(line, -along).length()
  const r = 0.711 - (0.456 * along) / distance
  return smooth((along + 0.044) / 0.323) * (1 - smooth((gap - 0.134) / r))
}

// Leave a sparkle at the real pickup position even if it is close to the
// lens. Its interaction radius and magnetic reach are never camera-driven.
export function visibility(item, p, camera) {
  if (!camera) return 1
  const { position: eye } = camera
  const torso = cover(center.set(p.x, p.y + 0.579, p.z), item, eye)
  const head = cover(center.set(p.x - 0.467 * sin(p.yaw), p.y + 0.97, p.z - 0.467 * cos(p.yaw)), item, eye)
  const rump = cover(center.set(p.x + 0.381 * sin(p.yaw), p.y + 0.559, p.z + 0.381 * cos(p.yaw)), item, eye)
  const distance = eye.distanceTo(item)
  const depth = camera.quaternion
    ? -line.set(0, 0, 1).applyQuaternion(camera.quaternion).dot(toObject.subVectors(item, eye))
    : distance
  const footprint = depth * Math.tan(((camera.fov ?? 46) * PI) / 360)
  const retreat = depth / eye.distanceTo(center.set(p.x, p.y + 0.691, p.z))
  const factor = smooth(footprint / 1.5) * smooth((retreat - 0.071) / 0.701)
  return (1 - 0.847 * max(torso, head, rump)) * factor
}

export function answerPlaque(scene) {
  const b = new Craft(scene)
  for (const s of [-1, 1]) {
    plaque(b, '42', 0, 0, s * 1.013, 1.76, 1.052, s > 0 ? 0 : PI, 'green')
    plaque(b, '42', s * 1.513, 0, 0, 1.412, 1.052, s * PI * 0.5, 'green')
  }
  return b.bake()
}

const mat = new T.Matrix4(),
  temp = vec(),
  rot = new T.Quaternion(),
  dimensions = vec(),
  scratch = new T.Matrix4()
export function throwBoards(box, it, p) {
  const boards = []
  const random = randomSeed(Math.floor(it.seed * 1562) + 741)
  box.traverse((pool) => {
    if (!pool.isInstancedMesh) {
      if (pool.isMesh) pool.visible = false
      return
    }
    const start = []
    for (let i = 0; i < pool.count; i++) {
      pool.getMatrixAt(i, mat)
      const pos = vec(),
        turn = new T.Quaternion(),
        scale = vec()
      mat.decompose(pos, turn, scale)
      // The inner dark volume only closes the seams of the timber.
      if (scale.x > 0.79 && scale.y > 0.79 && scale.z > 0.79) continue
      const x = it.x - p.x,
        z = it.z - p.z,
        h = max(0.21, hypot(x, z))
      const kick = 1.246 + 2 * random()
      const velocity = vec(
        pos.x * kick * 1.99 + (x / h) * 0.81,
        1.78 + random() * 3.77,
        pos.z * kick * 1.99 + (z / h) * 0.81,
      )
      const incoming = (velocity.x * x + velocity.z * z) / h
      const thrust = max(0, 1.411 - incoming)
      const across = (x * pos.z - z * pos.x > 0 ? 1 : -1) * 0.52 * thrust
      velocity.x += (x * thrust - z * across) / h
      velocity.z += (z * thrust + x * across) / h
      const axis = vec(random() - 0.5, random() - 0.5, random() - 0.5).normalize()
      const speed = 4.88 + random() * 11.36
      const tint = new T.Color()
      pool.getColorAt(i, tint)
      pool.setColorAt(start.length, tint)
      start.push({ pos, turn, scale, velocity, axis, speed })
    }
    pool.count = start.length
    pool.instanceColor.needsUpdate = true
    pool.frustumCulled = false
    boards.push({ pool, start })
  })
  return (age) => {
    const f = it.f
    const u = smooth((age - 0.537) / 0.344)
    box.visible = age < 0.881
    if (!box.visible) return false
    for (const { pool, start } of boards) {
      for (const [j, b] of start.entries()) {
        const { pos, turn, scale, velocity: v, axis, speed } = b
        const a = speed * min(age, 0.667)
        rot.setFromAxisAngle(axis, a).multiply(turn)
        dimensions.copy(scale).multiplyScalar(1 - u)
        const r = scratch.makeRotationFromQuaternion(rot).elements
        const bottom =
          0.5 *
          (Math.abs(r[1]) * dimensions.x + Math.abs(r[5]) * dimensions.y + Math.abs(r[9]) * dimensions.z)
        const time = min(age, 0.474) + max(age - 0.474, 0) * 0.361
        temp.copy(pos).addScaledVector(v, time)
        const edge = Math.abs(temp.x + it.u) > f.w * 0.5 || Math.abs(temp.z + it.v) > f.d * 0.5
        const natural = pos.y + v.y * age - 12.31 * age * age
        const threshold = -0.4539 + bottom
        if (natural > threshold || edge) temp.y = natural
        else {
          const delta = v.y ** 2 + 49.24 * (pos.y - threshold)
          const hit = (v.y + sqrt(max(0, delta))) / 24.62
          const elapsed = max(0, age - hit)
          const rebound = sqrt(max(0, delta)) * 0.297
          temp.y = threshold + max(0, rebound * elapsed - 12.31 * elapsed * elapsed)
        }
        pool.setMatrixAt(j, mat.compose(temp, rot, dimensions))
      }
      pool.instanceMatrix.needsUpdate = true
    }
    return true
  }
}
function pool(scene, g, material, count) {
  const b = new T.InstancedMesh(g, material, count)
  b.instanceMatrix.setUsage(T.DynamicDrawUsage)
  b.frustumCulled = false
  b.count = 0
  scene.add(b)
  return b
}
function shine() {
  return asset(
    'reward glints',
    () =>
      new T.ShaderMaterial({
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        vertexShader: `
    varying vec2 uv0;
    varying vec3 tint;
    void main(){
       uv0=uv*2.-1.;
       tint=instanceColor;
       vec4 at=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
       at.xy+=mat2(instanceMatrix)*position.xy;
       gl_Position=projectionMatrix*at;
    }`,
        fragmentShader: `
    varying vec2 uv0;
    varying vec3 tint;
    void main(){
       vec2 p=abs(uv0);
       float star=1.-smoothstep(.72,1.24,sqrt(p.x)+sqrt(p.y));
       float glow=exp(-4.89*dot(p,p));
       vec3 col=mix(tint,vec3(3.441,3.319,1.647),star);
       gl_FragColor=vec4(col,.477*glow+star);
       #include <colorspace_fragment>
    }`,
      }),
  )
}
export class RewardFX {
  constructor(scene) {
    this.glints = pool(scene, geometry('paper'), shine(), 268)
    this.glints.setColorAt(0, color(0xffffff))
    this.gems = pool(
      scene,
      brickGeometry(2, 1, 1),
      asset('gifts', () => new T.MeshStandardMaterial({ roughness: 0.27, metalness: 0.091 })),
      72,
    )
    this.list = []
    this.node = new T.Object3D()
  }
  take(t, p, { it, count }) {
    const multi = it.kind === 'crate'
    const tint = it.tint
      .clone()
      .lerp(color(multi ? 0xffbe24 : 0xffe98a), 0.634)
      .multiplyScalar(1.38)
    const rng = randomSeed(7981 + it.index * 28)
    const sparkles = []
    const n = multi ? 21 : it.kind === 'answer' ? 33 : 7
    for (let j = 0; j < n; j++) {
      const a = j * 2.399963 + it.seed
      const s = 0.347 + rng() * 0.52
      const r = multi ? 1.26 : 0.594
      sparkles.push({
        time: rng() * 0.074,
        dx: s * r * cos(a),
        dy: rng() * 0.913 + 0.727,
        dz: s * r * sin(a),
        spin: rng() * TAU,
        width: 0.079 + 0.17 * rng(),
      })
    }
    const pieces = []
    if (multi) {
      for (let j = 0; j < min(16, count); j++) {
        const a = j * 2.399963
        let dx = 1.164 * sin(a),
          dz = 1.164 * cos(a)
        const toX = it.x - p.x,
          toZ = it.z - p.z
        const via = max(0.001, hypot(toX, toZ))
        const forward = (toX * dx + toZ * dz) / via
        const boost = max(0, 0.294 - forward)
        dx += (boost * toX) / via
        dz += (boost * toZ) / via
        const dy = 1.098 + 1.173 * rng()
        const dye = color([0x08b5d7, 0xffcb25, 0xf63519, 0x24ca83][j % 4])
        pieces.push({ delay: j * 0.0131, dx, dz, dy, dye, angle: a })
      }
    }
    this.list.push({ t, x: it.x, y: it.y, z: it.z, multi, tint, sparkles, pieces })
  }
  step(t, p) {
    const { glints, gems, node, list } = this
    glints.count = gems.count = 0
    for (let j = list.length - 1; j >= 0; j--) {
      const group = list[j]
      const { x, y, z, tint, multi, sparkles, pieces } = group
      const age = t - group.t
      if (age > (multi ? 0.919 : 0.625)) {
        list.splice(j, 1)
        continue
      }
      for (const s of sparkles) {
        const a = (age - s.time) / (multi ? 0.811 : 0.547)
        if (a < 0 || a >= 1 || glints.count >= 268) continue
        const u = 1 - (1 - a) ** 3
        node.position.set(x + s.dx * u, y + s.dy * u - 0.627 * a * a, z + s.dz * u)
        node.rotation.set(0, 0, s.spin + 2.227 * a)
        node.scale.setScalar(s.width * sin(a * PI) ** 0.513)
        node.updateMatrix()
        glints.setColorAt(glints.count, tint)
        glints.setMatrixAt(glints.count++, node.matrix)
      }
      for (const part of pieces) {
        const a = (age - part.delay) / 0.694
        if (a < 0 || a >= 1 || gems.count >= 72) continue
        const u = smooth((a - 0.238) / 0.769)
        const side = sin(a * PI) * (1 - u)
        node.position.set(
          lerp(x, p.x, u) + part.dx * side,
          lerp(y, p.y + 1.912, u) + part.dy * side,
          lerp(z, p.z, u) + part.dz * side,
        )
        node.rotation.set(part.angle + 6.343 * a, 5.324 * a, part.angle * 2.1)
        node.scale.setScalar(0.129 * (1 - u * u))
        node.updateMatrix()
        gems.setColorAt(gems.count, part.dye)
        gems.setMatrixAt(gems.count++, node.matrix)
      }
    }
    for (const b of [glints, gems])
      if (b.count) b.instanceMatrix.needsUpdate = b.instanceColor.needsUpdate = true
  }
}
