import test from 'node:test'
import assert from 'node:assert/strict'
import { inspectBox } from '../tools/boxContact.mjs'
import { visibility } from '../src/world/rewards.js'
import { Vector3 } from 'three'

test('the paw meets the wood as the crate breaks, and the muzzle stays outside', () => {
  for (const a of [0, Math.PI / 2, -Math.PI / 2, Math.PI / 4, Math.PI])
    for (const d of [0.882, 0.955, 1.05, 1.082]) {
      const arc = inspectBox(d, a)
      const hit = arc.at(-1)
      assert.ok(hit.hit)
      assert.ok(Math.abs(hit.toes) < 0.003, 'contact ' + hit.toes)
      assert.ok(Math.abs(hit.wrist) < 6)
      assert.ok(arc.every((v) => v.chin > 0.02))
      assert.ok(arc.every((v) => v.toes > -0.004))
    }
})
test('foreground brick obscuring the face is tiny, target in front of cat stays legible', () => {
  const p = { x: 0, y: 0, z: 0, yaw: 0 }
  const camera = { position: new Vector3(0, 1.25, 4) }
  assert.ok(visibility({ x: 0, y: 1, z: 0.9 }, p, camera) < 0.3)
  assert.equal(visibility({ x: 0, y: 1, z: -1 }, p, camera), 1)
  assert.equal(visibility({ x: 1.75, y: 1, z: 0.9 }, p, camera), 1)
  assert.ok(visibility({ x: 0.472, y: 1.49, z: 3.164 }, p, camera) < 0.3)
  assert.equal(visibility(camera.position, p, camera), 0)
})
