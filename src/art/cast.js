import * as T from 'three'

export function carvedBody(buffer) {
  const view = new DataView(buffer)
  const n = view.getUint32(4, true),
    k = view.getUint32(8, true)
  if (view.getUint32(0) !== 0x43415430 || buffer.byteLength !== 12 + n * 16 + k * 2)
    throw new Error('Несовместимый формат скульптуры')
  const geometry = new T.BufferGeometry()
  const positions = new Float32Array(buffer, 12, n * 3)
  const ao = new Float32Array(buffer, 12 + n * 12, n)
  const rgb = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) rgb.fill(ao[i], 3 * i, 3 * i + 3)
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.BufferAttribute(rgb, 3))
  geometry.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2))
  geometry.setIndex(new T.BufferAttribute(new Uint16Array(buffer, 12 + n * 16, k), 1))
  geometry.computeVertexNormals()
  return geometry
}
