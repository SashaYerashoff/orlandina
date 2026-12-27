import * as T from 'three'
import { cleanup } from '../art/craft.js'
import { haze, sun } from '../art/light.js'
import { actorShade } from '../art/feet.js'
import { posePlayer } from '../play/avatar.js'
import { chamberDeck, chamberWalls, pendulum } from '../art/innerHall.js'

export class InnerHall {
  constructor(stage, cat, quality) {
    const room = stage.room
    const id = room.id
    this.cat = cat
    this.room = room
    const scene = (this.scene = new T.Scene())
    const fog = [0xe8c69f, 0x665076, 0x46284e, 0x354868][id]
    scene.background = new T.Color(fog)
    scene.fog = new T.Fog(fog, 8.5, 49)
    scene.add(
      new T.HemisphereLight(
        [0xffedd2, 0xffe6c6, 0xffe7ff, 0xd7e9ff][id],
        [0xd5a585, 0xb088b3, 0xe68c8f, 0xba9be8][id],
        id === 0 ? 1.637 : 1.123,
      ),
    )
    this.key = sun(
      scene,
      [0xffd69a, 0xffd176, 0xffbc8b, 0xffcf9a][id],
      id === 0 ? 3.37 : 2.706,
      8,
      13.9,
      5.63,
      12.487,
      quality === 'high' ? 1536 : 896,
    )
    this.rim = sun(scene, [0x80eaff, 0x4abcff, 0xbb94ff, 0x65efff][id], 2.65, -4.985, 5.68, -8)
    this.dust = haze(
      scene,
      id === 3 ? 0x9fe5ff : 0xffe384,
      quality === 'low' ? 97 : 247,
      [19, 10, 26],
      0.816,
      0.073,
    )
    this.wall = chamberWalls(scene, room, quality)
    this.movers = [
      ...room.level.surfaces.map((f) => chamberDeck(scene, room, f)),
      ...room.pendulums.map((m) => pendulum(scene, m)),
    ]
    this.shade = actorShade(scene, cat)
    scene.add(cat.root)
  }
  step(stage) {
    const a = stage.room,
      p = stage.p
    this.key.target.position.set(0, 1.9, p.z - 4)
    this.key.position.set(8, 15.8, p.z + 1.63)
    this.dust.step(a.time)
    this.dust.root.position.set(0, 4, p.z - 7.027)
    this.wall()
    for (const move of this.movers) move(p)
    posePlayer(p, this.cat)
    this.shade(p, a.level.surfaces)
  }
  dispose() {
    this.cat.root.removeFromParent()
    this.key.shadow.dispose()
    cleanup(this.scene)
  }
}
