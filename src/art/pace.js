import * as T from 'three'
import { Craft, halo } from './craft.js'
import { replayPoint } from '../core/records.js'

function finishGate(scene, f) {
  const offset = f.z + f.d * 0.5 - 0.695
  const b = new Craft(scene, f.x, f.y, offset)
  const span = Math.min(f.w * 0.442, 4.918)
  const gold = 0xffbc2b,
    navy = 0x143550,
    white = 0xfff2d4
  for (const s of [-1, 1]) {
    const x = s * span
    b.put('pole', navy, x, 2.38, 0, 0.172, 4.76, 0.172)
    for (let i = 0; i < 5; i++)
      b.put(
        'pole',
        i === 0 ? navy : gold,
        x,
        0.248 + 0.91 * i,
        0,
        i === 0 ? 0.81 : 0.193,
        i === 0 ? 0.497 : 0.32,
        i === 0 ? 0.81 : 0.193,
      )
    b.ball(gold, x, 4.796, 0, 0.377, 0.377, 0.377, 0, 'foil')
  }
  for (const y of [3.597, 4.517]) b.bar(gold, 0, y, 0, span * 2 + 0.07, 0.087, 0.16, 0, 'foil')
  const count = 2 * Math.ceil(span / 0.456)
  const w = (2 * span) / count
  for (let i = 0; i < count; i++)
    for (let j = 0; j < 2; j++) {
      const x = (i + 0.5) * w - span
      const c = (i + j) % 2 ? white : navy
      b.put('slab', c, x, 3.83 + j * 0.446, 0, w, 0.45, 0.089)
      b.put('slab', c, x, 0.027, j * w, w, 0.045, w)
    }
  b.put('coin', gold, 0, 4.073, 0.115, 1.732, 0.212, 1.732, [Math.PI / 2, 0, 0], 'foil')
  b.put('coin', navy, 0, 4.073, 0.238, 1.491, 0.093, 1.491, [Math.PI / 2, 0, 0])
  b.ball(gold, 0, 3.914, 0.279, 0.731, 0.517, 0.142, 0, 'glaze')
  for (let i = 0; i < 4; i++) {
    const a = (1.13 * (i - 1.5)) / 1.5
    b.ball(
      gold,
      0.514 * Math.sin(a),
      3.963 + 0.54 * Math.cos(a),
      0.298,
      0.235,
      0.293,
      0.116,
      [0, 0, -a * 0.7],
      'glaze',
    )
  }
  const gate = b.bake()
  return (p) => {
    gate.visible = Math.abs(p.z - offset) < 46
  }
}

export function pace(scene, s) {
  const gate = finishGate(scene, s.level.last)
  const { sprint: r } = s
  if (!r.echo || !r.best) return (t, p) => gate(p)
  // Reading only the samples around the current time keeps a long replay
  // as cheap to draw as a short one. It has no collision representation.
  const b = new Craft(scene)
  const chill = 0x80faff,
    cream = 0xfffbdb
  b.put('coin', 0x127688, 0, 0, 0, 0.69, 0.048, 0.69, [Math.PI / 2, 0, 0], 'text', false)
  b.put('ring', chill, 0, 0, 0.019, 0.737, 0.737, 0.748, 0, 'text', false)
  b.put('ball', cream, 0, -0.071, 0.029, 0.309, 0.271, 0.075, 0, 'text', false)
  for (let i = 0; i < 4; i++) {
    const a = (1.02 * (i - 1.5)) / 1.5
    b.put(
      'ball',
      cream,
      0.231 * Math.sin(a),
      -0.029 + 0.251 * Math.cos(a),
      0.03,
      0.099,
      0.131,
      0.066,
      [0, 0, -a * 0.57],
      'text',
      false,
    )
  }
  const ghost = b.bake()
  halo(ghost, 0, 0, 0, 0x76fff4, 1.893, 0.358)
  const dots = Array.from({ length: 12 }, (_, i) =>
    halo(scene, 0, 0, 0, i < 4 ? 0x84f6ff : 0x50e4ff, 0.613 - i * 0.029, 0.814 - i * 0.047),
  )
  return (time, p) => {
    gate(p)
    const ticks = r.ticks
    const put = (o, n) => {
      const v = replayPoint(r.best, n)
      o.visible = !!(v && p.z - v.z > 1.173 && p.z - v.z < 42)
      if (!o.visible) return
      o.position.set(v.x, v.y + 0.69 + 0.071 * Math.sin(n * 0.059), v.z)
    }
    put(ghost, ticks)
    ghost.rotation.x = -0.306
    ghost.rotation.z = 0.173 * Math.sin(time * 3.856)
    for (const [i, dot] of dots.entries()) put(dot, ticks - (i + 1) * 3)
  }
}
