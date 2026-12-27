import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, DynamicDrawUsage, Group, PerspectiveCamera, Vector3 } from 'three'
import { cat } from '../tools/rest.mjs'
import { Vapour } from '../src/art/vapour.js'
import { sleeping, nested, washing } from '../src/cat/acting.js'

const face = cat.face
const part = (name) => face.node.getObjectByName('Orlandina.' + name)
const eyes = ['L', 'R'].map((side) => part('eye.' + side))
const vertex = (mesh, i) => mesh.getVertexPosition(i, new Vector3())
function near(a, b, tolerance = 1e-6) {
  assert.ok(Math.abs(a - b) < tolerance, `${a} vs ${b}`)
}
function ring(g) {
  const uv = g.attributes.uv
  let n = 1
  while (n < uv.count && uv.getY(n) === 0) n++
  return n
}

test('head scale follows the skull while the body and foot targets stay full size', () => {
  for (const pose of [{}, { t: 0.41, speed: 2.1, phase: 0.35 }, washing(1, 1.3, 1)]) {
    cat.pose(pose)
    cat.root.updateMatrixWorld(true)
    const size = (obj) => obj.matrixWorld.getMaxScaleOnAxis()
    for (const mesh of [part('skull'), part('nose'), ...eyes, ...face.ears])
      near(size(mesh), 0.7 * size(cat.root))
    for (const bone of [cat.neck, cat.rib, ...cat.legs.map((l) => l.joints.at(-1))])
      near(size(bone), size(cat.root))
  }
  cat.pose({})
})

test('cold breath originates at the scaled nose after the head turns', () => {
  const air = new Vapour(new Group(), 2)
  cat.pose({ t: 0.34, look: 0.62, pitch: -0.24 })
  air.breath(0.34, cat, { p: { moveAmount: 0, freeze: 0, vx: 0, vz: 0, vy: 0 } }, 0.07)
  assert.equal(air.n, 2)
  const tip = face.nose.clone().applyMatrix4(face.node.matrixWorld)
  near(new Vector3().fromBufferAttribute(air.from, 0).distanceTo(tip), 0)
  cat.pose({})
})

test('the new head keeps the nose and bite anchors used for props', () => {
  for (const st of [{}, { t: 2, hiss: 1, call: 1 }, { t: 0.87, pleasure: 0.8, curl: 0.218 }]) {
    face.pose(st)
    near(face.nose.distanceTo(new Vector3(0, -0.179, -0.55097979)), 0)
    near(face.grip.distanceTo(new Vector3(0, -0.266, -0.50795858)), 0)
  }
})

// Measure the deformed local vertices. A change to a morph target can
// change the outline even when the neutral profile table stays the same.
function localBounds(mesh) {
  const box = new Box3(),
    point = new Vector3()
  for (let i = 0; i < mesh.geometry.attributes.position.count; i++)
    box.expandByPoint(mesh.getVertexPosition(i, point))
  return box
}

test('the bridge follows a shallow convex line from the brow to the nose', () => {
  const head = part('skull')
  const point = new Vector3()
  for (const st of [{}, { blink: 1 }, { call: 1, alert: 0.891 }]) {
    face.pose(st)
    const center = []
    const pads = new Box3()
    for (let i = 0; i < head.geometry.attributes.position.count; i++) {
      const { x, y, z } = head.getVertexPosition(i, point)
      if (Math.abs(x) < 0.00001 && z < -0.29 && y >= -0.14 && y <= 0.163) center.push(point.clone())
      if (Math.abs(x) > 0.083 && Math.abs(x) < 0.127 && y < -0.162 && y > -0.243 && z < 0)
        pads.expandByPoint(point)
    }
    center.sort((a, b) => a.y - b.y)
    assert.ok(center.length > 12 && !pads.isEmpty())
    const base = center[0],
      brow = center.at(-1)
    assert.ok(brow.y - base.y > 0.28)
    let rise = 0
    for (const { y, z } of center) {
      const chord = base.z + ((brow.z - base.z) * (y - base.y)) / (brow.y - base.y)
      assert.ok(z <= chord + 0.002, 'a dip in the nasal bridge')
      rise = Math.max(rise, chord - z)
    }
    assert.ok(rise > 0.003 && rise < 0.016)
    const nose = localBounds(part('nose'))
    near(nose.min.z, face.nose.z, 0.004)
    assert.ok(pads.min.z > base.z + 0.027)
  }
  face.pose()
})

test('the nasal plane fans out between the eyes and leaves the corneas exposed', () => {
  const skull = part('skull')
  const point = new Vector3()
  function depth(mesh, x, y) {
    let best = 0.01 ** 2,
      z
    for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
      mesh.getVertexPosition(i, point)
      const distance = (point.x - x) ** 2 + (point.y - y) ** 2
      if (point.z < 0 && distance < best) {
        best = distance
        z = point.z
      }
    }
    assert.ok(Number.isFinite(z), 'missing surface sample near ' + [x, y])
    return z
  }

  for (const pose of [{}, { alert: 0.95 }, { blink: 0.5 }]) {
    face.pose(pose)
    const bridge = depth(skull, 0, 0.054)
    // The same distance from the midline lies on the broad plane by
    // the eyes, but falls over its edge near the tip of the nose.
    near(depth(skull, 0.06, 0.054), bridge, 0.012)
    assert.ok(depth(skull, 0.06, -0.128) - depth(skull, 0, -0.128) > 0.022)
    const setback = depth(eyes[0].children[0], 0.2, 0.054) - bridge
    assert.ok(setback > 0.098 && setback < 0.126)
  }
  face.pose()
})

test('the standing neck tapers below the jaw and holds the head close to the withers', () => {
  const point = new Vector3()
  for (const pose of [{}, { t: 0.6 }, { t: 0.2, look: -0.56, pitch: -0.054 }]) {
    cat.pose(pose)
    cat.root.updateMatrixWorld(true)
    cat.skeleton.update()
    const center = cat.head.center
    const throat = new Box3()
    let withers = -Infinity
    for (let i = 0; i < cat.skin.geometry.attributes.position.count; i++) {
      const { x, y, z } = cat.skin.getVertexPosition(i, point)
      // Take a horizontal slice just below the jaw, clear of the back.
      if (Math.abs(y - (center.y - 0.18)) < 0.013 && z < center.z + 0.307) throat.expandByPoint(point)
      if (Math.abs(x) < 0.16 && z > -0.407 && z < -0.276) withers = Math.max(withers, y)
    }
    const span = throat.getSize(new Vector3())
    assert.ok(span.x > 0.22 && span.x < 0.29)
    assert.ok(span.z > 0.23 && span.z < 0.33)
    const rise = center.y - withers
    assert.ok(rise > 0.16 && rise < 0.24)
  }
  cat.pose({})
})

test('the nape continues the back of the skull even with the head bowed', () => {
  const skull = part('skull')
  const point = new Vector3()
  for (const state of [{}, { pitch: -0.713, bow: -0.086, blink: 1 }, { pitch: 0.31 }]) {
    cat.pose(state)
    cat.root.updateMatrixWorld(true)
    cat.skeleton.update()
    const toHead = face.node.matrixWorld.clone().invert().multiply(cat.skin.matrixWorld)
    function back(mesh, y) {
      let rear = -Infinity
      for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
        mesh.getVertexPosition(i, point)
        if (mesh === cat.skin) point.applyMatrix4(toHead)
        // Keep only the centre strip, excluding the torso and tail.
        if (Math.abs(point.x) < 0.09 && Math.abs(point.y - y) < 0.018 && point.z < 0.51)
          rear = Math.max(rear, point.z)
      }
      return rear
    }
    let previous = back(skull, 0.075)
    for (const y of [0.042, 0, -0.05, -0.1, -0.13]) {
      const current = back(cat.skin, y)
      near(current, previous, 0.024)
      assert.ok(current > 0.34)
      previous = current
    }
  }
  cat.pose({})
})

test('eye openings and lower jaw stay proportional to the head during a call', () => {
  const skull = part('skull')
  face.pose()
  const head = localBounds(skull)
  const width = head.max.x - head.min.x
  const gap = face.grip.y - head.min.y
  assert.ok(gap > 0.034 && gap < 0.056)
  for (const eye of eyes) {
    const span = localBounds(eye.children[0]).getSize(new Vector3())
    assert.ok(span.x / width > 0.18 && span.x / width < 0.225)
    assert.ok(span.y / span.x > 0.69 && span.y / span.x < 0.84)
  }
  for (const hiss of [0, 1]) {
    face.pose({ call: 1, hiss })
    const drop = head.min.y - localBounds(skull).min.y
    assert.ok(drop > 0.051 && drop < 0.12)
  }
  face.pose()
})

test('upper and lower lids stay on the cornea through a blink and seal at closure', () => {
  const [cornea, top, bottom, upper, lower] = eyes[0].children
  const count = ring(cornea.geometry)
  const end = cornea.geometry.attributes.position.count - count
  for (const feeling of [
    { alert: 1, pitch: 1, call: 1 },
    { alert: 0.43, pitch: -1 },
    { hiss: 1, earBack: 0.91, alert: -0.19 },
    { pleasure: 0.91 },
    { alert: -0.3, pitch: -1, hiss: 1, pleasure: 1 },
    { alert: 0, pitch: -1, hiss: 1 },
  ]) {
    let previous = Infinity
    for (let j = 0; j <= 10; j++) {
      face.pose({ ...feeling, blink: j / 10 })
      let area = 0
      for (let i = 0; i < count; i++) {
        const a = vertex(cornea, i),
          b = vertex(cornea, end + i)
        for (const [lid, p] of [
          [bottom, a],
          [top, b],
        ]) {
          const edge = vertex(lid, i)
          near(p.x, edge.x)
          near(p.y, edge.y)
          assert.ok(edge.z <= p.z)
        }
        near(a.distanceTo(vertex(lower, i)), 0)
        near(b.distanceTo(vertex(upper, i)), 0)
        assert.ok(b.y >= a.y - 1e-7)
        area += b.y - a.y
      }
      if (j === 0) assert.ok(area > 0.5 && cornea.visible)
      assert.ok(area <= previous)
      previous = area
    }
    near(previous, 0)
    assert.ok(eyes.every((g) => !g.children[0].visible))
  }
})

test('the mirrored eyes track in the same direction and react together to shade', () => {
  const pupils = eyes.map((g) => g.children[0].material.uniforms)
  function measure(focus, light) {
    face.pose({ t: 0.824, alert: 0.478, focus, light })
    const [a, b] = pupils
    near(a.dilation.value, b.dilation.value)
    near(a.aim.value.y, b.aim.value.y)
    return [a.aim.value.x, -b.aim.value.x, a.dilation.value]
  }
  const [l, r, bright] = measure(1, 1)
  const [p, q, dark] = measure(-1, 0.11)
  near(l - p, r - q)
  assert.ok(l > p && dark > bright)
})

test('flattening either ear moves its tip without moving the seam at the temple', () => {
  for (const side of ['L', 'R']) {
    const ear = part('pinna.' + side)
    const tip = ear.geometry.attributes.position.count - 1
    face.pose({ t: 1.04, alert: 0.9 })
    const atRest = vertex(ear, tip)
    const root = Array.from({ length: ring(ear.geometry) }, (_, i) => vertex(ear, i))
    for (let i = 0; i <= 12; i++) {
      face.pose({ t: i * 0.91, earBack: i / 12, focus: Math.cos(i) })
      for (const [j, p] of root.entries()) near(vertex(ear, j).distanceTo(p), 0)
    }
    const back = vertex(ear, tip)
    assert.ok(atRest.y - back.y > 0.46 && back.x > atRest.x)
  }
  const [l, r] = face.ears.map((e) => e.children[0])
  assert.equal(l.geometry, r.geometry)
  assert.notEqual(l.morphTargetInfluences, r.morphTargetInfluences)
})

test('a chirp, a hiss and a lick use different jaw shapes and show the right parts', () => {
  const skull = part('skull'),
    tongue = part('tongue')
  const fangs = [part('upperCanines'), part('lowerCanines')]
  face.pose({ call: 1 })
  assert.ok(!tongue.visible && fangs.every((m) => !m.visible))
  const chirp = skull.morphTargetInfluences.slice(0, 2)
  face.pose({ call: 1, hiss: 1 })
  assert.ok(!tongue.visible && fangs.every((m) => m.visible))
  assert.notDeepEqual(skull.morphTargetInfluences.slice(0, 2), chirp)
  face.pose({ pleasure: 1, curl: 0.218 })
  assert.ok(tongue.visible && fangs.every((m) => !m.visible))
  face.pose()
  assert.ok(!tongue.visible && fangs.every((m) => !m.visible))
})

test('a still frame reproduces the same expression after other expressions and small time steps', () => {
  const state = { t: 0.911, alert: 0.46, blink: 0.163, pitch: -0.32, focus: 0.131, call: 0.26 }
  function capture() {
    face.pose(state)
    const result = []
    face.node.traverse((obj) => {
      if (!obj.isMesh) return
      result.push(obj.visible, ...(obj.morphTargetInfluences ?? []))
      const { position } = obj.geometry.attributes
      if (position.usage === DynamicDrawUsage) result.push(position.array.slice())
      if (obj.material.isShaderMaterial) result.push(obj.material.uniforms.aim.value.toArray())
    })
    return result
  }
  const a = capture()
  face.pose({ t: 3.34, alert: 0.82, pleasure: 0.64, blink: 1 })
  face.pose({ ...state, t: 0.914, blink: 0.164 })
  assert.deepEqual(capture(), a)
})

test('the drape at rest preserves the foot mesh and releases when she stands up', () => {
  const { geometry: g, morphTargetInfluences: weights } = cat.skin
  const p = g.attributes.position
  for (const [i, pose] of [sleeping, nested, washing].entries()) {
    cat.pose({ t: 0.94, ...pose(1, 0.94, 1) })
    near(weights[i], 1)
    near(
      weights.reduce((a, b) => a + b),
      1,
    )
    const delta = g.morphAttributes.position[i]
    const normal = g.morphAttributes.normal[i]
    assert.equal(delta.count, p.count)
    assert.equal(normal.count, p.count)
    let moved = 0
    for (let j = 0; j < p.count; j++) {
      const len = Math.hypot(delta.getX(j), delta.getY(j), delta.getZ(j))
      assert.ok(Number.isFinite(len) && len < 0.29)
      if (p.getY(j) < 0.24) assert.equal(len, 0)
      if (len > 0.004) moved++
    }
    assert.ok(moved > 200)
    cat.pose({ t: 1.04, speed: 1.7 })
    assert.deepEqual(weights, [0, 0, 0])
  }
})

test('a fitted garment holds the resting belly while a hat leaves it free', () => {
  const prior = cat.wardrobe
  try {
    const fit = (isSkinnedMesh) => {
      cat.wardrobe = { live: [{ root: { isSkinnedMesh } }], pose() {} }
      cat.pose({ t: 1, ...sleeping(1, 1) })
      return cat.skin.morphTargetInfluences[0]
    }
    const free = fit(false)
    assert.ok(fit(true) < 0.2 * free)
    near(fit(false), free)
  } finally {
    cat.wardrobe = prior
    cat.pose({})
  }
})

test('far and close passes reuse expressions and restore all fine detail in a photo', () => {
  const cam = new PerspectiveCamera(35, 1, 0.01, 100)
  const renderer = { domElement: { height: 720 }, getRenderTarget: () => null }
  cat.pose({ t: 1.46, alert: 0.81 })
  cat.root.updateMatrixWorld(true)
  for (const name of ['skull', 'nose', 'pinna.L', 'pinna.R']) {
    const m = part(name),
      g = m.geometry
    const weights = m.morphTargetInfluences.slice()
    const at = (d, h = 0) => {
      cam.position.z = d
      cam.updateMatrixWorld(true)
      renderer.getRenderTarget = () => (h ? { height: h } : null)
      m.onBeforeRender(renderer, null, cam)
      return { ...g.drawRange }
    }
    const close = at(2)
    const far = at(14)
    assert.ok(far.count < close.count && far.start === close.count)
    assert.equal(far.start + far.count, g.index.count)
    assert.equal(far.count % 3, 0)
    assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
    assert.deepEqual(at(14, 2304), close)
    assert.deepEqual(m.morphTargetInfluences, weights)
  }
})
