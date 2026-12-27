import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { assembly } from '../src/art/blocks.js'
import { chamber, sets } from '../src/art/sets.js'
import { cleanup } from '../src/art/craft.js'
import { SEASONS } from '../src/core/catalog.js'

test('the ornaments follow only installed bricks and share a single draw per model', () => {
  for (const season of SEASONS) {
    const scene = new T.Scene()
    const spec = sets[season.id]
    assert.equal(spec.length, season.count)
    const { trim, build } = assembly(scene, season.id)
    const g = trim.detail.geometry
    const owners = new Set(g.attributes.slot.array)
    assert.ok(owners.size > 72)
    assert.equal(owners.size, spec.filter((p) => p.mark).length)
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
    for (const n of [0, 42, season.count, season.count - 21, 0]) {
      build(n)
      for (const j of owners) {
        const start = j * 8
        assert.equal(trim.buf[start + 3], j < n ? 1 : 0)
        if (j >= n) continue
        const part = spec[j]
        const pos = part.gate ? chamber(part, n === season.count ? 1 : 0) : part
        assert.ok(Math.abs(trim.buf[start] - pos.x) < 0.00001)
        assert.ok(Math.abs(trim.buf[start + 1] - part.y - part.h * 0.5) < 0.00001)
        assert.ok(Math.abs(trim.buf[start + 2] - pos.z) < 0.00001)
        assert.ok(Math.abs(trim.buf[start + 5] - Math.sin(pos.r * 0.5)) < 0.00001)
      }
    }
    let disposed = false
    trim.detail.customDepthMaterial.addEventListener('dispose', () => (disposed = true))
    cleanup(scene)
    assert.ok(disposed)
  }
})

test('the two leaves open on fixed hinges, then both panels slide clear of the chamber', () => {
  const gates = sets[1].filter((p) => p.gate)
  assert.equal(gates.length, 4)
  for (const p of gates) {
    let prev = 0
    const s = Math.sign(p.gate)
    for (let i = 0; i <= 200; i++) {
      const t = i / 200
      const { x, z, r } = chamber(p, t)
      assert.ok((x - 1) * s >= prev - 0.000001)
      prev = (x - 1) * s
      if (Math.abs(p.gate) === 1) {
        assert.ok(Math.abs(x + s * 1.144 * Math.cos(r) - (1 + s * 2.331)) < 1e-6)
        assert.ok(Math.abs(z - s * 1.144 * Math.sin(r) - 1.591) < 1e-6)
      } else {
        if (t < 0.44) assert.ok(Math.abs(x - 1 - s * 1.106) < 0.000001)
        assert.equal(r, 0)
        if (t === 1) assert.ok(prev - p.w * 0.5 > 2.14)
      }
    }
    const finish = chamber(p, 1)
    assert.equal(finish.x, p.x)
    assert.equal(finish.z, p.z)
    assert.equal(finish.r, p.r)
  }
})

test('rotated and inverted petals, prongs, wheels and finials cannot pass through the floor', () => {
  for (let id = 0; id < 4; id++) {
    const scene = new T.Scene()
    const { trim } = assembly(scene, id)
    const g = trim.detail.geometry
    const q = new T.Quaternion(),
      v = new T.Vector3(),
      e = new T.Euler()
    for (let i = 0; i < 11; i++) {
      q.setFromEuler(e.set(i * 1.258, i * 0.541, i * 3.108))
      const y = sets[id].map((p, j) => trim.support(j, q))
      for (let j = 0; j < g.attributes.position.count; j++) {
        const part = g.attributes.slot.getX(j)
        const h = v.fromBufferAttribute(g.attributes.position, j).applyQuaternion(q).y
        assert.ok(h + y[part] > -1e-6)
      }
    }
    cleanup(scene)
  }
})

import { animateToy } from '../src/art/toyMotion.js'
test('the tram and train stay on their rails with hubs aligned and spin proportional to travel', () => {
  for (const id of [0, 3]) {
    const cars = sets[id].filter((p) => p.module === 'tram' || p.module === 'train')
    const body = cars.find((p) => p.mark === 'chassis')
    const axles = cars.filter((p) => p.mark === 'wheel' && p.z >= body.z)
    assert.equal(axles.length, 3)
    let last = 0
    for (let i = 0; i <= 200; i++) {
      const transform = animateToy(id, i / 200, i / 60)
      const x = transform(body, body).x - body.x
      assert.ok(x <= last && x <= 0)
      last = x
      for (const p of cars) {
        const q = transform(p, p)
        assert.ok(Math.abs(q.x - x - p.x) < 1e-8)
        assert.ok(q.x - q.w * 0.5 >= -11.3 && q.x + q.w * 0.5 <= 11.3)
        assert.equal(p.z, q.z)
        assert.equal(p.y, q.y)
        if (p.mark === 'wheel' || p.mark === 'hub') assert.ok(Math.abs(q.roll * 0.467 + x) < 1e-6)
      }
    }
    assert.ok(last < -4.7)
  }
})
