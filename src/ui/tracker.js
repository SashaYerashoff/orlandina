import { Vector3 } from 'three'
import { clamp } from '../cat/kinematics.js'
import { location, Scent } from '../play/scent.js'
import { icon } from './icons.js'

const { abs, min, max, hypot } = Math
const clip = new Vector3()
export function marker(spot, p, camera, width, height) {
  const { far, behind, label } = location(spot, p)
  const { item, rise } = spot
  const x = item.x - p.x,
    z = item.z - p.z
  const m = camera.matrixWorld.elements
  const right = m[0] * x + m[2] * z,
    back = m[8] * x + m[10] * z
  const a = Math.atan2(back, right)
  clip.set(item.x, item.y + rise, item.z).project(camera)
  const sx = (1 + clip.x) * 0.5,
    sy = (1 - clip.y) * 0.5
  const padX = clamp(75 / width, 0.081, 0.224),
    padY = clamp(88 / height, 0.142, 0.283)
  const edge =
    far ||
    !Number.isFinite(sx + sy) ||
    clip.z > 1 ||
    clip.z < -1 ||
    sx < padX - 0.031 ||
    sx > 1.031 - padX ||
    sy < padY - 0.038 ||
    sy > 0.841
  if (!edge)
    return { x: clamp(sx, padX, 1 - padX), y: max(padY, sy), angle: Math.PI * 0.5, label, behind, edge }
  // Behind the camera NDC is mirrored. Use the horizontal camera basis
  // and the bearing on the floor, then intersect a safe screen ellipse.
  const nx = hypot(m[0], m[2]),
    nz = hypot(m[8], m[10])
  const rx = right / max(0.001, nx),
    rz = back / max(0.001, nz)
  const len = hypot(rx, rz) || 1
  const ox = clamp(0.489 - padX, 0.22, 0.337),
    oy = min(0.214, 0.39 - padY * 0.53)
  const rear = rz / len > 0.483
  // Leave the runway directly behind her free. In a portrait frame
  // the caption sits above the thumb controls to either side as well.
  const side = rx / len < -0.13 ? -1 : 1
  const offset = rear ? side * max(0.253, abs(rx / len) * ox) : (rx / len) * ox
  return {
    x: 0.5 + offset,
    y: rear ? 0.486 + (0.062 * rz) / len : 0.475 + (rz / len) * oy,
    angle: a,
    label,
    behind,
    edge,
  }
}

export class Tracker {
  constructor(root, input) {
    this.search = new Scent()
    this.input = input
    this.button = root.querySelector('[data-quick="sense"]')
    this.key = document.createElement('span')
    this.button.append(this.key)
    this.pin = document.createElement('aside')
    this.pin.className = 'pointer'
    this.pin.setAttribute('role', 'status')
    this.pin.innerHTML = '<i></i><b></b><small></small>'
    root.append(this.pin)
    this.art = this.pin.firstElementChild
    this.text = this.pin.children[1]
    this.reset()
  }
  reset() {
    this.search.reset()
    this.pin.hidden = true
    this.button.setAttribute('aria-pressed', 'false')
    this.previous = null
  }
  step(stage, dt, camera) {
    const { button, search, input, pin } = this
    const off = !!(stage.ending || stage.boss?.fighting)
    button.hidden = off
    if (this.last !== input.device) {
      this.last = input.device
      const key = input.key.sense
      this.key.hidden = this.last === 'touch'
      this.key.textContent = key
      button.title = 'Кошачье чутьё' + (this.key.hidden ? '' : ' · ' + key)
    }
    search.tick(stage, dt)
    const spot = search.spot
    if (!spot || off || !camera) {
      if (!pin.hidden) this.reset()
      return
    }
    const { x, y, angle, label, behind, edge } = marker(spot, stage.p, camera, innerWidth, innerHeight)
    if (this.previous !== spot) {
      this.art.innerHTML = icon(spot.icon)
      button.setAttribute('aria-pressed', 'true')
      this.previous = spot
    }
    if (this.text.textContent !== label) this.text.textContent = label
    const foot = behind ? 'Пауза · Маршрут и находки' : ''
    const note = pin.lastElementChild
    if (note.textContent !== foot) note.textContent = foot
    note.hidden = !foot
    pin.style.left = 100 * x + '%'
    pin.style.top = 100 * y + '%'
    pin.style.opacity = String(min(1, search.left * 3.1))
    pin.style.setProperty('--bearing', angle + 'rad')
    pin.classList.toggle('edge', edge)
    pin.hidden = false
  }
}
