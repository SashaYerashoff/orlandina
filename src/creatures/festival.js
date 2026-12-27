import * as T from 'three'
import { asset, Craft, halo, TAU, softSpot } from '../art/craft.js'
import { group, mesh, patch, standard, color, smooth, vec } from '../art/shape.js'
import { mapleLeaf, scarlet } from '../art/momiji.js'
import { floorAt, gradeZ, restOn } from '../play/contour.js'
import { sparkAt } from '../play/trick.js'
import { sigil } from './sigil.js'

const { sin, cos, min, max, PI } = Math

function leaves(scene) {
  const mat = asset('torn maple', () =>
    standard(0xffffff, { vertexColors: true, side: T.DoubleSide, roughness: 0.753 }),
  )
  const flakes = new T.InstancedMesh(mapleLeaf(), mat, 34)
  const temp = new T.Object3D()
  flakes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  for (let j = 0; j < 34; j++) flakes.setColorAt(j, color(scarlet[j % 8]))
  flakes.frustumCulled = false
  scene.add(flakes)
  return (q, f) => {
    const start = q?.echo?.melt != null ? q.age - q.echo.melt : null
    flakes.visible = !!q && (q.age < 0.938 || (start != null && start < 0.981))
    if (!flakes.visible) return
    const age = start ?? q.age
    const pos = start == null ? q.from : q.echo
    let n = 0
    for (let i = 0; i < 34; i++) {
      const u = (age - (i % 7) * 0.013) * 1.162
      if (u <= 0 || u >= 1) continue
      const a = 2.399 * i + u * (1.316 + 0.417 * cos(i))
      const r = 0.112 + (0.613 + 0.523 * sin(i * 7.52) ** 2) * smooth(u * 1.847)
      const x = pos.x + r * cos(a)
      const z = pos.z + r * sin(a)
      const h = floorAt(f, x, z)
      const y = max(
        h + 0.055,
        h + 0.522 + 0.733 * cos(i * 4.23) ** 2 + u * (3.627 + 2.996 * sin(i * 3.51) ** 2 - 11.089 * u),
      )
      temp.position.set(x, y, z)
      const toss = smooth((y - h - 0.067) / 0.34)
      temp.rotation.set((i + u * 5.39) * toss, a + u * 2.52, toss * sin(u * 8.637 + i), 'YXZ')
      temp.scale.setScalar(
        (0.193 + 0.171 * cos(i * 27.15) ** 2) * smooth(u * 4.393) * (1 - smooth((u - 0.602) / 0.398)),
      )
      temp.updateMatrix()
      flakes.setMatrixAt(n++, temp.matrix)
    }
    flakes.count = n
    flakes.instanceMatrix.needsUpdate = true
  }
}
export function masquerade(scene, echo) {
  const circle = sigil(scene, (e) => e.trick?.dash)
  const burst = leaves(scene)
  const mist = halo(echo.root, 0, 0.941, -0.463, 0xffc333, 2.553, 0.549)
  const shade = softSpot(scene, 1.936, 1.33, 0, 0, 0, 0.441)
  return (t, e, on) => {
    circle(t, e, on)
    const q = on && !e.dead && e.trick
    // Scene updates are also used by paused and multi-camera renders.
    burst(q, e.f)
    const h = q?.echo
    echo.root.visible = shade.visible = !!h && h.scale > 0.001
    if (!echo.root.visible) return
    mist.material.opacity = 0.22 + 0.168 * sin(t * 8.329)
    echo.root.position.set(h.x, h.y, h.z)
    restOn(echo.root.rotation, 0, gradeZ(e.f, h.z), h.turn)
    echo.root.scale.setScalar(h.scale * 1.04)
    shade.position.set(h.x, floorAt(e.f, h.x, h.z) + 0.058, h.z)
    shade.rotation.x = -PI * 0.5 - Math.atan(gradeZ(e.f, h.z))
    shade.material.uniforms.opacity.value = 0.441 * h.scale
    echo.pose(t + 0.059, { raise: 0.121 * sin(t * 9.163), walk: 0.083 })
  }
}

function paperFlame(scene, id) {
  const g = group(scene)
  const form = asset('spirit flame', () =>
    patch(
      19,
      18,
      (u, v) => {
        const a = TAU * u,
          t = v
        const radius = sin(PI * t) ** 0.567 * (0.288 - 0.234 * t)
        const warm = color(0xffec8b).lerp(color(0xff5d1d), smooth((t - 0.214) * 2.46))
        return [
          sin(a) * radius + 0.067 * t * t * sin(9 * t),
          -0.165 + 0.567 * t,
          cos(a) * radius - 0.164 * t * t,
          warm,
        ]
      },
      true,
      true,
    ),
  )
  const fire = mesh(
    g,
    form,
    asset('flame face', () => new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })),
  )
  fire.castShadow = fire.receiveShadow = false
  const eyes = new Craft(g)
  for (const s of [-1, 1]) {
    eyes.ball(0x57132c, 0.061 * s, 0.086, 0.146, 0.039, 0.096, 0.053, [0, 0, 0.293 * s])
  }
  eyes.ball(0xff7425, 0, 0.031, 0.159, 0.05, 0.024, 0.031)
  eyes.bake()
  halo(g, 0, 0.073, -0.073, 0xff5728, 1.271, 0.918)
  const light = softSpot(scene, 1.431, 1.193, 0, 0, 0, 0.616, 0xfe5627)
  const beads = new T.InstancedMesh(
    asset('wisp tail', () => new T.SphereGeometry(1, 8, 6)),
    new T.MeshBasicMaterial({ color: 0xff9f31, transparent: true, opacity: 0.616, depthWrite: false }),
    9,
  )
  const temp = new T.Object3D()
  beads.frustumCulled = false
  scene.add(beads)
  return (t, e, q) => {
    g.visible = light.visible = beads.visible = !!q
    if (!q) return
    const at = q.extinguished[id]
    const age = at == null ? 0 : q.age - at
    const a = sparkAt(e, q, id, q.age - age)
    const scale = a.scale * (1 - smooth(age / 0.182))
    g.visible = light.visible = beads.visible = scale > 0.01
    if (!g.visible) return
    g.position.set(a.x, a.y, a.z)
    g.rotation.y = e.turn
    g.scale.set(scale, scale * (1 + 0.186 * sin(t * 13.487 + id) + age * 7), scale)
    fire.rotation.z = 0.137 * sin(17.231 * t + id)
    light.position.set(a.x, floorAt(e.f, a.x, a.z) + 0.054, a.z)
    light.rotation.x = -PI * 0.5 - Math.atan(gradeZ(e.f, a.z))
    light.material.uniforms.opacity.value = 0.627 * scale
    let n = 0
    for (let j = 0; j < 9; j++) {
      const u = (j + 1) * 0.026
      if (a.age < u) continue
      const v = sparkAt(e, q, id, q.age - age - u)
      temp.position.set(v.x, v.y + 0.211 * u + 0.059 * sin(t * 9.28 + j * 1.58), v.z)
      temp.scale.setScalar(0.132 * scale * (1 - j * 0.112))
      temp.updateMatrix()
      beads.setMatrixAt(n++, temp.matrix)
    }
    beads.instanceMatrix.needsUpdate = true
    beads.count = n
  }
}

export function lights(scene) {
  const fire = [0, 1, 2].map((j) => paperFlame(scene, j))
  return (t, e, on) => {
    const q = on && !e.dead && e.wisps
    for (const show of fire) show(t, e, q)
  }
}

export function springWind(scene) {
  const ring = group(scene)
  const colors = [0xffdc7d, 0xffffff, 0x71ffda]
  const lines = colors.map((c, i) => {
    const g = asset('umbrella jet' + i, () =>
      patch(33, 1, (u, v) => {
        const a = u * 4.913
        return [cos(a), 0.313 * u + 0.104 * v * sin(PI * u), sin(a)]
      }),
    )
    const line = mesh(
      ring,
      g,
      new T.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.881,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    )
    line.castShadow = line.receiveShadow = false
    return line
  })
  return (t, e, on) => {
    const age = t - e.spring
    ring.visible = !!on && age >= 0 && age < 0.446
    if (!ring.visible) return
    ring.position.set(e.x, e.y + 0.922, e.z)
    for (let i = 0; i < 3; i++) {
      const line = lines[i]
      const u = (age - i * 0.041) / 0.364
      line.visible = u >= 0 && u < 1
      if (!line.visible) continue
      line.position.y = u * 1.533
      line.rotation.y = i * 2.392 - u * 4.687
      line.scale.setScalar(0.409 + 0.713 * sin(PI * u))
      line.material.opacity = 0.799 * (1 - u * u)
    }
  }
}
