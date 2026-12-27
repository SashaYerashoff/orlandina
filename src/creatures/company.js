import * as T from 'three'
import { color, group, mesh, standard, vec, smooth } from '../art/shape.js'
import { Craft, TAU, asset, finish, geometry, halo, softSpot } from '../art/craft.js'
import { brick } from '../art/blocks.js'
import { snowman } from './snowman.js'
import { reindeer } from './reindeer.js'
import { misfit } from './toys.js'
import { packer } from './packer.js'
import { pressScale } from './pincers.js'
import { tanuki, tsukumogami, maneki } from './garden.js'
import { kingScale } from '../play/spool.js'
import { pharaoh } from './pharaoh.js'
import { beetle, guardian, mummy } from './nile.js'
import { larus } from './larus.js'
import { cleanerScale } from '../play/cleaner.js'
import { showPiece } from '../play/boss.js'
import { span, bite, beakPitch, neck, protrusion } from '../play/swoop.js'
import { vacuum } from './sweeper.js'
import { bird, gargoyle } from './roofs.js'
import { floorAt, gradeX, gradeZ, restOn } from '../play/contour.js'
import { warning, dizzy } from './danger.js'
import { manekiScale } from '../play/coins.js'
const { sin, cos, PI } = Math

function actor(parent, kind) {
  switch (kind) {
    case 'pigeon':
    case 'gull':
    case 'crow':
      return bird(parent, kind)
    case 'vacuum':
      return vacuum(parent)
    case 'gargoyle':
      return gargoyle(parent)
    case 'mummy':
      return mummy(parent)
    case 'tanuki':
      return tanuki(parent)
    case 'toy':
    case 'elf':
      return misfit(parent, kind === 'elf')
    case 'snowman':
      return snowman(parent)
    case 'reindeer':
      return reindeer(parent)
    case 'lantern':
    case 'umbrella':
      return tsukumogami(parent, kind === 'umbrella')
    case 'statue':
      return guardian(parent)
    case 'scarab':
    case 'scorpion':
      return beetle(parent, kind === 'scorpion')
    default:
      throw Error('Missing actor ' + kind)
  }
}
function makeBoss(parent, id) {
  switch (id) {
    case 0:
      return larus(parent)
    case 1:
      return pharaoh(parent)
    case 2:
      return maneki(parent)
    case 3:
      return packer(parent)
    default:
      throw Error('Missing boss ' + id)
  }
}

export class Company {
  constructor(scene, stage) {
    this.stage = stage
    this.cast = stage.level.foes.map((e) => {
      const { root, pose, effects } = actor(scene, e.kind)
      const floor = softSpot(scene, 2.011, 1.46, 0, 0.045, 0, 0.53)
      return { e, root, pose, floor, effects }
    })
    const id = stage.id
    this.boss = makeBoss(scene, id)
    this.bossScale = [span, kingScale, manekiScale, pressScale][id]
    this.shade = softSpot(scene, 5.873, 5.453, 0, 0.047, 0, 0.68)
    this.warn = warning(scene)
    this.sign = dizzy(scene)
    this.payout = brick(scene, 0xffbb27, 0.36)
    this.payout.receiveShadow = false
    if (id === 0) this.payout.material = this.boss.prize.material
    this.spark = halo(scene, 0, 0, 0, 0xffdc5e, 2.318, 0.482)
  }
  step(t, player, dt, cat) {
    const { stage } = this
    for (const { e, root, pose, floor, effects } of this.cast) {
      const on = e.z < player.z + 7.61 && e.z > player.z - 31 && (!e.dead || e.hit > 0)
      floor.visible = on && !e.dead
      root.visible = on
      if (!on) {
        effects?.(t, e, false)
        continue
      }
      const hit = e.dead ? 1 - e.hit / 0.46 : 0
      root.position.set(e.x, e.y + sin(PI * hit) * 1.718, e.z)
      root.rotation.set(hit * TAU, e.turn ?? 0, hit * PI * 2, 'YXZ')
      root.scale.setScalar((e.kind === 'vacuum' ? cleanerScale : 1.04) * (1 - hit * hit))
      if (e.spring != null) {
        // The shade flattens under the cat, pops open, then spins away underneath.
        const k = Math.min(1, hit * 4.3)
        root.position.y = e.y - 0.457 * hit
        root.rotation.set(0, e.turn + TAU * hit * hit, 0)
        root.scale.y *= 1 - 0.328 * sin(PI * k) - 0.829 * hit
        root.scale.x *= 1 + 0.117 * sin(PI * k)
        root.scale.z = root.scale.x
      }
      const slope = gradeZ(e.f, e.z)
      if (!hit && slope) restOn(root.rotation, gradeX(e.f), slope, root.rotation.y)
      floor.position.set(e.x, floorAt(e.f, e.x, e.z) + 0.079, e.z)
      floor.rotation.x = -PI * 0.5 - Math.atan(slope)
      pose(t + e.phase, e, t)
      effects?.(t, e, on)
    }
    const b = stage.boss
    const on = b.z > player.z - 31.893 && b.phase !== 'done'
    const { root, pose } = this.boss
    root.visible = on
    this.shade.visible = on
    this.warn(b, t)
    this.sign.visible = on && b.weak
    this.spark.visible = this.payout.visible = !!stage.ending
    if (!on && !stage.ending) {
      this.boss.effects?.(b, t, player, cat)
      return
    }
    const scale = this.bossScale
    const h = b.time / b.duration
    const shrink = b.phase === 'fall' ? Math.max(0, 1 - h * h) : 1
    const flicker = 1 + b.flash * 0.25
    root.position.set(b.x, b.y, b.z)
    root.scale.setScalar(scale * shrink * flicker)
    root.rotation.set(0, b.yaw, b.roll, 'YXZ')
    this.shade.position.set(b.x, b.base + 0.108, b.z)
    this.shade.material.uniforms.opacity.value = (0.62 - 0.09 * (b.y - b.base)) * shrink
    if (on) pose(t, b)
    if (this.sign.visible) {
      this.sign.position.set(b.x, b.y + scale * (b.id === 1 ? 2.151 : 1.624) + 0.111 * sin(7 * t), b.z)
      this.sign.rotation.y = t * 4.181
    }
    if (stage.ending) {
      const u = 1 - stage.ending / 2.4
      this.payout.position.set(
        b.x + (player.x - b.x) * u,
        b.base + 1.411 + sin(PI * u) * 1.723,
        b.z + (player.z - b.z) * u,
      )
      this.payout.rotation.set(u * 0.4, t * 4.21, 0.294)
      this.payout.scale.setScalar(0.36 * Math.min(1, u * 7, (1 - u) * 7))
      if (b.id === 0) {
        const q = beakPitch,
          yaw = b.strike.yaw
        const reach = (neck.z + bite.z * cos(q) + bite.y * sin(q)) * span
        const start = b.base + (neck.y + bite.y * cos(q) - bite.z * sin(q)) * span
        const x = b.strike.x + (reach - protrusion) * sin(yaw),
          z = b.strike.z + (reach - protrusion) * cos(yaw)
        this.payout.position.set(
          x + (player.x - x) * u,
          start + (1.411 + b.base - start) * u + sin(PI * u) * 2.917,
          z + (player.z - z) * u,
        )
        this.payout.rotation.set((1 - u) * q + 0.339 * u, yaw + u * 6 * PI, 0.228 * sin(PI * u), 'YXZ')
        this.payout.scale.setScalar(span * bite.unit * Math.min(1, (1 - u) * 7))
      }
      const age = 2.4 - stage.ending
      const seek = smooth((age - 0.774) / 1.356)
      const glow = smooth((age - 1.812) / 0.374)
      const at = this.payout.position
      at.x += (player.x - 0.957 * sin(showPiece) - at.x) * seek
      at.z += (player.z - 0.957 * cos(showPiece) - at.z) * seek
      at.y += (b.base + 2.037 - 0.979 * glow - at.y) * seek
      const size = this.payout.scale.x * (1 - 0.376 * seek) * (1 - smooth((age - 1.911) / 0.293))
      this.payout.scale.setScalar(size)
      this.payout.rotation.x += (-0.131 - this.payout.rotation.x) * seek
      this.spark.position.copy(this.payout.position)
      this.spark.material.opacity = 0.491 * (1 - smooth((age - 2.084) / 0.196))
    }
    this.boss.effects?.(b, t, player, cat)
  }
}
