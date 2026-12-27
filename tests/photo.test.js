import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { fileLabel } from '../src/ui/transfer.js'
import { pictureSize } from '../src/art/photograph.js'
import { fitting, obscured } from '../src/art/cameraman.js'

test('file labels keep the location separate from the local calendar date', () => {
  const now = new Date(2026, 11, 27, 6, 9, 52)
  assert.equal(fileLabel('png', 'japan', now), 'Orlandina-japan-2026-12-27-060952.png')
  assert.equal(fileLabel('json', '', now), 'Orlandina-2026-12-27-060952.json')
})
test('framing and photo size respect narrow devices and super-wide desktop views', () => {
  const points = [
    new T.Vector3(-1, 0.582, 0.126),
    new T.Vector3(1, 0.352, 0.019),
    new T.Vector3(-0.72, -0.497, 0.164),
  ]
  for (const [w, h] of [
    [320, 667],
    [800, 1280],
    [800, 800],
    [1600, 900],
    [3840, 1200],
  ])
    for (const quality of ['high', 'medium', 'low']) {
      const a = w / h
      const [x, y] = pictureSize(w, h, quality)
      assert.ok(x * y <= { high: 4352700, medium: 2422700, low: 1622700 }[quality])
      assert.ok(Math.abs(x / y / a - 1) < 0.002)
      const frame = {
        game: { aspect: a },
        fov: 36,
        baseline: 1,
        pitch: 0.16,
        yaw: 1.04,
        anchor: new T.Vector3(),
      }
      const d = fitting(frame, points)
      const cam = new T.PerspectiveCamera(frame.fov, a, 0.061, 159)
      cam.position.setFromSphericalCoords(d, Math.PI * 0.5 - frame.pitch, frame.yaw)
      cam.lookAt(frame.anchor)
      cam.updateMatrixWorld()
      for (const p of points) {
        const xy = p.clone().project(cam)
        assert.ok(Math.abs(xy.x) < 0.874 && xy.y < 0.845 && xy.y > -0.717)
      }
    }
})
test('photo sightlines find individual props, including an instanced object in front of the subject', () => {
  const scene = new T.Scene()
  const root = new T.Group()
  const mat = new T.MeshBasicMaterial()
  const block = new T.BoxGeometry(0.4, 0.4, 0.4)
  const separate = new T.InstancedMesh(block, mat, 2)
  separate.setMatrixAt(0, new T.Matrix4().makeTranslation(3, 0, 1.21))
  separate.setMatrixAt(1, new T.Matrix4().makeTranslation(-1, 0, 1.3))
  const near = new T.Mesh(block, mat)
  near.position.set(0.03, 0, 1.39)
  root.add(near)
  scene.add(root, separate)
  scene.updateMatrixWorld()
  const at = new T.Vector3()
  const blocked = obscured(scene, { root }, at)
  assert.equal(blocked(new T.Vector3(-2, 0, 2.6), at), true)
  assert.equal(blocked(new T.Vector3(-2, 2, 2.6), at), false)
  assert.equal(blocked(new T.Vector3(0, 0, 2.6), at), false)
  assert.equal(blocked(new T.Vector3(2, 0, -2.6), at), false)
})
