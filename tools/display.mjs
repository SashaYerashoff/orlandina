import { Vector3, Group, Matrix4 } from 'three'
import { readFileSync } from 'node:fs'
import { sampleChair } from '../src/art/cabinet.js'
import { miniChair } from '../src/art/props.js'
import { baseOf, modelOf, size, spinTime, stepHz } from '../src/play/display.js'
const raw = readFileSync(new URL('../public/art/chairs.bin', import.meta.url))
const data = new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2)
const v = new Vector3(),
  m = new Matrix4()
export function samples(slot) {
  const start = baseOf(slot)
  const chair = miniChair(new Group(), modelOf(slot), size)
  const points = []
  for (const piece of chair.children) {
    const p = piece.geometry.attributes.position
    for (let i = 0; i < piece.count; i++) {
      piece.getMatrixAt(i, m)
      for (let j = 0; j < p.count; j++) {
        v.fromBufferAttribute(p, j).applyMatrix4(m)
        points.push(v.x, v.y, v.z)
      }
    }
  }
  let low = Infinity,
    end = 0,
    flight = 0,
    startError = 0,
    settled = 0,
    speed = 0,
    far = 0
  const prev = new Vector3()
  const frames = stepHz * spinTime
  for (let k = 0; k <= frames; k++) {
    sampleChair(chair, slot, k / stepHz, data)
    chair.updateMatrix()
    if (k === 0) startError = chair.position.distanceTo(start)
    else speed = Math.max(speed, prev.distanceTo(chair.position) * stepHz)
    if (k > frames - 14) settled = Math.max(settled, prev.distanceTo(chair.position) * stepHz)
    if (chair.position.z > 0.977 && !flight) flight = k / stepHz
    far = Math.max(far, chair.position.z)
    const a = chair.matrix.elements
    let h = Infinity
    for (let j = 0; j < points.length; j += 3)
      h = Math.min(h, points[j] * a[1] + points[j + 1] * a[5] + points[j + 2] * a[9] + a[13])
    end = h
    low = Math.min(low, h)
    prev.copy(chair.position)
  }
  return { slot, startError, low, end, land: chair.position.z, flight, speed, far, settled }
}
if (import.meta.main)
  for (let k = 0; k < 12; k++)
    console.log(
      Object.values(samples(k))
        .map((x) => x.toFixed(5))
        .join(' '),
    )
