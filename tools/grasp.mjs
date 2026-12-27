import { Group, Matrix4, Vector3 } from 'three'
import { pathToFileURL } from 'node:url'
import { Journey } from '../src/play/journey.js'
import { Collection } from '../src/core/collection.js'
import { spawn } from '../src/play/avatar.js'
import { packer } from '../src/creatures/packer.js'
import { pressScale } from '../src/creatures/pincers.js'
import { cartonRadius } from '../src/play/carton.js'
const { abs, min, max } = Math
const matrix = new Matrix4(),
  model = new Matrix4(),
  local = new Matrix4()
const v = new Vector3()
const scene = new Group(),
  robot = packer(scene, () => 'paint')
const c = robot.held
function grips() {
  const deltas = []
  local.copy(c.matrixWorld).invert()
  for (const { claws } of robot.arms)
    for (const { hinge, j } of claws) {
      let gap = Infinity
      hinge.traverse((mesh) => {
        if (!mesh.isInstancedMesh) return
        const g = mesh.geometry.attributes.position
        matrix.multiplyMatrices(local, mesh.matrixWorld)
        for (let n = 0; n < mesh.count; n++) {
          mesh.getMatrixAt(n, model)
          model.premultiply(matrix)
          for (let index = 0; index < g.count; index++) {
            v.fromBufferAttribute(g, index).applyMatrix4(model)
            const face = j === 1 ? v.y - 0.236 : -v.y - 0.13
            gap = min(gap, max(face, abs(v.x) - cartonRadius - 0.103, abs(v.z) - 0.23))
          }
        }
      })
      deltas.push(gap)
    }
  return deltas
}
function pose(b, t) {
  robot.root.position.set(b.x, b.y, b.z)
  robot.root.rotation.set(0, b.yaw, b.roll, 'YXZ')
  robot.root.scale.setScalar(pressScale)
  robot.pose(t, b)
  robot.effects(b, t)
  scene.updateMatrixWorld(true)
}
export function continuity(x, z) {
  const run = new Journey(3, new Collection(null))
  const { boss: b, p } = run
  spawn(p, b.arena)
  p.x = x
  p.z += z
  for (let j = 0; j < 600 && b.phase !== 'charge'; j++) run.step(1 / 120, {})
  pose(b, run.time)
  const thrown = robot.box.top.matrixWorld.clone()
  b.phase = 'warn'
  b.time = b.duration
  pose(b, run.time)
  const d = c.matrixWorld.elements.map((n, j) => abs(n - thrown.elements[j]))
  return { error: max(...d), gaps: grips() }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  for (const [x, z] of [
    [2.187, 4.76],
    [0, 0.001],
    [-3.97, -4.41],
  ])
    console.log(continuity(x, z))
}
