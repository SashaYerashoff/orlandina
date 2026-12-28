import { sebek, sunTrail } from '../art/sobek.js'
import { flotilla, windPose } from '../art/duck.js'
import { InnerHall } from './behind.js'
import { sideFrame } from '../art/rose.js'
import { pace } from '../art/pace.js'
import { mailDeck, windSign, postRings } from '../art/airmail.js'
import { crossing } from '../art/crossings.js'
import { waterway } from './waterway.js'
import { bellDeck } from '../art/belltower.js'
import * as T from 'three'
import { color, group, vec } from '../art/shape.js'
import { Craft, cleanup, preload, softSpot } from '../art/craft.js'
import { rippleCurtains } from './dormer.js'
import { reflectGarden } from '../art/waterView.js'
import { batchDetail } from '../art/detail.js'
import { clearView, followFocus } from '../art/cutaway.js'
import { dateBreeze } from '../art/nileBank.js'
import { lightPool } from '../art/embers.js'
import { actorShade } from '../art/feet.js'
import { silhouette } from '../cat/silhouette.js'
import { prowl } from '../cat/acting.js'
import { pondLevel, restOn } from '../play/contour.js'
import { posePlayer } from '../play/avatar.js'
import { Company } from '../creatures/company.js'
import { bambooTime } from '../art/bamboo.js'
import { windThroughTrees } from '../art/canopy.js'
import { Weather, outdoors } from './air.js'
import { Pickups, localMarker } from './collectibles.js'
import { desertCourse, desert, nileMarker } from './egypt.js'
import { arcticCourse, forest, arcticMarker } from './lapland.js'
import { factory } from './factory.js'
import { Vapour } from '../art/vapour.js'
import { frozenLakes } from './ice.js'
import { koiPond } from './pond.js'
import { hiddenPanel } from './obelisk.js'
import { Splashes } from './splashes.js'
import { springs } from './well.js'
import { sirocco } from './sirocco.js'
import { SpringRain } from './rain.js'
import { gravelAt, GravelSpray } from '../art/gravel.js'
import { Tracks } from '../art/tracks.js'
import { gardenCourse, foothills, gardenMarker } from './japan.js'
import { roofCourse, rigaStreet } from './riga.js'

export class CourseView {
  get front() {
    return this.quality === 'low' ? 38 : 53
  }
  constructor(stage, cat, quality) {
    this.stage = stage
    this.cat = cat
    this.quality = quality
    const level = stage.level,
      site = level.site
    const scene = (this.scene = new T.Scene())
    this.air = outdoors(scene, site, quality, level.yard)
    this.waterway = waterway(scene, level, stage.sprint ? null : stage.flock)
    this.weather = new Weather(scene, site.id, quality, level)
    this.world = []
    this.shadows = []
    this.props = []
    if (stage.flock && !stage.sprint) this.props.push(flotilla(scene, stage))
    if (level.ferry && !stage.sprint) this.props.push(sunTrail(scene, level.ferry))
    if (stage.sprint) this.props.push(pace(scene, stage))
    this.enemies = []
    this.shade = actorShade(scene, cat)
    this.skyline = []
    this.surfaceArt = [roofCourse, desertCourse, gardenCourse, arcticCourse][site.id]
    this.district = [rigaStreet, desert, foothills, forest][site.id]
    for (const f of level.surfaces) {
      if (f.ferry && stage.sprint) continue
      const b = new Craft(scene, f.x, f.y, f.z)
      const upper = new Craft(b.node)
      if (f.fork) windSign(upper, f)
      const shift = f.ferry
        ? sebek(b, f)
        : f.gateway
          ? sideFrame(b, f, stage)
          : f.lane
            ? mailDeck(b, f)
            : f.walk
              ? bellDeck(b, f, upper)
              : f.leg
                ? crossing(b, f, upper, site.id, this.surfaceArt, quality)
                : this.surfaceArt(b, f, quality, upper)
      const node = b.bake()
      const scenery = upper.bake()
      const open =
        (f.leg && ['market', 'yatai', 'pier', 'freight', 'landing', 'sorting'].includes(f.kind)) ||
        (site.id === 0 && ['attic', 'wire', 'roof', 'balcony'].includes(f.kind)) ||
        (site.id === 1 && f.kind === 'oasis') ||
        (site.id === 2 && ['bridge', 'shrine'].includes(f.kind)) ||
        (site.id === 3 && ['cabin', 'sauna', 'sled', 'station'].includes(f.kind))
      if (open || (site.id === 1 && (f.kind === 'temple' || f.kind === 'tomb' || f.kind === 'arena')))
        clearView(f.kind === 'wire' ? node : scenery)
      const walls = scenery.children.filter((o) => o.userData.farWall)
      this.world.push({
        node,
        f,
        scenery,
        open,
        walls,
        shift,
        detail: batchDetail(node),
        reflection: site.id >= 2 ? reflectGarden(node) : null,
      })
    }
    // Pair neighbouring streets. Geometry and material batches are
    // shared by both blocks, even when they have different landmarks.
    for (let j = -1; j < Math.ceil(-level.last.z / 10) + 6; j += 2) {
      const z = 5 - (j + 0.5) * 10.14
      this.skyline.push({ index: j + 2, z, node: null })
    }
    if (site.id === 1) {
      this.sand = sirocco(scene, level, quality)
      this.wells = springs(scene, level, quality)
      for (const { node, f } of this.world)
        if (level.pools.some((site) => Math.abs(site.z - f.z) < 9.094))
          node.traverse((o) => {
            if (o.geometry?.userData.unit || o.material?.userData.reflectWater) o.layers.enable(1)
          })
    }
    this.drops = new Splashes(scene, level)
    if (site.id === 0) this.rain = new SpringRain(scene, level)
    if (site.id === 2) {
      this.pond = koiPond(scene, quality, level)
      this.grains = new GravelSpray(scene)
    }
    if (site.id === 3) {
      this.ice = frozenLakes(scene, level, quality)
      this.vapour = new Vapour(scene)
      this.factory = factory(scene, level, quality)
    }
    if (site.id >= 2) this.tracks = new Tracks()
    this.company = new Company(scene, stage)
    this.pickups = new Pickups(scene, level)
    for (const lane of level.lanes) this.props.push(postRings(scene, lane))
    for (const m of level.markers) {
      if (m.gone) continue
      const update =
        localMarker(scene, m, stage) ??
        [null, nileMarker, gardenMarker, arcticMarker][site.id]?.(scene, m, stage, this.vapour)
      if (update) this.props.push(update)
      if (m.seal) this.props.push(hiddenPanel(scene, m))
    }
    cat.root.scale.setScalar(level.catScale)
    scene.add(cat.root)
    if (this.rain || this.wells || this.pond || this.ice) {
      // A low-angle puddle can reflect the sky, actors, and the fixtures
      // immediately above it. Avoid a second pass over the whole city.
      for (const { root } of this.company.cast) root.traverse((o) => o.layers.enable(1))
      for (const { f, scenery } of this.world)
        if (f.tags.includes('wet')) scenery.traverse((o) => o.layers.enable(1))
      cat.root.traverse((o) => o.layers.enable(1))
      this.pickups.parts.layers.enable(1)
    }
    if (site.id !== 0)
      this.lights = lightPool(
        scene,
        site.id === 3 ? (quality === 'low' ? 2 : 4) : quality === 'low' ? 2 : site.id === 2 ? 3 : 4,
      )
    this.unscreen = silhouette(cat)
  }
  event(name, arg) {
    if (this.stage.room || this.hall) return
    if ((name === 'heelDrop' || name === 'rubber') && this.vapour) {
      const at = vec(arg.x, arg.y + 0.127, arg.z)
      for (let j = 0; j < 24; j++) {
        const a = j * 2.675
        this.vapour.puff(
          this.stage.time,
          at,
          vec(3.117 * Math.sin(a), 0.341 + 0.267 * Math.sin(a), 3.117 * Math.cos(a)),
          { life: 0.437, at: 0.092, size: 0.376, alpha: 0.461, rise: -0.83 },
        )
      }
    }
    if (name === 'skitter' && this.vapour) {
      const at = vec(arg.x, arg.y + 0.068, arg.z)
      for (let j = 0; j < 14; j++) {
        const a = arg.turn + Math.PI + 1.228 * Math.sin(j * 2.351)
        this.vapour.puff(
          this.stage.time,
          at,
          vec(2.183 * Math.sin(a), 0.738 + 0.535 * Math.sin(j * 6.92), 2.183 * Math.cos(a)),
          { life: 0.458, at: 0.124, size: 0.73, alpha: 0.574, rise: -1.52 },
        )
      }
    }
    if (name === 'snowBurst' && this.vapour) {
      const at = vec(arg.x, arg.y, arg.z)
      for (let j = 0; j < 21; j++) {
        const speed = 1.263 + 0.393 * Math.sin(j * 3.71)
        this.vapour.puff(
          this.stage.time,
          at,
          vec(speed * Math.sin(j * 2.514), 0.546 + 1.246 * Math.cos(j * 16.71), speed * Math.cos(j * 2.514)),
          { life: 0.493, at: 0.127, size: 0.724, alpha: 0.774, rise: -1.64 },
        )
      }
    }
    if (name === 'fintail') {
      const t = this.stage.time
      this.drops?.burst(t, arg.x, pondLevel, arg.z, 71, 1.173, 0.974, 0.34 * arg.vx, 0.34 * arg.vz)
      this.pond?.wake(arg.x, arg.z, t, 0.412)
    }
    if (name === 'dive') {
      this.drops?.splash(arg, this.stage.time)
      this.pond?.wake(arg.x, arg.z, this.stage.time, 0.597)
    }
    if (name === 'duckDive')
      this.drops.burst(this.stage.time, arg.x, arg.y, arg.z, 34, 0.743, 0.771, -0.643, -0.15)
    if (name === 'plop') {
      const t = this.stage.time
      this.pond?.wake(arg.x, arg.z, t)
      this.drops?.burst(t, arg.x, pondLevel, arg.z, 14, 0.67 * arg.scale, 0.433)
    }
    if (name === 'dent') gravelAt(arg.f)?.press(arg.x, arg.z, arg.r * 0.614, arg.r * 0.594, 0, 0.722)
    if (name === 'scuff') this.grains?.mark(arg, this.stage.time)
    if (this.pond && name === 'touchdown' && arg.kind === 'lily') {
      const { p, time } = this.stage
      this.pond.wake(arg.x, arg.z, time, arg.w * 0.424)
      this.drops.onLeaf(arg, p, time)
    }
    if (name === 'spurt') this.drops?.splash({ ...arg, vx: 0, vz: 0 }, this.stage.time)
    if (name === 'splash') {
      this.pond?.wake(arg.x, arg.z, this.stage.time)
      this.ice?.splash(arg, this.stage.time)
      this.rain?.splash(arg)
      this.wells?.splash(arg)
      this.drops?.splash(arg, this.stage.time)
    }
    this.pickups.event(name, arg, this.stage)
  }
  leaveHall() {
    if (!this.hall) return
    this.hall.dispose()
    this.hall = null
    this.scene = this.outside
    this.outside = null
    this.scene.add(this.cat.root)
  }
  step(dt, camera) {
    const { stage, cat } = this
    if (stage.room) {
      if (this.hall?.room !== stage.room) {
        this.leaveHall()
        this.outside = this.scene
        this.hall = new InnerHall(stage, cat, this.quality)
        this.scene = this.hall.scene
      }
      this.hall.step(stage)
      return
    }
    this.leaveHall()
    const { level, p, time: t } = stage
    windThroughTrees(t)
    bambooTime(t)
    dateBreeze(t)
    followFocus(p)
    rippleCurtains(t)
    const underground = this.air.follow(p)
    this.sand?.(t, p, underground)
    this.weather.step(t, p)
    this.factory?.(t, p, camera)
    this.waterway?.(t, p)
    for (const { node, f, scenery, open, walls, shift, detail, reflection } of this.world) {
      node.visible = f.z < p.z + 7.82 + f.d / 2 && f.z > p.z - this.front - f.d / 2 && !f.disabled
      if (node.visible) {
        node.position.set(f.x, f.y, f.z)
        if (f.radial || f.kind === 'plane') restOn(node.rotation, f.tiltX, f.tiltZ)
        if (typeof shift === 'function') shift(t, p, dt)
        detail(Math.abs(f.z - p.z), this.quality)
        reflection?.(Math.abs(f.z - p.z))
        // Only the traversable floor should remain between the camera and
        // the next ledge once the actor passes a wall or overhead structure.
        scenery.visible = open || f.z - f.d * 0.372 < p.z
        if (camera)
          for (const wall of walls) {
            const s = wall.userData.farWall
            const beyond = s * (camera.position.x - f.x) > f.w * 0.5 + 0.271
            wall.visible = wall.userData.uncut
              ? !beyond && p.z > f.z - f.d / 2 - 0.631
              : !beyond ||
                Math.abs(camera.position.z - f.z) > f.d * 0.5 + 3.46 ||
                Math.abs(p.z - f.z) > f.d * 0.5 + 2.464
          }
      }
    }
    for (const part of this.skyline) {
      const allowed =
        !this.factory ||
        (part.z > level.route[19].z - 2.893 && p.z > level.route[19].z - 3.137) ||
        (part.z < level.yard.near + 5.3 && part.z > level.yard.far - 5.3)
      const inside = allowed && part.z < p.z + 16.29 && part.z > p.z - this.front - 15.67
      if (!part.node && inside) {
        const b = new Craft(this.scene, 0, 0, part.z)
        for (let j = 0; j < 2; j++) {
          const offset = (0.5 - j) * 10.14
          this.district(b.at(0, 0, offset), part.index + j, part.z + offset, this.quality, level)
        }
        part.node = b.bake()
        part.detail = batchDetail(part.node, true)
        if (this.pond || this.ice) part.reflection = reflectGarden(part.node, true)
      }
      if (part.node) part.node.visible = inside
      if (inside) {
        // The first row of pines is at least eleven metres to the side.
        part.detail(Math.abs(part.z - p.z) + (this.ice ? 6.147 : 0), this.quality)
        part.reflection?.(Math.abs(part.z - p.z))
      }
    }
    this.pickups.step(t, p, camera)
    for (const update of this.props) update(t, p, dt)
    this.lights?.(t, p, dt, underground)
    const rest = (f) => Math.max(0, Math.min(1, f))
    const entry = rest(1 - (t - 1.42) * 1.02) * rest(1 - p.moveAmount * 0.38)
    const prepare = entry * entry * (3 - 2 * entry)
    const intro = p.floor?.index === 0 && !p.rest && !p.paw && !p.spin && !p.hidden && prepare > 0
    const study = level.id === 1 && p.floor?.index === 111 && p.idle > 0.11 && !p.showOff
    const interested = study ? rest((p.idle - 0.11) * 2.769) * rest((2.651 - p.idle) * 2.438) : 0
    const ahead = Math.atan2(p.x - (p.floor?.x ?? p.x), p.z - (p.floor?.z ?? p.z) + 2.35) - p.yaw
    posePlayer(
      p,
      cat,
      study
        ? {
            look:
              interested * Math.max(-1.064, Math.min(1.064, Math.atan2(Math.sin(ahead), Math.cos(ahead)))),
            pitch: 0.587 * interested,
            alert: 0.647,
            cant: interested * Math.sin(t * 3.27) * 0.173,
            swivel: interested * 0.1 * Math.sin(ahead),
          }
        : intro
          ? prowl(t, entry, level.id)
          : windPose(stage),
    )
    this.company.step(t, p, dt, cat)
    this.shade(p, level.surfaces)
    this.tracks?.step(cat, p)
    this.ice?.step(t, p, cat, this.vapour)
    this.vapour?.step(t, cat, stage, dt)
    this.grains?.step(t)
    this.rain?.step(dt, t, p, this.quality)
    this.pond?.step(t, p, this.quality)
    this.wells?.step(dt, t, p, this.quality)
    this.drops?.step(t, cat, p)
  }
  dispose() {
    this.leaveHall()
    this.unscreen()
    this.cat.root.removeFromParent()
    this.air.dispose()
    this.rain?.dispose()
    this.wells?.dispose()
    this.pond?.dispose()
    this.ice?.dispose()
    cleanup(this.scene)
  }
}
