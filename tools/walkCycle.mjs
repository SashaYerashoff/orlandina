import { cat } from './rest.mjs'
import { posePlayer, movePlayer, createPlayer } from '../src/play/avatar.js'
import { platform } from '../src/play/routes.js'
const { abs, max, min } = Math

// Integrated fixed ticks on a straight runway. Measure the actual skeleton
// in the room, not the intended positions from the IK solver.
export function travel(scale = 0.605, strength = 1, walk = false) {
  const f = platform(0, 'floor', 0, 0, 0, 240, 240)
  const level = {
    id: -1,
    catScale: scale,
    loft: true,
    bounds: { minX: -110, maxX: 110, minZ: -110, maxZ: 110 },
    surfaces: [f],
    boxes: [],
  }
  cat.root.scale.setScalar(scale)
  const p = createPlayer(f),
    previous = [null, null, null, null],
    mid = []
  let slip = 0,
    net = 0,
    steps = 0,
    hold = 0,
    clear = 1,
    minAngle = 180,
    bend = 0,
    peak = 0,
    flex = 0,
    transition = 0
  for (let j = 0; j < 390; j++) {
    const cmd = typeof strength === 'function' ? strength(j) : { z: -strength, walk }
    movePlayer(p, level, cmd, 1 / 120, (e) => {
      if (e === 'step') steps++
    })
    posePlayer(p, cat)
    cat.root.updateMatrixWorld(true)
    for (const [k, l] of cat.legs.entries()) {
      const toe = l.joints.at(-1),
        v = toe.center.clone().applyMatrix4(cat.root.matrixWorld)
      const planted = l.step.swing === 0 && abs(toe.center.y - 0.09092) < 0.00025
      const angle = abs((l.solution.elbow * 180) / Math.PI)
      if (j > 99) {
        if (abs(angle - mid[k]) > 18.11 && process.env.TRACE)
          console.log(
            'joint',
            k,
            j,
            angle.toFixed(1),
            mid[k].toFixed(1),
            l.step.z.toFixed(3),
            p.footfall.pads[k].v.toFixed(3),
          )
        peak = max(peak, abs(angle - mid[k]))
        if (k < 2) flex = max(flex, abs((l.solution.flexion * 180) / Math.PI))
        if (!l.step.swing) {
          clear = min(clear, toe.center.y - 0.09092)
          bend = max(bend, abs(toe.center.y - 0.09092))
          minAngle = min(minAngle, angle)
        }
      }
      mid[k] = angle
      if (previous[k] && planted) {
        const d = previous[k].distanceTo(v)
        if (d > 0.0004 && process.env.TRACE)
          console.log('slip', k, j, d.toFixed(5), l.step.z, p.footfall.pads[k].v)
        if (j > 99) {
          slip = max(slip, d)
          net += d
          hold++
        } else transition = max(transition, d)
      }
      previous[k] = planted ? v : null
    }
  }
  return { slip, net, hold, steps, clear, bend, minAngle, peak, flex, transition }
}
export const changes = (j) => ({ z: j > 300 ? -0.48 : -1, walk: j % 150 > 69 })
if (import.meta.main)
  for (const scale of [0.605, 0.654]) {
    for (const strength of [0.25, 'quiet', 0.56, 0.74, 0.87, 1, changes]) {
      const raw = travel(scale, strength === 'quiet' ? 1 : strength, strength === 'quiet')
      console.log(
        scale,
        typeof strength === 'function' ? 'mix' : strength,
        Object.values(raw)
          .map((v) => +v.toFixed(5))
          .join(' '),
      )
    }
  }
