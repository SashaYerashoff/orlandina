import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { beveledBox } from '../src/art/bevel.js'
import { batchDetail } from '../src/art/detail.js'
import { Craft } from '../src/art/craft.js'

test('trim has a closed, consistently wound bevel and keeps unit bounds', () => {
  for (const radius of [0.001, 0.012, 0.08, 0.45]) {
    const box = beveledBox(radius)
    box.computeBoundingBox()
    assert.deepEqual(box.boundingBox.min.toArray(), [-0.5, -0.5, -0.5])
    assert.deepEqual(box.boundingBox.max.toArray(), [0.5, 0.5, 0.5])
    const ids = box.index.array
    assert.equal(ids.length, 44 * 3)
    const from = (i, attr = 'position') => new T.Vector3().fromBufferAttribute(box.attributes[attr], i)
    const edges = new Set()
    for (let i = 0; i < ids.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((j) => from(ids[i + j]))
      const n = b.sub(a).cross(c.sub(a)).normalize()
      assert.ok(n.dot(a) > 0)
      for (let j = 0; j < 3; j++) {
        const u = ids[i + j],
          v = ids[i + ((j + 1) % 3)]
        assert.ok(n.dot(from(u, 'normal')) > 0.5)
        assert.ok(!edges.has(u + '>' + v))
        edges.add(u + '>' + v)
      }
    }
    for (const edge of edges) assert.ok(edges.has(edge.split('>').reverse().join('>')))
  }
})

test('scenery detail reduction preserves matrices, colours and custom geometry on the return trip', () => {
  const scene = new T.Scene()
  const b = new Craft(scene)
  const custom = new T.DodecahedronGeometry()
  b.ball(0xffffff, 0, 1, 0, 0.2)
  b.box(0x650023, 0.5, 2, 1, 1, 1, 1)
  b.put(custom, 0x9900ee, 0.1, 0.2, 0.3, 0.2, 0.2, 0.2)
  const node = b.bake()
  const adjust = batchDetail(node)
  adjust(0, 'high')
  const [ball, box, special] = node.children
  const original = node.children.map((o) => [
    o.geometry,
    o.instanceMatrix.array.slice(),
    o.instanceColor.array.slice(),
  ])
  const triangles = (g) => (g.index?.count ?? g.attributes.position.count) / 3
  adjust(35, 'high')
  assert.ok(triangles(ball.geometry) < triangles(original[0][0]))
  assert.ok(triangles(box.geometry) < triangles(original[1][0]))
  assert.ok(!ball.castShadow)
  assert.equal(special.geometry, custom)
  adjust(8, 'low')
  assert.ok(ball.castShadow)
  assert.equal(triangles(box.geometry), 44)
  adjust(0, 'high')
  node.children.forEach((obj, i) => {
    const [g, m, c] = original[i]
    assert.equal(obj.geometry, g)
    assert.deepEqual(obj.instanceMatrix.array, m)
    assert.deepEqual(obj.instanceColor.array, c)
  })
})
