import { prepareSeat } from '../src/cat/maz.js'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { LoftView, homeTextures } from '../src/world/loftView.js'
import { Loft } from '../src/play/loft.js'
import { Collection } from '../src/core/collection.js'
import { preload } from '../src/art/craft.js'
import { makeCat } from '../src/cat/rig.js'
const profile = new Collection()
const opts = new URL(location.href).searchParams
if (opts.has('full')) profile.placed = [361, 385, 401, 144]
const stage = new Loft(profile)
const [cat] = await Promise.all([makeCat(), prepareSeat(), preload(homeTextures)])
const room = new LoftView(stage, cat)
const camera = new T.PerspectiveCamera(42, innerWidth / innerHeight, 0.04, 140)
const gl = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
gl.setSize(innerWidth, innerHeight)
gl.toneMapping = T.ACESFilmicToneMapping
gl.toneMappingExposure = 1.04
gl.shadowMap.enabled = true
gl.shadowMap.type = T.PCFShadowMap
document.body.append(gl.domElement)
const controls = new OrbitControls(camera, gl.domElement)
function view(pos = [-0.21, 2.81, 10.32], aim = [0, 2.351, -3.39], fov = 34, t = 1.75, pose) {
  camera.position.set(...pos)
  camera.fov = fov
  camera.updateProjectionMatrix()
  controls.target.set(...aim)
  controls.update()
  stage.time = stage.p.t = t
  Object.assign(stage.p, pose)
  room.step(0.1)
  gl.render(room.scene, camera)
  return [gl.info.render.calls, gl.info.render.triangles]
}
window.loft = { stage, room, gl, camera, cat, view }
view()
if (!opts.has('fixed'))
  gl.setAnimationLoop((ms) => {
    stage.time = stage.p.t = ms * 0.001
    controls.update()
    room.step(0.016)
    gl.render(room.scene, camera)
  })
