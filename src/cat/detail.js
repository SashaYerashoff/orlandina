import { BufferAttribute, Vector3 } from 'three'

// Both distances use exactly the same skin, normals and expressions.
// Only the index range changes. Pick it per pass, including photos made
// with an offscreen camera. The two ears share one geometry.
export function portraitDetail(meshes, coarse) {
  const g = meshes[0].geometry
  const fine = g.index.array
  const count = fine.length
  const indices = new Uint16Array(count + coarse.length)
  indices.set(fine)
  indices.set(coarse, count)
  g.setIndex(new BufferAttribute(indices, 1))
  g.setDrawRange(0, count)
  const center = new Vector3()
  function select(piece, camera, screenHeight) {
    const world = piece.matrixWorld
    const scale = world.getMaxScaleOnAxis()
    const depth = -center.setFromMatrixPosition(world).applyMatrix4(camera.matrixWorldInverse).z
    const screenUnit = screenHeight * camera.projectionMatrix.elements[5] * scale * 0.5
    const pixels = camera.isPerspectiveCamera ? screenUnit / Math.max(0.01, depth - 0.44 * scale) : screenUnit
    if (pixels < 129) g.setDrawRange(count, coarse.length)
    else g.setDrawRange(0, count)
  }
  for (const piece of meshes) {
    piece.onBeforeRender = (renderer, scene, camera) => {
      select(piece, camera, renderer.getRenderTarget()?.height ?? renderer.domElement.height)
    }
    piece.onBeforeShadow = (renderer, object, camera) => {
      select(piece, camera, renderer.domElement.height)
    }
  }
}

// Skip alternate rows and columns of an inward-wound regular patch.
export function reducedPatch(cols, rows) {
  const indices = []
  for (let j = 0; j < rows; j += 2) {
    for (let i = 0; i < cols; i += 2) {
      const a = j * (cols + 1) + i,
        b = a + 2 * (cols + 1)
      indices.push(a, b, a + 2, b, b + 2, a + 2)
    }
  }
  return indices
}
