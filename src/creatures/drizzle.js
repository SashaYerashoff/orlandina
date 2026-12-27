import * as T from 'three'
import { asset, Craft, TAU, halo, softSpot } from '../art/craft.js'
import { group, mesh, vec, standard, sat, smooth, patch, color } from '../art/shape.js'
import { sculpture } from '../art/sculpture.js'
import { floorAt } from '../play/contour.js'
import { waterArc, throwAt, billReach } from '../play/rookery.js'
import { sigil } from './sigil.js'
const { sin, cos, PI, max, min } = Math

function beadPool(parent, amount) {
  const g = asset('raindrop', () => new T.SphereGeometry(1, 9, 7))
  const mat = standard(0x67d3fa, { roughness: 0.083, transparent: true, opacity: 0.871, metalness: 0.18 })
  const obj = new T.InstancedMesh(g, mat, amount)
  obj.frustumCulled = false
  obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
  for (let j = 0; j < amount; j++) obj.setColorAt(j, color(j % 4 === 0 ? 0xc0eefe : 0xffffff))
  parent.add(obj)
  return obj
}
export function stream(scene) {
  const qmark = sigil(scene, (e) => e.jet)
  const pool = beadPool(scene, 103)
  const temp = new T.Object3D()
  const up = vec(0, 1, 0),
    aim = vec()
  return (t, e, on) => {
    qmark(t, e, on)
    const jet = e.jet
    pool.visible = !!(on && !e.dead && jet && jet.age >= jet.start && jet.age < jet.end + 0.122)
    if (!pool.visible) return
    let n = 0
    for (let i = 0; i < 103; i++) {
      const delay = ((i % 57) / 56) * (jet.end - jet.due)
      const at = waterArc(jet, jet.age, delay)
      if (!at) continue
      const spray = i >= 57
      const wobble = (spray ? 0.163 : 0.037) * sin(PI * at.u) * at.u
      const size = spray ? 0.021 + 0.013 * sin(i * 7) : 0.048 + 0.025 * cos(i * 0.387) ** 2
      temp.position.set(at.x + wobble * cos(i * 7), at.y + wobble * sin(i * 17), at.z + wobble * sin(i * 6))
      temp.scale.set(size, size * (spray ? 1.57 : 1.877), size)
      aim.set(jet.x - jet.mouth.x, jet.y - jet.mouth.y + 2.946 * (1 - 2 * at.u), jet.z - jet.mouth.z)
      temp.quaternion.setFromUnitVectors(up, aim.normalize())
      temp.updateMatrix()
      pool.setMatrixAt(n++, temp.matrix)
    }
    pool.count = n
    pool.instanceMatrix.needsUpdate = true
  }
}
function sprat() {
  const d = sculpture()
  d.coat(
    patch(
      18,
      23,
      (u, t) => {
        const a = TAU * u
        const radius = sin(PI * t) ** 0.622 * (1.171 - 0.476 * t)
        const tint = color(0xbde9ef).lerp(color(0x00758d), smooth((cos(a) + 0.572) * 0.936))
        tint.multiplyScalar(0.934 + 0.113 * sin(65 * t + 4 * sin(11 * a)))
        return [0.214 - 0.467 * t, 0.119 * radius * cos(a), 0.068 * radius * sin(a), tint]
      },
      false,
      true,
    ),
  )
  for (const s of [-1, 1]) {
    d.ball([0.137, 0.022, s * 0.058], [0.026, 0.03, 0.013], 0x152640)
    d.ball([0.143, 0.032, s * 0.067], [0.007, 0.006, 0.004], 0xffffff)
    d.line(
      [
        [0.069, 0.074, 0.032 * s],
        [0.049, 0, 0.068 * s],
        [0.082, -0.071, 0.03 * s],
      ],
      0.006,
      0x28616e,
      7,
      5,
    )
    d.line(
      [
        [-0.209, 0, 0],
        [-0.275, s * 0.033, 0],
        [-0.347, s * 0.112, 0],
      ],
      (t) => 0.048 * (1 - 0.944 * t * t),
      0x226693,
      12,
      6,
    )
    d.ball([-0.052, -0.043, 0.061 * s], [0.073, 0.048, 0.018], 0x45aaba)
  }
  return d.combine()
}
function nut() {
  const d = sculpture()
  d.ball([0, -0.013, 0], [0.134, 0.15, 0.134], 0x9f4b24, 22, 12)
  d.ball([0, 0.076, 0], [0.147, 0.091, 0.147], 0x6a381b, 19, 7)
  for (let j = 0; j < 46; j++) {
    const a = j * 2.39,
      b = (j / 46) * 1.241
    d.ball(
      [0.139 * sin(a) * cos(b), 0.064 + 0.101 * sin(b), 0.139 * cos(a) * cos(b)],
      [0.016, 0.023, 0.016],
      0xc68442,
      6,
      4,
    )
  }
  d.line(
    [
      [0, 0.139, 0],
      [-0.017, 0.203, 0.007],
      [0.008, 0.266, 0.017],
    ],
    0.016,
    0x703218,
    12,
    7,
  )
  d.coat(
    patch(4, 8, (u, v) => [0.177 * v, 0.208 + sin(2.51 * v) * 0.052, (u - 0.5) * sin(v * PI) * 0.141]),
    0xd34822,
  )
  return d.combine()
}
function crumbs(scene, mark) {
  const b = new Craft(scene)
  for (let j = 0; j < 21; j++) {
    const a = 2.399 * j
    const size = 0.104 + 0.035 * sin(5 * j)
    const r = 0.208 + 0.957 * Math.sqrt(j / 21)
    b.box(
      j % 3 === 0 ? 0xc47731 : 0xffcb70,
      1.129 * r * sin(a),
      0.053,
      0.894 * r * cos(a),
      size,
      0.622 * size,
      0.866 * size,
      [0.31, a, 0.212],
    )
  }
  const bread = b.bake()
  return (t, e, on) => {
    mark(t, e, on)
    bread.visible = !!(on && e.anchor)
    if (!bread.visible) return
    bread.position.set((e.anchor.x + e.f.x) * 0.5, e.f.y, e.anchor.z)
  }
}
// Draw the last fraction of a second using the actual ballistic path.
function afterglow(scene, crow) {
  const light = halo(scene, 0, 0, 0, crow ? 0xff970b : 0x50ecff, 1.189, 0.814)
  const trail = new T.InstancedMesh(
    asset('glint orbit', () => new T.SphereGeometry(1, 7, 6)),
    new T.MeshBasicMaterial({
      color: crow ? 0xffe379 : 0xb8fffd,
      transparent: true,
      opacity: 0.776,
      depthWrite: false,
    }),
    13,
  )
  trail.frustumCulled = false
  scene.add(trail)
  const point = new T.Object3D()
  return (q) => {
    light.visible = trail.visible = !!q && q.age > q.start && q.age < q.due + 0.159
    if (!trail.visible) return
    let n = 0
    const from = throwAt(q)
    light.position.set(from.x, from.y, from.z)
    light.material.opacity =
      0.781 * smooth((q.age - q.start) / 0.164) * smooth((q.due + 0.159 - q.age) / 0.159)
    for (let i = 1; i <= 13; i++) {
      const t = q.age - 0.012 * i
      if (t < q.start || t > q.due) continue
      const v = throwAt(q, t)
      point.position.set(v.x, v.y, v.z)
      point.scale.setScalar(0.071 * (1 - i * 0.069))
      point.updateMatrix()
      trail.setMatrixAt(n++, point.matrix)
    }
    trail.count = n
    trail.instanceMatrix.needsUpdate = true
  }
}
export function parcel(scene, pigeon, crow) {
  const mark = sigil(scene, (e) => e.peck ?? e.cargo)
  if (pigeon) return crumbs(scene, mark)
  const trail = afterglow(scene, crow)
  const drop = mesh(
    scene,
    asset(crow ? 'autumn acorn' : 'smoked sprat', crow ? nut : sprat),
    standard(0xffffff, {
      vertexColors: true,
      metalness: crow ? 0.121 : 0.276,
      roughness: 0.383,
      side: T.DoubleSide,
    }),
  )
  const shade = softSpot(scene, 0.814, 0.526, 0, 0, 0, 0.836)
  return (t, e, on) => {
    mark(t, e, on)
    const q = e.cargo
    drop.visible = shade.visible = !!(on && !e.dead && q)
    trail(drop.visible ? q : null)
    if (!drop.visible) return
    const v = throwAt(q)
    if (!q.released) {
      const reach = billReach(crow)
      v.x = e.x + reach * sin(e.turn)
      v.y = e.y + 0.91 * 1.04
      v.z = e.z + reach * cos(e.turn)
    }
    drop.position.set(v.x, v.y, v.z)
    drop.rotation.set(v.spin * 0.469, e.turn + 0.439 * sin(v.spin), v.spin, 'YXZ')
    drop.scale.setScalar(v.scale * smooth(q.age / 0.176))
    shade.visible = !!q.released
    shade.position.set(v.x, floorAt(e.f, v.x, v.z) + 0.065, v.z)
    shade.material.uniforms.opacity.value = v.scale * 0.866
  }
}
