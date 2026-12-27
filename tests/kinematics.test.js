import test from 'node:test'
import assert from 'node:assert/strict'
import { limbs, solveLeg, endpoint, stride } from '../src/cat/kinematics.js'
function close(a, b, t = 0.000001) {
  assert.ok(Math.abs(a - b) < t, a + ' differs from ' + b)
}
for (const limb of limbs) {
  const name = limb.front ? 'fore' : 'hind'
  test(name + ' reproduces all three angles of the skin bind pose', () => {
    const [a, , , e] = limb.rest
    const q = solveLeg(limb, a[1] - e[1], a[2] - e[2])
    for (const angle of [q.top, q.mid, q.end, q.roll]) close(angle, 0)
    const p = endpoint(limb, q)
    for (let i = 0; i < 3; i++) close(p[i] + a[i], e[i])
  })
  test(name + ' keeps a grounded paw locked over a walking step', () => {
    const [a, , , e] = limb.rest
    for (let i = 0; i <= 100; i++) {
      const dz = (0.19 * (i - 50)) / 50
      const height = a[1] - e[1] - 0.018
      const q = solveLeg(limb, height, a[2] - e[2] - dz, 0.028)
      const p = endpoint(limb, q)
      close(p[0], 0.028)
      close(p[1], -height)
      close(p[2], e[2] + dz - a[2])
    }
  })
  test(name + ' joint limits survive jumps, crouching and deliberately unreachable targets', () => {
    for (let i = 0; i < 5000; i++) {
      const q = solveLeg(
        limb,
        0.8 + 0.61 * Math.sin(i / 23),
        0.63 * Math.cos(i / 33),
        0.25 * Math.sin(i / 51),
        3 * Math.sin(i / 93),
      )
      assert.ok(q.flexion >= limb.wrist[0] && q.flexion <= limb.wrist[1])
      assert.ok(q.elbow >= limb.bend[0] && q.elbow <= limb.bend[1])
      assert.ok(endpoint(limb, q).every(Number.isFinite))
      if (limb.front) assert.ok(Math.abs(q.flexion) < Math.PI / 3)
    }
  })
}
test('stride joins without velocity or contact discontinuities', () => {
  const delta = 0.00001
  for (const phase of [0.57, 1, 2.57, -1]) {
    const a = stride(phase - delta, 0.47, 0.57, 0.13)
    const b = stride(phase + delta, 0.47, 0.57, 0.13)
    close(a.h, b.h)
    close((b.z - a.z) / (2 * delta), 0.47 / 0.57, 0.0005)
  }
})
