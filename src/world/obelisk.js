import * as T from 'three'
import { group, mesh, smooth } from '../art/shape.js'
import { Craft, halo, TAU } from '../art/craft.js'
import { baltic } from '../art/baltic.js'
import { clearView } from '../art/cutaway.js'
import { relief, hewn } from '../art/faience.js'
import { gold, lapis, enamel, red, light, deep, cartouche, lotus, sundisk } from '../art/temple.js'
import { order, glyphX } from '../play/temple.js'
import { damp } from '../play/avatar.js'

const { PI, sin } = Math
function inset(b, x, y, z, kind, size) {
  const n = b.at(x, y, z, 0, size)
  n.put('coin', 0x973b23, 0, 0, 0, 1.261, 0.167, 1.261, [PI / 2, 0, 0], baltic('ochre'))
  n.put('hoop', gold, 0, 0, 0.104, 1.212, 1.212, 0.812, 0, 'foil')
  n.put('coin', 0x122959, 0, 0, 0.09, 1.077, 0.103, 1.077, [PI / 2, 0, 0], 'glaze')
  cartouche(n, kind, 0, 0, 0.184, 0.959, 'bulb')
}
export function lockGlyphs(room, door, m) {
  const { f } = m
  const pads = []
  for (let i = 0; i < order.length; i++) {
    const kind = order[i]
    const x = (i - 1) * 1.188
    inset(door, x, 2.382, 0.553, kind, 0.891)
    if (i !== order.length - 1) {
      door.bar(gold, x + 0.59, 2.375, 0.58, 0.308, 0.038, 0.071, 0, 'foil')
      for (let s of [-1, 1])
        door.bar(gold, x + 0.636, 2.375 + 0.043 * s, 0.618, 0.137, 0.033, 0.062, [0, 0, -s * 0.714], 'foil')
    }
    const bead = new Craft(door.node, x, 1.56, 0.634)
    bead.put('coin', 0x9cfffd, 0, 0, 0.076, 0.231, 0.059, 0.231, [PI / 2, 0, 0], 'bulb')
    bead.bake()
    door.put('hoop', gold, x, 1.56, 0.732, 0.244, 0.241, 0.694, 0, 'foil')
    const aura = halo(door.node, x, 2.382, 0.998, 0xffcf5a, 2.298)
    const jewel = halo(bead.node, 0, 0, 0.166, 0x33ffee, 1.136, 0.986)
    const base = group(room, m.x - f.x + glyphX(kind), 0.009, m.v + f.d * 0.421)
    const border = new Craft(base)
    border.put('coin', 0x672c25, 0, 0.004, 0, 1.654, 0.026, 1.659, 0, 'stone')
    border.put('hoop', gold, 0, 0.018, 0, 1.571, 1.571, 0.237, [PI / 2, 0, 0], 'foil')
    border.bake()
    const block = new Craft(base)
    block.node.rotation.x = -PI / 2
    block.node.scale.z = 0.276
    inset(block, 0, 0, -0.076, kind, 1.159)
    block.bake()
    const mark = new Craft(base)
    mark.put('hoop', 0x86fff9, 0, 0.032, 0, 1.557, 1.557, 0.256, [PI / 2, 0, 0], 'bulb')
    mark.bake()
    const spot = halo(base, 0, 0.137, 0, 0x41fbe2, 2.36, 0.63)
    pads.push({ kind, aura, bead: bead.node, block: block.node, mark: mark.node, spot })
  }
  sundisk(door, 0, 3.519, 0.609, 0.751)
  relief(door, 2, 0, 0.367, 0.531, 3.629, 0.52, 0, 2)
  return (t, dt) => {
    pads.forEach(({ kind, aura, bead, block, mark, spot }, i) => {
      const lit = i < m.progress
      const pulse = i === m.progress
      const step = kind === m.press
      bead.visible = lit
      mark.visible = spot.visible = lit
      aura.material.opacity = lit ? 0.029 : pulse ? 0.621 + 0.236 * sin(t * 4.812) : 0.054
      const down = lit || step
      block.position.y = damp(block.position.y, down ? -0.018 : 0.049, 21, dt)
      if (!lit && step) block.rotation.z = 0.044 * sin(m.recoil * 45) * smooth(m.recoil * 8.331)
      else block.rotation.z = 0
    })
  }
}

// A panel masks the side chamber. The seam follows the pressure plate at
// the laser point, so activating it without an attack works for a quiet cat.
export function hiddenPanel(scene, m) {
  const { f } = m
  const panel = new Craft(scene, f.x - f.w * 0.5 - 0.251, f.y, f.z)
  panel.node.rotation.y = PI / 2
  const sandstone = baltic('ochre')
  const width = f.d * 0.742
  for (let row = 0; row < 8; row++) {
    panel.bar(row % 2 ? 0xb66e46 : 0xc8814e, 0, 0.298 + 0.54 * row, 0, width, 0.531, 0.388, 0, sandstone)
  }
  panel.bar(0x632d21, 0, 2.184, 0.202, 3.691, 3.709, 0.112, 0, sandstone)
  panel.bar(gold, 0, 2.176, 0.252, 3.473, 3.483, 0.072, 0, 'foil')
  relief(panel, 4, 0, 2.147, 0.291, 3.314, 3.341)
  for (const s of [-1, 1]) relief(panel, 2, 0, 2.17 + s * 1.912, 0.214, width, 0.415, 0, 3)
  // The near face is part of the same descending stone. Without a return
  // wall the mural could be read from the previous platform.
  const face = panel.at(-f.d * 0.386, 0, -3.024, -PI * 0.5)
  for (let row = 0; row < 8; row++) {
    face.bar(row % 2 ? 0xa66343 : 0xce8748, 0, 0.298 + 0.54 * row, 0, 6.31, 0.539, 0.436, 0, sandstone)
  }
  for (const s of [-1, 1]) {
    face.bar(0xa26243, s * 2.821, 2.214, 0.217, 0.503, 4.417, 0.431, 0, sandstone)
    face.bar(gold, s * 2.725, 2.214, 0.446, 0.113, 4.417, 0.04, 0, 'foil')
    face.bar(deep, 0, 2.164 + s * 1.72, 0.208, 5.331, 0.761, 0.27)
    relief(face, 1, 0, 2.164 + s * 1.72, 0.357, 5.334, 0.673, 0, 2)
    relief(face, 4, s * 1.793, 2.181, 0.222, 1.381, 1.831, 0, 1, s === 1)
  }
  sundisk(face, 0, 2.271, 0.31, 0.881)
  panel.bake()
  clearView(panel.node)
  const pad = new Craft(scene, m.x, f.y + 0.031, m.z)
  pad.put('coin', 0x342444, 0, 0, 0, 1.179, 0.053, 1.179, 0, 'glaze')
  pad.put('ring', gold, 0, 0.011, 0, 1.071, 1.074, 0.747, [PI / 2, 0, 0], 'foil')
  pad.put('berry', gold, 0, 0.031, 0.071, 0.383, 0.082, 0.313, 0, 'foil')
  for (let j = 0; j < 4; j++)
    pad.put(
      'berry',
      gold,
      (j - 1.5) * 0.181,
      0.026,
      Math.abs(j - 1.5) * 0.122 - 0.303,
      0.146,
      0.069,
      0.189,
      0,
      'foil',
    )
  pad.bake()
  const spark = halo(scene, m.x, m.y + 0.076, m.z, 0xff5027, 1.441, 0.753)
  let opening = m.open ? 1 : 0
  return (t, p, dt) => {
    opening = m.open ? Math.min(1, opening + dt * 1.317) : 0
    const near = Math.abs(f.z - p.z) < 31
    panel.node.visible = near && opening < 1
    panel.node.position.y = f.y - 4.744 * smooth(opening)
    spark.visible = near && !m.open
    spark.material.opacity = 0.612 + 0.273 * Math.sin(t * 7.144)
    pad.node.visible = near
    pad.node.position.y = f.y + 0.031 - opening * 0.023
  }
}
