import { ringingPost } from '../art/belltower.js'
import * as T from 'three'
import { color, group, mesh, standard, vec } from '../art/shape.js'
import { Craft, asset, finish, geometry, halo, TAU, softSpot } from '../art/craft.js'
import { carton, cartonTilt, brass, glint, honey, miniChair, walnut } from '../art/props.js'
import { clearView } from '../art/cutaway.js'
import { gradeX, gradeZ, restOn } from '../play/contour.js'
import { brick, brickGeometry } from '../art/blocks.js'
import { displayOutfit } from '../cat/wardrobe.js'
import { laundrySwing } from './linen.js'
import { RewardFX, throwBoards, visibility, answerPlaque } from './rewards.js'
import { hash } from '../core/catalog.js'

const { sin, cos, PI } = Math
const dyes = [0xd80512, 0x00a7bb, 0xffbf02, 0x02c783, 0xff4a63, 0x379bfd]
function crate(parent, it) {
  const c = new Craft(parent, it.x, it.y, it.z)
  c.box(0x9a4f26, 0, 0, 0, 0.92, 0.897, 0.914, 0, 'oak')
  for (const s of [-1, 1]) {
    for (const n of [-1, 0, 1]) {
      c.box(honey, 0.296 * n, 0, 0.457 * s, 0.275, 0.855, 0.038, 0, 'oak')
      c.box(0xb3622a, 0.449 * s, 0, 0.296 * n, 0.047, 0.865, 0.277, 0, 'oak')
    }
    for (const t of [-1, 1]) {
      c.bar(0xdc8439, 0, 0.391 * s, 0.458 * t, 1, 0.141, 0.129)
      c.bar(0xda853c, 0.448 * t, 0.391 * s, 0, 0.137, 0.14, 0.903)
      c.bar(0xcb7333, 0.426 * s, 0, 0.463 * t, 0.124, 0.767, 0.127)
      c.bar(0xedaa51, 0, 0, 0.468 * t, 0.971, 0.133, 0.071, [0, 0, s * 0.799])
      c.ball(0x402a23, 0.406 * s, 0.385 * t, 0.527, 0.064, 0.066, 0.028, 0, 'bronze')
    }
    c.bar(0x924e27, s * 0.17, 0.459, 0, 0.227, 0.051, 0.907)
  }
  c.box(0xda3029, 0, 0.063, 0.53, 0.423, 0.244, 0.045)
  for (let n = -1; n <= 1; n++) c.box(0xe83e2c, 0.133 * n, 0.205, 0.536, 0.091, 0.062, 0.047)
  c.bake()
  softSpot(c.node, 2.184, 2.12, 0, -0.496, 0, 0.63)
  return c.node
}
function pool(parent, g, m, count) {
  const b = new T.InstancedMesh(g, m, count)
  b.frustumCulled = false
  b.count = 0
  b.instanceMatrix.setUsage(T.DynamicDrawUsage)
  b.receiveShadow = true
  parent.add(b)
  return b
}
function charm() {
  return new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
    varying vec2 offset;
    varying vec3 tint;
    void main(){
       vec4 pos=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
       offset=uv*2.-1.;
       pos.xy+=instanceMatrix[0][0]*position.xy;
       pos.z-=.122;
       tint=instanceColor*(1.-smoothstep(17.,31.,-pos.z));
       gl_Position=projectionMatrix*pos;
    }`,
    fragmentShader: `
    varying vec2 offset;varying vec3 tint;
    void main(){
      float r=dot(offset,offset);
      float halo=exp(-4.18*r)*.644+exp(-10.*r)*.279;
      gl_FragColor=vec4(tint,halo*(1.-smoothstep(.68,1.,r)));
      #include <colorspace_fragment>
    }`,
  })
}
export class Pickups {
  constructor(parent, level) {
    this.level = level
    this.rewards = new RewardFX(parent)
    this.boards = new Map()
    const mat = standard(0xffffff, {
      roughness: 0.262,
      metalness: 0.056,
      emissive: 0x240702,
      emissiveIntensity: 0.39,
    })
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float fresnel=1.-clamp(dot(normalize(vViewPosition), normal),0.,1.);
        outgoingLight+=vec3(1.13,.731,.491)*pow(fresnel,3.396)+.196*diffuseColor.rgb;
        #include <opaque_fragment>
      `,
      )
    }
    const cluster = group(parent)
    cluster.renderOrder = 3
    this.parts = pool(cluster, brickGeometry(), mat, level.items.length)
    this.parts.castShadow = true
    const light = asset(
      'spark',
      () =>
        new T.MeshBasicMaterial({
          color: 0xfff1a4,
          transparent: true,
          opacity: 0.93,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
    )
    this.shine = pool(
      parent,
      asset('diamond', () => new T.OctahedronGeometry(0.5)),
      light,
      level.items.length * 2,
    )
    this.glow = pool(parent, geometry('paper'), charm(), level.items.length)
    this.glow.setColorAt(0, new T.Color())
    this.glow.receiveShadow = false
    this.node = new T.Object3D()
    for (const [index, it] of level.items.entries()) {
      it.index = index
      it.tint = color(it.kind === 'answer' ? 0xffd833 : it.kind === 'secret' ? 0xb747ff : dyes[index % 3])
      it.glow = it.tint
        .clone()
        .lerp(color(0xffda73), 0.292)
        .multiplyScalar(it.kind === 'answer' ? 2.17 : 0.639)
      it.box = it.kind === 'crate' && !it.collected ? crate(parent, it) : null
      if (it.kind === 'answer') {
        this.number = answerPlaque(parent)
        this.number.visible = false
      }
    }
  }
  event(name, arg, stage) {
    const { p, time } = stage
    if (name === 'piece') this.rewards.take(time, p, arg)
    if (name === 'break' && arg?.box)
      this.boards.set(arg, { start: time, draw: throwBoards(arg.box, arg, p) })
  }
  step(t, player, camera) {
    this.rewards.step(t, player)
    if (this.number) this.number.visible = false
    const { node, parts, shine, glow } = this
    parts.count = shine.count = glow.count = 0
    for (const it of this.level.items) {
      const visible = (!it.collected || it.anim > 0) && it.z < player.z + 6 && it.z > player.z - 38
      if (it.box) {
        it.box.position.set(it.x, it.y - 0.056, it.z)
        restOn(it.box.rotation, gradeX(it.f), gradeZ(it.f, it.z))
        const board = this.boards.get(it)
        if (board) {
          if (!board.draw(t - board.start)) this.boards.delete(it)
        } else it.box.visible = visible && !it.collected
        continue
      }
      if (!visible) continue
      const phase = t + it.seed * 4
      const special = it.kind === 'answer'
      const weight = (it.collected ? it.anim : 1) * visibility(it, player, camera)
      if (weight < 0.178 && it.collected) continue
      const scale = (special ? 0.286 : 0.164) * weight
      const dy = Math.sin(phase * 3.721) * 0.091 + (it.collected ? 1.33 * (1 - it.anim) : 0)
      node.position.set(it.x, it.y + dy, it.z)
      if (it.collected) {
        const r = 1 - it.anim
        const rise = 1 - (1 - r) ** 2
        node.position.x += (player.x - it.x) * r
        node.position.y += (player.y + 2.244 - node.position.y) * rise
        node.position.z += (player.z - it.z) * r
      }
      node.rotation.set(
        0.103 * sin(phase * 2.7),
        special ? -0.35 + 0.361 * sin(phase * 2.982) : t * 1.632 + 0.633 * it.seed,
        0.093 * cos(phase * 2.612),
      )
      node.scale.setScalar(scale)
      if (special) {
        this.number.visible = true
        this.number.position.copy(node.position)
        this.number.quaternion.copy(node.quaternion)
        this.number.scale.copy(node.scale)
      }
      node.updateMatrix()
      parts.setMatrixAt(parts.count, node.matrix)
      parts.setColorAt(parts.count, it.tint)
      parts.count++
      node.rotation.set(0, 0, 0)
      node.scale.setScalar(scale * (6.37 + 0.53 * sin(phase * 4.137)))
      node.updateMatrix()
      glow.setMatrixAt(glow.count, node.matrix)
      glow.setColorAt(glow.count++, it.glow)
      const a = Math.max(0, cos(phase * 3.26)) ** 5 * weight
      if (a > 0.063) {
        node.position.x += 0.22
        node.position.y += 0.113
        node.rotation.set(0, 0, 0.21)
        node.scale.set(0.071 * a, 0.423 * a, 0.074 * a)
        node.updateMatrix()
        shine.setMatrixAt(shine.count++, node.matrix)
        node.scale.set(0.334 * a, 0.059 * a, 0.074 * a)
        node.updateMatrix()
        shine.setMatrixAt(shine.count++, node.matrix)
      }
    }
    parts.instanceMatrix.needsUpdate = shine.instanceMatrix.needsUpdate = true
    if (parts.instanceColor) parts.instanceColor.needsUpdate = true
    if (glow.instanceColor) glow.instanceColor.needsUpdate = true
    glow.instanceMatrix.needsUpdate = true
  }
}
function checkpoint(node) {
  const b = new Craft(node)
  b.put('pot', walnut, 0, 0.112, 0, 0.322, 0.218, 0.323)
  b.post(0x965329, [0, 0.111, 0], [0, 2.38, 0], 0.094, 'oak')
  b.put('pole', brass, 0, 0.231, 0, 0.169, 0.086, 0.16, 0, 'foil')
  b.ball(glint, 0, 2.381, 0, 0.171, 0.171, 0.171, 0, 'foil')
  b.bake()
  const flag = new Craft(node, 0, 1.836, 0)
  flag.box(0xef3533, 0.492, 0, 0, 0.963, 0.682, 0.062, -0.14, 'velvet')
  for (let j = 0; j < 4; j++) {
    const a = PI * (j / 3 - 0.5) * 0.81
    for (const offset of [0.128, -0.048])
      flag.ball(
        0xffedc9,
        0.49 + 0.169 * sin(a),
        -0.051 + 0.182 * cos(a),
        offset + 0.018 * sin(a),
        0.073,
        0.099,
        0.034,
      )
  }
  for (const offset of [0.128, -0.048]) flag.ball(0xffe6c1, 0.49, -0.072, offset, 0.26, 0.18, 0.047)
  flag.bake()
  b.node.userData.eaves = flag.node.userData.eaves = 'fixture'
  clearView(node)
  return (t) => (flag.node.rotation.y = 0.266 * sin(t * 3))
}
function returnGate(node, stage) {
  const b = new Craft(node)
  for (const s of [-1, 1]) {
    b.box(0x82421a, s * 1.333, 1.489, 0, 0.176, 3.187, 0.365)
    b.box(brass, s * 1.33, 1.486, 0.183, 0.124, 3.42, 0.117, 0, 'foil')
    b.box(0xa04d2c, 0, 1.525 * (s + 1), 0, 2.811, 0.153, 0.362)
    b.box(glint, 0, 1.524 * (s + 1), 0.101, 2.79, 0.112, 0.271, 0, 'foil')
    b.ball(brass, s * 1.323, 3.059, 0.063, 0.233, 0.233, 0.233, 0, 'foil')
  }
  b.box(0x157179, 0, 1.503, 0, 2.656, 3, 0.091, 0, 'glaze')
  b.box(0xfff6d2, 0, 1.167, 0.167, 0.943, 0.841, 0.14)
  for (const s of [-1, 1]) b.box(0xffb538, s * 0.31, 1.789, 0.166, 0.937, 0.161, 0.173, [0, 0, -s * 0.691])
  b.box(0x8e5e3b, 0, 1, 0.252, 0.293, 0.51, 0.096)
  b.bake()
  const glow = halo(node, 0, 1.5, 0.383, 0xb7fff6, 5.86)
  return (t) => {
    node.visible = stage.boss.dead && !stage.ending
    glow.material.opacity = 0.52 + 0.152 * sin(t * 3.112)
  }
}

function laser(node, m) {
  const effect = halo(node, 0, 0.01, 0, 0xff1406, 0.921, 0.88)
  const dot = mesh(node, geometry('berry'), new T.MeshBasicMaterial({ color: 0xff1a10, toneMapped: false }))
  dot.scale.set(0.152, 0.065, 0.152)
  return (t, p) => {
    const r = (t * 0.39) % 1,
      dx = m.to.x - m.x,
      dz = m.to.z - m.z
    if (m.seal && !m.open) {
      const tick = Math.sin(6.11 * t)
      node.position.set(m.x + 0.256 * tick, m.y + 0.096, m.z + 0.163 * cos(4.723 * t))
    } else node.position.set(m.x + dx * r, m.y + 0.146 + sin(PI * r) * 1.58 + 0.54 * r, m.z + dz * r)
    effect.material.opacity = 0.72 + 0.25 * cos(t * 6)
    node.visible = !m.to.seen
  }
}
export function localMarker(parent, m, stage) {
  const node = group(parent, m.x, m.y, m.z)
  let pose
  switch (m.type) {
    case 'save':
      pose = checkpoint(node)
      break
    case 'clothing':
      pose = displayOutfit(node, m)
      break
    case 'bell':
      pose = ringingPost(node, m)
      break
    case 'box':
      carton(node, 0, 0, 0)
      pose = () => cartonTilt(node, m)
      break
    case 'chair': {
      const s = miniChair(node, m.chair + 3 * stage.id, 0.782)
      halo(node, 0, 0.72, 0, 0xffed81, 1.667, 0.47)
      pose = (t) => {
        s.rotation.y = t * 1.49
        s.position.y = 0.304 + sin(t * 3.54) * 0.146
      }
      break
    }
    case 'swing':
      pose = laundrySwing(node, m)
      break
    case 'laser':
      pose = laser(node, m)
      break
    case 'exit':
      pose = returnGate(node, stage)
      break
    default:
      node.removeFromParent()
      return null
  }
  return (t, p) => {
    node.visible = !m.gone && m.z < p.z + 7 && m.z > p.z - 37
    if (node.visible) {
      if (m.type === 'clothing') {
        const near = p.rest?.m.f === m.f
        const size = near ? Math.max(0.0001, 1 - p.rest.time / 0.499) : 1
        const k = size < node.scale.x ? 1 : 0.17
        node.scale.setScalar(node.scale.x + (size - node.scale.x) * k)
        if (node.scale.x < 0.003) node.visible = false
      }
      node.position.set(m.x, m.y, m.z)
      pose?.(t, p)
    }
  }
}
