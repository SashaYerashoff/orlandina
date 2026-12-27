import * as T from 'three'

// Render after scenery, before Orlandina writes to the depth buffer. This way
// overlapping legs never count as obstructions. Share both vertex data and
// skeleton with the main pass so the outline tracks the toes exactly.
export function silhouette(cat) {
  const mat = new T.MeshBasicMaterial({
    depthWrite: false,
    depthFunc: T.GreaterDepth,
    color: 0xfff0a8,
    toneMapped: false,
    fog: false,
    side: T.DoubleSide,
  })
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
       float stripe=floor(mod(gl_FragCoord.x-gl_FragCoord.y*.65,7.));
       outgoingLight=mix(outgoingLight,vec3(1.,.276,.065),step(4.,stripe)*.88);
       #include <opaque_fragment>`,
    )
  }
  cat.root.traverse((node) => {
    if (node.isGroup) node.renderOrder = 2
  })
  const pieces = [
    cat.skin,
    cat.tailSkin,
    cat.face.node.children[0],
    ...cat.face.ears.map((n) => n.children[0]),
  ]
  const shadows = pieces.map((source) => {
    const piece = source.isSkinnedMesh
      ? new T.SkinnedMesh(source.geometry, mat)
      : new T.Mesh(source.geometry, mat)
    if (source.isSkinnedMesh) piece.bind(cat.skeleton, source.bindMatrix)
    if (source.morphTargetInfluences) piece.morphTargetInfluences = source.morphTargetInfluences
    piece.frustumCulled = false
    piece.renderOrder = -111
    piece.name = 'Behind scenery'
    source.add(piece)
    return piece
  })
  cat.occluders = shadows
  return function clear() {
    cat.occluders = null
    for (const piece of shadows) piece.removeFromParent()
    cat.root.traverse((node) => {
      if (node.isGroup) node.renderOrder = 0
    })
    mat.dispose()
  }
}
