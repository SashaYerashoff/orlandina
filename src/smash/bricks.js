import { reach } from './fracture.js'
import { Quaternion } from 'three'
import { assembly } from '../art/blocks.js'
import { group, vec } from '../art/shape.js'
import { saturate } from '../cat/kinematics.js'
import { hash } from '../core/catalog.js'

const q = new Quaternion(),
  nextQ = new Quaternion()
const pos = vec(),
  nextP = vec(),
  yAxis = vec(0, 1, 0)
function blend(from, to, t, k = 0) {
  pos.fromArray(from, k).lerp(nextP.fromArray(to, k), t)
  q.fromArray(from, k + 3).slerp(nextQ.fromArray(to, k + 3), t)
}
export class FlyingBricks {
  constructor(parent, plan, quality) {
    this.plan = plan
    this.root = group(parent)
    this.count = 0
    this.finished = false
    this.groups = plan.sets.map((section) => {
      const builder = assembly(this.root, section.i, {
        built: 0,
        detail: quality === 'low' ? 'simple' : 'full',
        side: 24,
      })
      builder.caps.castShadow = quality === 'high'
      for (const [j, obj] of builder.data.entries()) {
        obj.h = plan.parts[section.n + j].h / plan.unit
        for (const cap of obj.caps) cap.y = 0.49 * obj.h
      }
      return { ...section, builder }
    })
    this.place(plan.start)
  }
  place(x) {
    this.root.position.set(x, this.plan.shelf, 0)
    this.root.quaternion.identity()
  }
  build(fraction = 1) {
    const { plan } = this
    if (this.finished && fraction >= 1) return
    let completed = 0
    for (const { n, count, builder, i } of this.groups) {
      const built = (fraction * 1.433 - 0.101 * i) * (count + 4)
      builder.start()
      for (let j = 0; j < count; j++) {
        const k = n + j
        const part = plan.parts[k]
        const u = fraction >= 1 ? 1 : saturate((built - j) / Math.max(3, 0.106 * count))
        if (u <= 0) break
        const v = (1 - u) ** 2
        const wobble = v * (hash(131 * k) - 0.5)
        pos.set(part.x + wobble * 0.64, part.y + v * 1.376, part.z + wobble * 0.44)
        q.setFromAxisAngle(yAxis, part.r + wobble * 4.32)
        builder.draw(j, pos, q, plan.unit * (1 - v))
        if (u === 1) completed++
      }
      builder.finish()
    }
    this.finished = completed === plan.parts.length
    this.count = completed
  }
  show({ from, to, amount, single }) {
    if (single) {
      this.build(1)
      blend(from, to, amount)
      this.root.position.copy(pos)
      this.root.quaternion.copy(q)
      return
    }
    this.root.position.set(0, 0, 0)
    this.root.quaternion.identity()
    const colors = this.count !== this.plan.parts.length
    for (const { n, count, builder } of this.groups) {
      builder.start()
      for (let j = 0; j < count; j++) {
        blend(from, to, amount, 7 * (n + j))
        if (pos.y < 0.721) {
          pos.y = Math.max(pos.y, reach(this.plan.parts[n + j], q) + 0.0003)
          if (builder.trim) {
            const unit = this.plan.unit
            pos.y = builder.trim.support(j, q, pos.y / unit) * unit
          }
        }
        builder.draw(j, pos, q, this.plan.unit, colors)
      }
      builder.finish(colors)
    }
    this.finished = false
    this.count = this.plan.parts.length
  }
}
