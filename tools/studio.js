import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { assembly } from '../src/art/blocks.js'
import { makeMaz, makeWalkingMaz, prepareSeat } from '../src/cat/maz.js'
import { makeCat } from '../src/cat/rig.js'
import * as expressions from '../src/cat/acting.js'
const opts = new URL(location.href).searchParams
const stage = new T.Scene()
stage.background = new T.Color(0x134e5e)
const cam = new T.PerspectiveCamera(26, innerWidth / innerHeight, 0.02, 60)
const gl = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
gl.setSize(innerWidth, innerHeight)
gl.shadowMap.enabled = true
gl.shadowMap.type = T.PCFShadowMap
gl.toneMapping = T.ACESFilmicToneMapping
gl.toneMappingExposure = 1.03
document.body.append(gl.domElement)
const controls = new OrbitControls(cam, gl.domElement)
function view(angle = 45, d = 5.8, h = 1.03, tilt = 0.155, z = -0.06, x = 0) {
  const a = (angle * Math.PI) / 180
  cam.position.set(x + Math.sin(a) * d, h + Math.sin(tilt) * d, z - Math.cos(a) * d)
  controls.target.set(x, h, z)
  controls.update()
}
view()
const fill = new T.HemisphereLight(0xfff8ef, 0xffd0c0, 0.94)
stage.add(fill)
function sun(col, str, x, y, z, shadow = false) {
  const key = new T.DirectionalLight(col, str)
  key.position.set(x, y, z)
  key.castShadow = shadow
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 0.05, far: 16 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.007
  key.shadow.bias = -0.00015
  key.shadow.radius = 5
  stage.add(key)
}
sun(0xffeee0, 2.68, -4, 4, -3, true)
sun(0xffcf9e, 4.6, -1, 2.7, 4)
sun(0xbad9ff, 1.35, 5, 1, -1)
const floor = new T.Mesh(
  new T.PlaneGeometry(200, 200),
  new T.MeshStandardMaterial({ color: 0x1e6670, roughness: 0.7 }),
)
stage.fog = new T.Fog(0x134e5e, 7.3, 18)
const contact = new T.Mesh(
  new T.PlaneGeometry(1.54, 2.87),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 v; void main(){gl_FragColor=vec4(.02,.025,.08,.56*exp(-20.*dot(v-.5,v-.5)));}',
  }),
)
contact.rotation.x = -Math.PI * 0.5
contact.position.y = 0.003
stage.add(contact)
floor.rotation.x = -Math.PI / 2
floor.receiveShadow = true
stage.add(floor)
const [cat] = await Promise.all([makeCat(), prepareSeat()])
stage.add(cat.root)
const maz = makeMaz(stage)
maz.root.visible = false
const walker = await makeWalkingMaz(stage)
let state = { t: 0, look: 0.27 }
function frame(q = {}) {
  walker.root.visible = !!q.mazMove
  if (q.mazMove) walker.pose(q)
  cat.root.visible = !q.mazMove && !q.maz && !q.models
  maz.root.visible = !!q.maz
  if (q.maz) maz.pose(q.t, q.look)
  cat.wardrobe.wear(q.outfit ?? '')
  cat.pose({ ...state, ...q, ...(q.acting ? expressions[q.acting](...q.args) : {}) })
  controls.update()
  gl.render(stage, cam)
  return [gl.info.render.calls, gl.info.render.triangles]
}
const models = new T.Group()
stage.add(models)
function showSets(n = -1, ratio = 1, doors) {
  cat.root.visible = false
  models.clear()
  if (n < 0) {
    for (let i = 0; i < 4; i++) {
      const b = assembly(models, i, { side: 2.55 })
      b.root.position.set(
        -Math.sign((i % 2) - 0.5) * 1.47,
        Math.floor(i / 2) * 1.7,
        Math.floor(i / 2) * 1.73 - 0.8,
      )
      b.root.rotation.y = -0.32
      b.build(Math.round(b.data.length * ratio), doors)
    }
    view(180, 12.25, 1.52, 0.46, 0.13)
  } else {
    const b = assembly(models, n, { side: 3.26 })
    b.build(Math.round(b.data.length * ratio), doors)
    view(158, 7.88, 0.86, 0.4, 0.15)
  }
  return frame({ models: true })
}
window.studio = { cam, gl, cat, stage, view, frame, showSets, set: (o) => Object.assign(state, o) }
window.addEventListener('resize', () => {
  cam.aspect = innerWidth / innerHeight
  cam.updateProjectionMatrix()
  gl.setSize(innerWidth, innerHeight)
  frame()
})
if (!opts.has('fixed')) {
  gl.setAnimationLoop((ms) => {
    const t = ms * 0.001
    frame({
      t,
      phase: t * 1.6,
      speed: opts.has('walk') ? 2 : 0,
      blink: Math.max(0, 1 - Math.abs((t % 4) - 0.6) * 11),
      alert: 0.3 + 0.27 * Math.sin(t * 2),
    })
  })
} else frame()
