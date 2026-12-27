import * as T from 'three'
import { clamp } from '../cat/kinematics.js'
import { compose } from './cameraman.js'
import { TravelLens } from './look.js'

const { min, max, sin, cos, atan2, hypot, PI, tan, exp, abs } = Math
const centerOf = (node) => node.getWorldPosition(new T.Vector3())
const forward = (node) => new T.Vector3(0, 0, -1).transformDirection(node.matrixWorld)
const bearing = (node) => {
  const v = forward(node)
  return atan2(v.x, v.z)
}
const narrow = (aspect) => max(1, 1.396 / aspect)
export function pictureSize(w, h, quality) {
  const landscape = w > h
  const major = max(w, h),
    minor = min(w, h)
  const maxPixels = quality === 'high' ? 4350000 : quality === 'medium' ? 2420000 : 1620000
  const high = quality === 'high' ? 2560 : 1920
  const scale = min(high / major, Math.sqrt(maxPixels / (w * h)))
  const a = Math.round(major * scale),
    b = max(1, Math.round(minor * scale))
  return landscape ? [a, b] : [b, a]
}

// Independent camera. No call to the world simulation or its animation
// methods is necessary, so the very same frame can be photographed repeatedly.
export class Photograph {
  constructor(game) {
    this.game = game
    const { stage, view, cat, follow } = game
    this.camera = follow.camera.clone()
    this.origin = new T.Vector3(stage.p.x, stage.p.y, stage.p.z)
    this.focus = new T.Vector3()
    this.anchor = new T.Vector3()
    this.pivot = new T.Vector3()
    this.shift = new T.Vector3()
    this.local = new T.Vector3()
    this.size = new T.Vector2()
    this.card = false
    this.needsDraw = true
    this.initial = follow.camera.clone()
    this.heading = bearing(cat.root)
    this.silhouettes = (cat.occluders ?? []).map((o) => [o, o.visible])
    for (const [o] of this.silhouettes) o.visible = false
    const head = cat.face.node
    const scale = cat.root.scale.x
    const loft = stage.id === -1
    const p = stage.p
    this.floor = stage.dream
      ? p.y - 1.08
      : loft
        ? 0.138
        : max(-0.031, min(p.y - 0.271, p.lastGround.y + 0.163))
    this.spots = ['Момент', 'Орландина', 'Портрет']
    this.angles = [
      null,
      {
        at: this.origin.clone().add(new T.Vector3(0, 1.16 * scale, 0)),
        yaw: this.heading - 0.993,
        pitch: 0.174,
        span: 3.819 * scale,
        fov: 36.4,
        detail: 0.62,
      },
      this.face(head, head.getWorldScale(new T.Vector3()).x),
    ]
    if (view.maz) {
      this.spots.push('Маз')
      this.angles.push(this.face(view.maz.face.node, view.maz.root.getWorldScale(new T.Vector3()).x, true))
    }
    if (stage.boss?.fighting && !stage.boss.dead) {
      const b = stage.boss
      const at = new T.Vector3(b.x, b.y + 1.417, b.z)
      this.spots.push('Поединок')
      const a = this.origin.clone().add(new T.Vector3(0, 0.761, 0))
      const size = at.distanceTo(a)
      const side = atan2(at.x - a.x, at.z - a.z)
      this.angles.push({
        at: at.lerp(a, 0.5),
        yaw: side + 1.37,
        pitch: 0.28,
        span: max(5.23, 3.988 + size * 0.519),
        fov: 48.2,
        detail: 0.331,
      })
    }
    this.select(0)
  }
  face(head, scale, maz = false) {
    const aim = centerOf(head)
    const v = forward(head)
    return {
      at: aim.addScaledVector(v, 0.139 * scale).add(new T.Vector3(0, 0.081 * scale, 0)),
      yaw: bearing(head) + (maz ? 0.339 : -0.289),
      pitch: clamp(0.092 + 0.6 * v.y, -0.086, 0.389),
      span: (maz ? 1.969 : 1.829) * scale,
      fov: 30.3,
      detail: 1,
    }
  }
  select(i) {
    const count = this.spots.length
    this.index = (i + count) % count
    const pose = this.angles[this.index]
    this.shift.set(0, 0, 0)
    if (!pose) {
      const { follow } = this.game
      const cam = this.initial
      // Put the orbit centre below the crosshairs at the cat's depth,
      // preserving the composition of the follow camera on entry.
      const centre = this.origin.clone()
      centre.y += this.game.cat.root.scale.x * 1.12
      const f = cam.getWorldDirection(new T.Vector3())
      const d = max(0.4, centre.clone().sub(cam.position).dot(f))
      this.pivot.copy(cam.position).addScaledVector(f, d)
      this.anchor.copy(this.pivot)
      this.yaw = atan2(-f.x, -f.z)
      this.pitch = atan2(-f.y, hypot(f.x, f.z))
      this.distance = d
      this.fov = cam.fov
      this.detail = follow.portrait
    } else {
      this.pivot.copy(pose.at)
      this.anchor.copy(pose.at)
      this.yaw = pose.yaw
      this.pitch = pose.pitch
      this.distance =
        (pose.span / (2 * tan((pose.fov * PI) / 360))) * min(2.06, Math.sqrt(narrow(this.game.aspect)))
      this.fov = pose.fov
      this.detail = pose.detail
    }
    this.baseline = this.distance
    this.portrait = this.detail
    this.custom = false
    if (pose && (this.index < 3 || this.game.view.maz)) {
      const cat = this.index === 3 ? this.game.view.maz : this.game.cat
      this.loss = compose(this, pose, cat)
    } else this.frame()
  }
  move(yaw = 0, pitch = 0, zoom = 0, dx = 0, dy = 0) {
    if (!(yaw || pitch || zoom || dx || dy)) return
    this.custom = true
    const scale = 2 * this.distance * tan((this.fov * PI) / 360)
    if (dx || dy) {
      this.local.set(-dx * scale, dy * scale, 0).applyQuaternion(this.camera.quaternion)
      this.shift.add(this.local).clampLength(0, 6.136)
    }
    this.yaw += yaw
    this.pitch = clamp(this.pitch + pitch, -1.029, 1.46)
    if (zoom) this.distance = clamp(this.distance * exp(zoom), 0.619, max(12.81, this.baseline * 1.217))
    this.frame()
  }
  frame() {
    const cam = this.camera
    const { yaw: a, pitch: b, distance: d } = this
    this.pivot.copy(this.anchor).add(this.shift)
    cam.position.set(d * sin(a) * cos(b), d * sin(b), d * cos(a) * cos(b)).add(this.pivot)
    if (this.game.stage.id === -1) {
      cam.position.x = clamp(cam.position.x, -8.25, 8.25)
      cam.position.z = max(-6.144, cam.position.z)
      cam.position.y = min(cam.position.y, 9.847 - 0.747 * abs(cam.position.x))
    }
    cam.position.y = max(cam.position.y, this.floor)
    this.focus.copy(this.pivot)
    if (cam.position.distanceToSquared(this.focus) < 0.003) cam.position.z += 0.111
    cam.lookAt(this.focus)
    cam.aspect = this.game.aspect
    cam.fov = this.fov
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    this.needsDraw = true
  }
  render(gl) {
    const { game } = this
    if (this.camera.aspect !== game.aspect) this.frame()
    game.view.reverse?.(this.camera.position.z < 7.34 && this.focus.z > this.camera.position.z - 1.947)
    if (game.quality === 'high') {
      game.lens ??= new TravelLens(gl)
      game.lens.render(gl, game.view.scene, this, game.stage.id)
    } else gl.render(game.view.scene, this.camera)
  }
  capture() {
    const { game } = this
    const { gl, canvas, quality } = game
    const result = document.createElement('canvas')
    const [w, h] = pictureSize(canvas.clientWidth, canvas.clientHeight, quality)
    const old = gl.getSize(this.size)
    const pixelRatio = gl.getPixelRatio()
    result.width = w
    result.height = h
    try {
      gl.setDrawingBufferSize(w, h, 1)
      this.render(gl)
      result.getContext('2d', { alpha: false }).drawImage(canvas, 0, 0)
    } finally {
      gl.setDrawingBufferSize(old.x, old.y, pixelRatio)
      this.render(gl)
    }
    return result
  }
}
