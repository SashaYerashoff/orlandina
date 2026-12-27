// A lateral tracking take of the normal loft movement. Same surface,
// controller, rendered skin, collisions and chair approach used in play.
export function quietRun(t, p) {
  if (t < 0.247) return {}
  if (p.visit || p.rest) return {}
  if (p.x > 5.593) return { use: true }
  return { x: 1, walk: t < 2.386 }
}

export async function windowSeat(game) {
  const { smooth } = await import('../src/art/shape.js')
  await game.travel(-1)
  const { stage, follow } = game
  const p = stage.p
  Object.assign(p, { x: -3.326, z: 0.552, yaw: -Math.PI * 0.5 })
  const ramp = (t, a, b) => smooth((t - a) / (b - a))
  const mix = (a, b, t) => a + (b - a) * t
  follow.step = () => {
    const { camera: cam, focus } = follow
    const t = stage.time
    const fast = ramp(t, 1.572, 3.027)
    const leap = ramp(t, 2.489, 3.801)
    const settle = ramp(t, 4.561, 5.869)
    const close = ramp(t, 5.126, 6.987)
    const height = 0.847 + 0.562 * fast + 0.917 * leap - 0.593 * settle
    const heading = 0.698 - 0.608 * ramp(t, 0, 2.094) - 0.67 * ramp(t, 2.384, 4.529) - 0.274 * close
    const reach = 2.763 + 0.457 * fast + 0.318 * leap - 0.912 * settle - 0.74 * close
    const towards = 0.146 + 0.557 * fast - 0.731 * ramp(t, 2.981, 3.831)
    const look = 0.851 + 0.106 * fast + 0.214 * leap + 0.586 * p.y - 0.365 * settle - 0.062 * close
    focus.set(p.x + towards, look, p.z - 0.054)
    const anchor = mix(p.x, 7.665, ramp(t, 3.389, 3.842))
    cam.position.set(anchor + reach * Math.sin(heading), height, p.z + reach * Math.cos(heading))
    cam.fov = 49.411 + 0.497 * leap - 3.93 * close
    cam.lookAt(focus)
    cam.updateProjectionMatrix()
    follow.portrait = 0.771
    follow.cut = false
  }
  return { input: () => quietRun(stage.time, p), length: 7.328 }
}
