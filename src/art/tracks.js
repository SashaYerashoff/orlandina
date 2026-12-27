import { vec } from './shape.js'
import { gravelAt } from './gravel.js'
import { contains } from '../play/routes.js'

// The field belongs to its platform. Four independent touchdown latches
// transfer marks to the local surface, including moving snow islands.
export class Tracks {
  constructor() {
    this.point = vec()
    this.last = Array(4).fill(null)
  }
  step(cat, p) {
    const floor = p.floor
    const garden = floor && gravelAt(floor)
    if (!garden || p.hidden || p.spin || !['snow', 'gravel'].includes(floor.kind)) {
      this.last.fill(null)
      return
    }
    cat.root.updateMatrix()
    for (let i = 0; i < 4; i++) {
      if (!i && p.scrape) continue
      const leg = cat.legs[i],
        joint = leg.joints[3]
      const h = joint.center.y
      if (leg.step.swing > 0.028 || h > 0.126) {
        this.last[i] = null
        continue
      }
      if (this.last[i] === floor) continue
      const at = this.point
      at.set(0, -0.077, -0.078).applyQuaternion(joint.frame).add(joint.center)
      at.applyMatrix4(cat.root.matrix)
      if (!contains(floor, at.x, at.z, -0.098)) continue
      this.last[i] = floor
      garden.mark(at.x, at.z, p.yaw + 0.038 * leg.s, leg.limb.front)
    }
  }
}
