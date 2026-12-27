import * as T from 'three'
import { Craft, TAU, geometry, finish, softSpot } from '../art/craft.js'
import { group, color, lerp, smooth } from '../art/shape.js'
import { greenWrap, redWrap, paper, ribbon } from '../art/joulu.js'
import { gold, berry } from '../art/north.js'
import { randomSeed } from '../core/catalog.js'
import { cartonRadius as radius, panelHeight as height, strapWidth } from '../play/carton.js'
import { shortest } from '../play/avatar.js'
import { pressScale, gripY, gripZ, lidScale } from './pincers.js'
import { instructions } from './hazardTape.js'

const { PI, min, max, sin, cos, abs } = Math
const span = 2 * radius
const shade = 0xf4162e,
  braid = 0xffd564
const satin = (b, x, y, z, w, h, d) => {
  b.bar(shade, x, y, z, w, h, d, 0, 'glaze')
  for (const s of [-1, 1]) {
    if (w > d) b.bar(braid, x, y, z + s * d * 0.373, w, h + 0.008, 0.026, 0, 'foil')
    else b.bar(braid, x + s * w * 0.373, y, z, 0.026, h + 0.008, d, 0, 'foil')
  }
}
function flap(parent, i, print) {
  const crease = group(parent)
  crease.rotation.y = (PI / 2) * i
  const a = new Craft(crease, 0, 0, radius)
  const z = height / 2
  a.bar(0xffffff, 0, 0, z, span - 0.008, 0.073, height, 0, print(greenWrap))
  a.bar(gold, 0, 0, height - 0.032, span, 0.081, 0.067, 0, 'foil')
  for (const s of [-1, 1]) a.bar(gold, s * (radius - 0.027), 0, z, 0.041, 0.08, height - 0.064, 0, 'foil')
  satin(a, 0, 0, z, 0.422, 0.093, height)
  return a.bake()
}
export function lid(parent, print) {
  const a = new Craft(parent)
  const h = span + 0.182
  a.bar(0xffffff, 0, 0.068, 0, h, 0.298, h, 0, print(redWrap))
  a.bar(braid, 0, -0.076, 0, h + 0.016, 0.061, h + 0.016, 0, 'foil')
  for (const s of [-1, 1]) a.bar(gold, 0, 0.223, s * (radius + 0.041), h - 0.058, 0.022, 0.021, 0, 'foil')
  satin(a, 0, 0.053, 0, 0.465, 0.357, h + 0.019)
  satin(a, 0, 0.053, 0, h + 0.025, 0.354, 0.459)
  const bow = a.at(0, 0.239, 0, -0.148)
  ribbon(bow, 0, 0, 0, 2.371, braid)
  ribbon(bow.at(0, 0, 0, PI), 0, 0.087, 0, 1.923, gold)
  return a.bake()
}
function buckle(parent) {
  const b = new Craft(parent)
  satin(b, 0, 0, 0, 1, 0.057, strapWidth * 2)
  b.bar(berry, 0, 0, 0, 1, 0.069, 0.235, 0, 'glaze')
  return b.bake()
}
function confetti(parent) {
  const palette = [gold, 0x71f8e6, 0xff2642, 0xffffed, 0xff86d5, 0x4fcc7d]
  const count = 178
  const batch = new T.InstancedMesh(geometry('inlay'), finish('glaze'), count)
  batch.castShadow = batch.receiveShadow = false
  batch.frustumCulled = false
  parent.add(batch)
  const temp = new T.Object3D(),
    rng = randomSeed(44291)
  const slips = Array.from({ length: count }, (_, i) => {
    batch.setColorAt(i, color(palette[i % palette.length]))
    const heading = TAU * rng(),
      speed = 1.332 + 4.623 * rng()
    return {
      x: sin(heading),
      z: cos(heading),
      speed,
      y: 1.425 + 6.516 * rng(),
      rise: 0.246 + rng() * 0.742,
      phase: TAU * rng(),
      spin: 6.714 + rng() * 14.671,
      delay: 0.129 * rng(),
      h: 0.046 + 0.076 * rng(),
    }
  })
  return (b, t) => {
    const k = b.pack
    const age = k?.burst == null ? 2 : t - k.burst
    batch.visible = age >= 0 && age < 1.461
    if (!batch.visible) return
    batch.position.set(k.x, b.base, k.z)
    let n = 0
    for (const strip of slips) {
      const u = age - strip.delay
      const v = 1 - smooth((u - 0.723) / 0.596)
      if (u < 0 || !v) continue
      const a = u * strip.spin + strip.phase
      const d = 0.533 + (u * strip.speed) / (1 + 0.714 * u)
      const y = strip.rise + strip.y * u - 6.948 * u * u
      if (
        y < 0.021 &&
        (abs(k.x + strip.x * d) > b.arena.w / 2 || abs(k.z + strip.z * d - b.arena.z) > b.arena.d / 2)
      )
        continue
      temp.position.set(strip.x * d + 0.209 * u * sin(a), max(0.029, y), strip.z * d + 0.107 * u * cos(a))
      temp.rotation.set(y > 0 ? a : 0, strip.phase + u * 7.713, y > 0 ? a * 0.77 : 0)
      temp.scale.set(v * strip.h * 1.847, 0.017 * v, strip.h * v)
      temp.updateMatrix()
      batch.setMatrixAt(n++, temp.matrix)
    }
    batch.count = n
    batch.instanceMatrix.needsUpdate = true
  }
}

// The cap leaves the grippers on the launch frame. Its flight, the
// four seams and the lid that rocks when the cat wriggles are separate
// rigid pieces. The middle of the parcel always stays on the cross.
export function wrapping(scene, print = paper) {
  const mark = instructions(scene)
  const box = group(scene)
  const sides = Array.from({ length: 4 }, (_, j) => flap(box, j, print))
  const top = lid(scene, print)
  const straps = [buckle(scene), buckle(scene)]
  const burst = confetti(scene)
  const shadow = softSpot(scene, 5.193, 5.144, 0, 0, 0, 0.436)
  const root = new Craft(box)
  root.bar(0x95102c, 0, -0.02, 0, span, 0.038, span, 0, 'velvet')
  root.bar(0xface89, 0, 0.001, 0, span - 0.083, 0.009, span - 0.083, 0, 'glaze')
  root.bake()
  const apply = (b, t, p) => {
    mark(b, t)
    burst(b, t)
    const pre = b.phase === 'warn',
      charge = b.phase === 'charge'
    const k = b.pack,
      closed = b.phase === 'sealed'
    const age = k?.burst == null ? 0 : t - k.burst
    const blown = k?.burst != null && age < 0.891
    const live = pre || charge || closed || blown
    box.visible = live
    top.visible = shadow.visible = live && !pre
    for (const strap of straps) strap.visible = false
    if (!live) return
    const x = b.impact.x,
      z = b.impact.z,
      f = b.arena
    const u = min(1, b.time / b.duration)
    const fly = charge ? u : pre ? 0 : 1
    const stretch = closed ? b.time : blown ? k.burst - k.at : 0
    const rise = k?.trapped ? smooth((stretch - 0.024) / 0.187) * (1 - smooth(age / 0.311)) : 0
    const vanish = blown ? 1 - smooth((age - 0.327) / 0.533) : 1
    const width = pre ? 0.123 + 0.877 * smooth(b.time / 0.217) : 1
    const rock = rise * sin(stretch * 21.633)
    box.position.set(x, b.base + 0.053, z)
    box.scale.set(width, 0.331 + width * 0.669, width)
    for (const [j, side] of sides.entries()) {
      const twist = smooth((fly - 0.739 - j * 0.016) / 0.199)
      const release = blown ? smooth(age / 0.379) : 0
      side.rotation.x =
        (-PI / 2 + (j === 0 ? 1.008 * rise : 0)) * twist + release * (PI * 0.418 + 0.081 * cos(j))
      side.position.y = blown ? sin(PI * smooth(age / 0.721)) * (0.701 + 0.133 * j) : 0
      side.position.z = radius + release * (0.713 + 0.137 * j)
      side.scale.set(vanish, vanish, vanish)
    }
    root.node.scale.setScalar(vanish)
    const loosen = stretch + age
    if (b.straps && fly > 0.497 && loosen < 0.237) {
      const extend = smooth((fly - 0.497) / 0.491)
      const y = b.base + 0.176 + 0.111 * sin(7.46 * fly) + 0.093 * abs(sin(t * 37))
      for (let j = 0; j < b.straps; j++) {
        const band = straps[j]
        band.visible = true
        band.position.set(j ? x : lerp(x, f.x, extend), y, j ? lerp(z, f.z, extend) : z)
        band.scale.set((j ? f.d : f.w) * extend, 1, 1 - smooth(loosen / 0.236))
        band.rotation.y = j ? PI / 2 : 0
      }
    }
    if (!top.visible) return
    const left = 1 - fly
    const angle = shortest(b.launchYaw)
    const a = fly * (1.97 - 0.97 * fly)
    const dx = b.fromX + sin(angle) * gripZ * pressScale,
      dz = b.fromZ + cos(angle) * gripZ * pressScale
    const y0 = b.fromY + gripY * pressScale
    const follow =
      p && charge
        ? max(0, p.y - b.base) *
          smooth((fly - 0.648) / 0.311) *
          smooth((2.739 - max(abs(x - p.x), abs(z - p.z))) / 0.749)
        : k?.clear
          ? max(0, k.sy - b.base) * k.overhead * (1 - smooth(age / 0.547))
          : closed
            ? max(0, k.sy - b.base - 0.0585) * k.overhead * (1 - smooth(stretch / 0.223))
            : 0
    const lift = (blown ? age * (9.414 - 10.364 * age) : 0) + rise * 0.281 + rock * 0.062 + follow
    const pitch = (blown ? -max(0, age - 0.144) * 5.293 : 0) - rise * 0.297 + rock * 0.035
    const pop = blown ? smooth(age / 0.35) : 0
    top.position.set(
      lerp(dx, x, a) + 3.563 * pop,
      lerp(y0, b.base + height + 0.149, fly) + fly * left * 6.817 + lift,
      lerp(dz, z, a) - pop * 1.956 - rise * 0.517,
    )
    top.rotation.set(
      -sin(PI * fly) * 0.496 + pitch,
      angle * left * left + pop * 1.044,
      0.352 * sin(fly * TAU) - rock * 0.04 + pop * pop * 1.783,
      'YXZ',
    )
    top.scale.setScalar((lidScale + (1 - lidScale) * smooth(fly / 0.71)) * vanish)
    shadow.position.set(top.position.x, b.base + 0.024, top.position.z)
    shadow.material.uniforms.opacity.value = (0.371 - 0.191 * left) * vanish
    shadow.scale.set(4.962 * vanish, 4.963 * vanish, 1)
  }
  return { apply, top, box, sides, straps }
}
