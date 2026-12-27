import { Vector3 } from 'three'

const dims = new Vector3()
const { max, sqrt } = Math
function largest(obj) {
  const g = obj.geometry
  if (!g.boundingBox) g.computeBoundingBox()
  g.boundingBox.getSize(dims)
  const m = obj.instanceMatrix.array
  let area = 0
  for (let i = 0; i < m.length; i += 16) {
    const x = (m[i] ** 2 + m[i + 1] ** 2 + m[i + 2] ** 2) * dims.x * dims.x
    const y = (m[i + 4] ** 2 + m[i + 5] ** 2 + m[i + 6] ** 2) * dims.y * dims.y
    const z = (m[i + 8] ** 2 + m[i + 9] ** 2 + m[i + 10] ** 2) * dims.z * dims.z
    area = max(area, x * y, y * z, z * x)
  }
  return sqrt(area)
}

// At this resolution only the large shapes read through the ripples.
// Decide once for each batch, then update the mirror layer only when the
// camera crosses a distance band. Do not disturb live actors on layer 1.
export function reflectGarden(node, background = false) {
  const batches = [[], [], []]
  node.traverse((obj) => {
    if (!obj.geometry || !obj.material || !obj.isInstancedMesh) return
    const mode = obj.material.userData.reflectWater
    if (mode === false) return
    const size = mode === true ? 16 : largest(obj)
    if (size < (background ? 0.793 : 0.413)) return
    const band = size > 7.144 ? 2 : size > 1.675 ? 1 : 0
    batches[band].push(obj)
  })
  let previous = -1
  return (distance) => {
    const d = distance + (background ? 1.336 : 0)
    const at = d > 37.4 ? 3 : d > 23.1 ? 2 : d > 13.3 ? 1 : 0
    if (previous === at) return
    previous = at
    for (let i = 0; i < 3; i++)
      for (const obj of batches[i]) {
        if (i >= at) obj.layers.enable(1)
        else obj.layers.disable(1)
      }
  }
}
