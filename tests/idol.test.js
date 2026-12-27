import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { carve } from '../src/art/idol.js'

const buf = readFileSync(new URL('../public/art/bastet.skin', import.meta.url))
const data = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
test('seated idol fits the plinth, with a continuous stone finish and separate inlays', () => {
  const result = carve(data)
  assert.equal(result.length, 2)
  for (const g of result) {
    for (const a of Object.values(g.attributes)) {
      assert.equal(a.count, g.attributes.position.count)
      assert.ok(a.array.every(Number.isFinite))
    }
    assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
    g.computeBoundingBox()
  }
  const [stone, jewels] = result
  const { min, max } = stone.boundingBox
  assert.ok(min.y < 0.001 && min.y > -0.011 && max.y < 2.8)
  assert.ok(Math.max(max.x, -min.x) < 0.732)
  assert.ok(jewels.boundingBox.min.y > 1.01)
  let contact = [0, 0]
  const p = stone.attributes.position
  for (let i = 0; i < p.count; i++) {
    if (p.getZ(i) > 0.461 && p.getY(i) < 0.008) contact[+(p.getX(i) > 0)]++
  }
  assert.ok(contact.every((n) => n > 16))
})
test('unrelated geometry cannot be decoded as a stone body', () => {
  assert.throws(() => carve(data.slice(0, 1004)), /формат/)
})
