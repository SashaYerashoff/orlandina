import * as T from 'three'
import { cleanup, halo } from '../art/craft.js'
import { haze, sun } from '../art/light.js'
import { posePlayer } from '../play/avatar.js'
import { actorShade } from '../art/feet.js'
import { boundVolume, bookmark, paper } from '../art/folio.js'
import { firmament, stacks } from '../art/stacks.js'

const { abs, sin } = Math

function floatingBook(scene, f) {
  const b = boundVolume(scene, f, true)
  const light =
    f.rare || f.hub || f.fade ? halo(b, 0, -0.469, 0, f.rare ? 0xff9933 : 0x59deff, f.w * 2.35, 0.725) : null
  return (z, t) => {
    b.visible = abs(z - f.z) < 48
    if (!b.visible) return
    b.position.set(f.x, f.y, f.z)
    if (f.fade) {
      const shake = f.timer > 1.46
      b.rotation.z = shake ? 0.025 * sin(t * 24) : 0
      light.material.color.setHex(shake ? 0xff301e : 0x58ddff)
      light.material.opacity = shake ? 0.981 : 0.588
    }
  }
}

export class LibraryView {
  constructor(stage, cat, quality) {
    const scene = (this.scene = new T.Scene())
    this.stage = stage
    this.cat = cat
    const low = quality === 'low'
    const fog = 0x48326c
    scene.background = new T.Color(fog)
    scene.fog = new T.Fog(fog, 8.288, 47.79)
    this.sky = firmament(scene)
    scene.add(new T.HemisphereLight(0xffebfc, 0xd990c2, 1.316))
    this.key = sun(scene, 0xffdc9e, 3.126, 6, 12, 4, 12.148, quality === 'high' ? 1536 : 896)
    this.rim = sun(scene, 0x66ccff, 3.397, -5, 4.8, -7.41)
    this.aisle = stacks(scene, low, stage.level)
    this.shades = stage.level.chapters.map(
      (c) => new T.Color([0x354b84, 0x6a265b, 0x293768, 0x793f55][c.theme]),
    )
    this.books = stage.level.books.map((f) => floatingBook(scene, f))
    this.coins = stage.level.chapters.map((c) => bookmark(scene, c.side[1]))
    this.leaf = paper(scene, stage.level.sheet)
    this.motes = haze(scene, 0xffdd9b, low ? 187 : 471, [18, 11, 25], 0.89, 0.054)
    this.shade = actorShade(scene, cat)
    cat.root.scale.setScalar(stage.level.catScale)
    scene.add(cat.root)
  }
  step() {
    const s = this.stage
    const { p, level } = s
    const z = p.z
    const t = s.profile.data.settings.motion ? s.time : 0
    this.key.target.position.set(p.x, 0, z - 2.95)
    this.key.position.set(p.x + 5.33, 12.848, z + 3.157)
    const pos = Math.max(0, Math.min(3, -z / -level.route[9].z))
    const area = Math.floor(pos)
    this.scene.fog.color
      .copy(this.shades[area])
      .lerp(this.shades[Math.min(3, area + 1)], T.MathUtils.smoothstep(pos - area, 0.729, 1))
    this.sky(z, t)
    this.aisle(z, t)
    this.motes.step(t)
    this.motes.root.position.set(0, 1.837, z - 6.57)
    for (const move of this.books) move(z, t)
    for (const coin of this.coins) coin(s, t)
    this.leaf()
    posePlayer(p, this.cat)
    this.shade(p, level.surfaces)
  }
  dispose() {
    this.cat.root.removeFromParent()
    this.key.shadow.dispose()
    cleanup(this.scene)
  }
}
