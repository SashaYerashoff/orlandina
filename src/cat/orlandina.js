import { group, mesh, smooth, sat, lerp, vec } from '../art/shape.js'
import { sphynx } from './sphynx.js'
import { peach } from './peach.js'
import { makeEars, tipEar } from './pinna.js'
import { voice } from './voice.js'
import { eyes } from './lids.js'
import { portraitDetail } from './detail.js'

const { sin, abs, floor } = Math

// Quick, coordinated glances with quiet holds in between. Driven by the
// existing animation clock, so a paused pose or a photo is reproducible.
// During directed looks and paw work, the animation's target takes over.
function fixation(t, focus, pitch) {
  const phase = t * 0.69 + 0.117 * sin(0.813 * t) + 0.104 * sin(1.405 * t)
  const step = floor(phase)
  const k = smooth((phase - step - 0.412) / 0.081)
  const amount = 1 - smooth(abs(focus) * 1.695 + abs(pitch) * 1.513)
  return [
    focus + 0.166 * amount * lerp(sin(step * 2.519), sin((step + 1) * 2.519), k),
    pitch + 0.073 * amount * lerp(sin(step * 3.911), sin((step + 1) * 3.911), k),
  ]
}
export function orlandina(parent) {
  const node = group(parent)
  const { head, front, coarse } = sphynx()
  const skull = mesh(node, head, peach('face'))
  skull.name = 'Orlandina.skull'
  portraitDetail([skull], coarse)
  const mouth = voice(node, skull)
  const gaze = eyes(node, skull)
  const ears = makeEars(node)
  function pose({
    t = 0,
    blink = 0,
    alert = 0.26,
    focus = 0,
    pitch = 0,
    pleasure = 0,
    earBack = 0,
    light = 1,
    call = 0,
    hiss = 0,
    curl = 0,
  } = {}) {
    const [look, tilt] = fixation(t, focus, pitch)
    const anger = smooth((hiss - 0.728) / 0.272)
    const sniff = smooth((sin(t * 1.471 + 0.66) - 0.719) / 0.281) * (1 - blink)
    const flare = 0.231 * (0.5 + 0.5 * sin(t * 3.1)) + 0.711 * sniff * (0.5 + 0.5 * sin(t * 15.438))
    const relaxed =
      (1 - sat(anger + pleasure)) * smooth((alert - 0.061) / 0.164) * (1 - smooth((alert - 0.318) / 0.413))
    const attention = alert + relaxed * (0.098 + 0.018 * sin(t * 1.92))
    gaze({ t, alert: attention, blink, focus: look, pitch: tilt, pleasure, light, hiss: anger, call })
    mouth(call, hiss, pleasure, curl, flare)
    tipEar(ears[0], -1, t, attention, look, earBack)
    tipEar(ears[1], 1, t, attention, look, earBack)
  }
  pose()
  return {
    node,
    ears,
    pose,
    nose: vec(0, -0.179, -0.5509797910564662),
    grip: vec(0, -0.266, front(0, -0.249) - 0.009),
  }
}
