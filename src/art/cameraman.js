import * as T from 'three'
const { abs, sin, cos, min, max, tan, PI } = Math

function headSamples(face) {
  const f = face.node
  const probes = []
  for (const x of [0, 0.284, -0.284]) {
    probes.push(f.localToWorld(new T.Vector3(x, 0.073, -0.219)))
    probes.push(f.localToWorld(new T.Vector3(x * 1.081, -0.214, -0.247)))
  }
  for (const s of [-1, 1]) probes.push(f.localToWorld(new T.Vector3(s * 0.491, 0.454, 0)))
  return probes
}
const at = (o) => o.getWorldPosition(new T.Vector3())

export function subject(cat, id) {
  const probes = headSamples(cat.face)
  const outline = []
  const body = id === 1
  const sample = (node, count) => {
    const pts = node.geometry?.attributes.position
    if (!pts) return
    const step = max(1, Math.floor(pts.count / count))
    for (let i = 0; i < pts.count; i += step) {
      const v = node.getVertexPosition(i, new T.Vector3())
      outline.push(v.applyMatrix4(node.matrixWorld))
    }
  }
  sample(cat.face.node.children[0], 176)
  for (const side of cat.face.ears) sample(side.children[0], 103)
  if (body) {
    for (const bone of [
      cat.hips,
      cat.rib,
      cat.lumbar,
      cat.neck,
      ...cat.legs.flatMap((l) => l.joints.slice(1)),
    ])
      probes.push(at(bone))
    for (const bone of cat.tail) outline.push(at(bone))
    sample(cat.skin, 419)
    for (const leg of cat.legs) {
      const o = leg.joints.at(-1)
      for (const y of [-0.08, 0.063]) outline.push(o.localToWorld(new T.Vector3(0, y, -0.149)))
    }
  }
  return { probes, outline }
}

// Test the first few metres between the model and lens. A world-space
// bounding box rejects whole batches. A mesh proxy then tests just the
// individual instances that can be in a photo. Never change scene layers.
export function obscured(scene, cat, centre, radius = 6.4) {
  const proxy = new T.Mesh()
  const model = new T.Matrix4(),
    instance = new T.Matrix4()
  const box = new T.Box3()
  const nearby = []
  function add(node) {
    const geometry = node.geometry
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    box.copy(geometry.boundingBox).applyMatrix4(model)
    if (box.distanceToPoint(centre) > radius) return
    nearby.push({ geometry, material: node.material, world: model.clone(), bounds: box.clone() })
  }
  function include(node) {
    if (node === cat.root || !node.visible) return
    if (
      node.isMesh &&
      !node.isSkinnedMesh &&
      node.geometry.attributes.position &&
      node.layers.isEnabled(0) &&
      !node.material.transparent &&
      node.material.depthWrite !== false
    ) {
      if (node.isInstancedMesh) {
        if (!node.boundingBox) node.computeBoundingBox()
        box.copy(node.boundingBox).applyMatrix4(node.matrixWorld)
        if (box.distanceToPoint(centre) <= radius)
          for (let i = 0; i < node.count; i++) {
            node.getMatrixAt(i, instance)
            model.multiplyMatrices(node.matrixWorld, instance)
            add(node)
          }
      } else {
        model.copy(node.matrixWorld)
        add(node)
      }
    }
    for (const child of node.children) include(child)
  }
  include(scene)
  const caster = new T.Raycaster()
  const hits = []
  const target = new T.Vector3()
  const v = new T.Vector3()
  return (from, toward) => {
    target.subVectors(toward, from)
    const length = target.length()
    caster.near = 0.023
    caster.far = length - 0.07
    caster.set(from, target.normalize())
    for (const item of nearby) {
      if (!caster.ray.intersectBox(item.bounds, v)) continue
      if (from.distanceToSquared(v) > length ** 2 && !item.bounds.containsPoint(from)) continue
      proxy.geometry = item.geometry
      proxy.material = item.material
      proxy.matrixWorld.copy(item.world)
      hits.length = 0
      proxy.raycast(caster, hits)
      if (hits.length) return true
    }
    return false
  }
}

// Fit this particular pose, including its moving extremities. The lower
// strip stays clear for the postmark. Let the photographer override the
// preset and crop as tightly as desired after it is selected.
export function fitting(frame, points) {
  const aspect = frame.game.aspect
  const u = tan((PI * frame.fov) / 360)
  const up = 0.844 * u,
    down = 0.716 * u,
    side = 0.873 * u * aspect
  const a = frame.yaw,
    b = frame.pitch
  const direction = new T.Vector3(sin(a) * cos(b), sin(b), cos(a) * cos(b))
  const right = new T.Vector3(cos(a), 0, -sin(a))
  const vertical = new T.Vector3().crossVectors(direction, right)
  const offset = new T.Vector3()
  let d = frame.baseline
  for (const p of points) {
    offset.subVectors(p, frame.anchor)
    const h = offset.dot(vertical)
    const depth = offset.dot(direction)
    d = max(d, depth + h / (h > 0 ? up : -down), depth + abs(offset.dot(right)) / side)
  }
  return d
}

export function compose(frame, pose, cat) {
  const { game, index } = frame
  const { probes, outline } = subject(cat, index)
  const isBlocked = obscured(game.view.scene, cat, pose.at)
  const options =
    index === 1
      ? [
          [0, 0],
          [0.418, 0.139],
          [-0.479, 0.123],
          [1.946, 0],
          [0, 0.476],
          [2.378, 0.249],
          [0.906, 0.486],
          [-1.171, 0.211],
          [1.972, 0.689],
        ]
      : [
          [0, 0],
          [0.38, 0.066],
          [-0.266, 0.173],
          [0.796, 0.168],
          [0, 0.379],
          [-0.493, -0.147],
          [0.661, 0.539],
        ]
  let best = Infinity,
    chosen
  for (let j = 0; j < options.length; j++) {
    const [pan, tilt] = options[j]
    frame.yaw = pose.yaw + pan
    frame.pitch = pose.pitch + tilt
    frame.distance = fitting(frame, outline)
    frame.frame()
    const cam = frame.camera
    let loss = j * 0.026
    for (let k = 0; k < probes.length; k++) {
      if (isBlocked(cam.position, probes[k])) loss += k < 6 ? 3 : 1
      if (loss >= best) break
    }
    if (loss < best) {
      chosen = { yaw: frame.yaw, pitch: frame.pitch, distance: frame.distance }
      best = loss
    }
    if (loss < 1) break
  }
  Object.assign(frame, chosen)
  frame.frame()
  return best
}
