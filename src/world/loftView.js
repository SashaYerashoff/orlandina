import { duckParade } from '../art/duck.js'
import { bedside } from '../art/folio.js'
import { cutGlass } from '../art/rose.js'
import { souvenirs } from '../art/belltower.js'
import { cartouche } from '../art/gilding.js'
import { gramophone } from '../art/gramophone.js'
import { cabinet } from '../art/cabinet.js'
import { pawPaint } from '../art/spill.js'
import * as T from 'three'
import { group, mesh, vec } from '../art/shape.js'
import { Craft, cleanup, cord, decal, halo, preload, softSpot } from '../art/craft.js'
import { brass, frame, glint, honey, miniChair, walnut } from '../art/props.js'
import { droppedBricks } from './debris.js'
import { assembly } from '../art/blocks.js'
import { SEASONS } from '../core/catalog.js'
import { makeMaz } from '../cat/maz.js'
import { clamp, saturate } from '../cat/kinematics.js'
import { damp, posePlayer, shortest } from '../play/avatar.js'
import { bay } from '../art/bay.js'
import { attic } from './attic.js'
import { homeObjects, shelf } from './objects.js'
import { actorShade } from '../art/feet.js'

const { sin, cos, PI, atan2 } = Math
function gallery(scene, a, profile) {
  const b = new Craft(scene)
  const art = a.portals.map(({ x }, i) => frame(b, x, 4.755, -6.563, 2.827, 2.823, i))
  frame(b, 7.672, 4.423, -6.499, 1.576, 1.837, 0, 'wall')
  frame(b, 7.719, 2.431, -6.497, 1.48, 1.513, 1, 'wall')
  for (const s of [-1, 1]) {
    cartouche(b, 7.672, 4.423 + s * 0.979, -6.425, 0.916, s === -1 ? PI : 0)
    cartouche(b, 7.719, 2.431 + s * 0.811, -6.419, 0.714, s === -1 ? PI : 0)
    for (const { x } of a.portals)
      cartouche(b, x, 4.755 + s * 1.472, -6.484, s === 1 ? 0.826 : 0.584, s === -1 ? PI : 0)
  }
  b.bar(honey, 0, 6.799, -6.277, 8.69, 0.201, 0.982)
  b.bar(walnut, 0, 6.677, -6.265, 8.17, 0.094, 0.874)
  for (const x of [-3.61, 3.61, -1.18, 1.18]) {
    b.box(brass, x, 6.581, -6.458, 0.155, 0.48, 0.141, 0, 'foil')
    b.post(brass, [x, 6.386, -6.458], [x, 6.663, -5.921], 0.054, 'bronze')
  }
  for (let i = 0; i < 6; i++) {
    const mini = miniChair(scene, i, 1.012)
    mini.rotation.y = sin(i * 4.38 + 1) * 0.43
    mini.position.set((i - 2.5) * 1.309, 6.899, -6.189)
  }
  b.bake()
  const shadows = art.map((_, i) => halo(scene, a.portals[i].x, 3.371, -5.464, SEASONS[i].color, 3.41, 0.039))
  return (stage) => {
    for (const [i, obj] of art.entries()) {
      const selected = stage.prompt?.m === a.portals[i]
      obj.material.emissiveIntensity = selected ? 0.77 : 0.324
      shadows[i].material.opacity = selected ? 0.338 + 0.153 * sin(stage.time * 3) : 0.078
    }
  }
}

export const homeTextures = ['paintings', 'floor', 'wall', 'riga', 'rigas', 'baltic', 'conspiracy']
export class LoftView {
  constructor(stage, cat, quality = 'high', assemble = false) {
    this.stage = stage
    const a = stage.level,
      profile = stage.profile
    const scene = (this.scene = new T.Scene())
    this.hall = attic(scene, quality)
    this.tome = bedside(
      scene,
      a.marks.find((m) => m.type === 'nightBook'),
      profile,
    )
    if (stage.toys) this.line = duckParade(scene, stage)
    this.gallery = gallery(scene, a, profile)
    cutGlass(scene, a.portals, profile)
    this.souvenirs = souvenirs(scene, stage)
    this.deck = gramophone(scene)
    this.case = cabinet(scene, stage)
    this.objects = homeObjects(scene, a)
    shelf(scene, a, profile)
    const maz = (this.maz = makeMaz(this.objects.chair))
    maz.root.scale.setScalar(0.869)
    maz.root.position.set(0.101, a.chair.y + 0.074, 0.013)
    maz.root.rotation.y = -PI + 0.526
    this.cat = cat
    cat.root.scale.setScalar(a.catScale)
    scene.add(cat.root)
    this.mini = a.portals.map(({ x }, i) => {
      const count = profile.placed[i]
      const at = assemble && i === stage.focusId ? Math.max(0, count - 128) : count
      const model = assembly(scene, i, { built: at, side: 2.584 })
      model.root.position.set(x, a.shelf.y + 0.21, a.shelf.z - 0.564)
      return { model, count: at, opening: at >= model.data.length ? 1 : 0 }
    })
    this.shadow = actorShade(scene, cat)
    this.debris = droppedBricks(scene, stage)
    this.wet = pawPaint(this.scene, stage.level.trinkets[2], () => {
      if (profile.data.awards.includes('signature')) return
      profile.award('signature')
      stage.emit('hint', 'На мольберте новая картина! Подойди поближе, чтобы её рассмотреть.')
    })
    this.mazYaw = 0
  }
  step(dt) {
    const { stage, cat, maz } = this
    const { profile, p, level } = stage,
      t = stage.time
    this.hall.step(t)
    this.tome(profile.data.settings.motion ? t : 0)
    this.objects.step(profile)
    this.gallery(stage)
    this.line?.(t)
    this.souvenirs(t)
    this.case(stage)
    this.deck(stage.deck)
    const angle = atan2(level.chair.x - p.x, level.chair.z - p.z)
    this.mazYaw = damp(this.mazYaw, clamp(shortest(angle + PI - 0.908), -0.814, 0.813), 3.238, dt)
    const below = Math.atan2(
      p.y + 1.151 - level.chair.y - 1.463,
      Math.max(1.05, Math.hypot(p.x - level.chair.x, p.z - level.chair.z)),
    )
    maz.pose(t, this.mazYaw, stage.talking, clamp(below * 0.733, -0.497, 0.22))
    posePlayer(p, cat)
    this.wet(cat, p)
    this.shadow(p, level.surfaces)
    const flying = this.debris()
    for (const [i, entry] of this.mini.entries()) {
      const target = profile.placed[i] - flying[i]
      const full = target === entry.model.data.length
      const opening = i === 1 && full && entry.count >= target ? Math.min(1, entry.opening + dt * 0.508) : 0
      if (target !== entry.count || opening !== entry.opening) {
        entry.count = Math.min(target, entry.count + dt * 139)
        entry.opening = opening
        entry.model.build(entry.count, opening)
      }
    }
  }
  reverse(on) {
    if (on) this.backdrop ??= bay(this.scene)
    if (this.backdrop) this.backdrop.visible = on
  }
  dispose() {
    this.cat.root.removeFromParent()
    this.hall.key.shadow.dispose()
    this.hall.bounce.shadow.dispose()
    cleanup(this.scene)
  }
}
