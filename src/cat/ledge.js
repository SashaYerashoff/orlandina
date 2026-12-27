import { Euler, Vector3, Matrix4, Quaternion } from 'three'
import { floorAt, gradeX, gradeZ, restOn } from '../play/contour.js'
import { soles, courses } from '../play/slate.js'
import { mix, saturate } from './kinematics.js'
const e = new Euler(0, 0, 0, 'YXZ'),
  offset = new Vector3()
const matrix = new Matrix4(),
  alignment = new Quaternion(),
  inverse = new Quaternion()

// Keep each paw fixed in the moving ledge's coordinate frame. Rotate the
// sample set of real pad vertices to the surface normal, then find how
// high to place its joint so the lowest point is flush with that surface.
export function gripSurface(p, cat, state) {
  const h = p.hang,
    { to: f, u, scale, c, s } = h
  const shell = f.kind === 'tile' ? courses(f) : null
  cat.pads ??= soles(cat.skin.geometry, cat.legs)
  inverse.copy(cat.root.quaternion).invert()
  for (let j = 0; j < 4; j++) {
    const paw = state.feet[j]
    const gain = j < 2 ? 1 : saturate((u - 0.521) / 0.133)
    if (!gain) continue
    const yaw = 0.055 * (j % 2 ? -1 : 1)
    const wx = f.x + h.lipX + scale * (c * paw.x + (paw.z - h.q) * s)
    const wz = f.z + h.lipZ + scale * ((paw.z - h.q) * c - s * paw.x)
    restOn(e, gradeX(f), gradeZ(f, wz), h.yaw + yaw)
    e.x += paw.toe
    alignment.setFromEuler(e)
    const m = matrix.makeRotationFromQuaternion(alignment).elements
    let y = -Infinity
    const cloud = cat.pads[j]
    for (let i = 0; i < cloud.length; i += 3) {
      const x = cloud[i],
        dy = cloud[i + 1],
        z = cloud[i + 2]
      const X = wx + scale * (m[0] * x + m[4] * dy + m[8] * z)
      const Z = wz + scale * (m[2] * x + m[6] * dy + m[10] * z)
      const Y = scale * (m[1] * x + m[5] * dy + m[9] * z)
      const relief = shell ? shell.sample(X - f.x, Z - f.z) : f.kind === 'ice' ? 0.002 : 0
      y = Math.max(y, floorAt(f, X, Z) + relief - Y)
    }
    const lift = j < 2 ? paw.clearance : paw.y - 0.09092
    offset
      .set(wx - p.x, y + scale * lift - p.y, wz - p.z)
      .applyQuaternion(inverse)
      .divideScalar(scale)
    e.setFromQuaternion(alignment.premultiply(inverse), 'YXZ')
    paw.x = mix(paw.x, offset.x, gain)
    paw.y = mix(paw.y, offset.y, gain)
    paw.z = mix(paw.z, offset.z, gain)
    paw.yaw = (e.y - yaw) * gain
    paw.toe = mix(paw.toe, e.x, gain)
    paw.tilt = e.z * gain
  }
}
