import * as T from 'three'
import { clamp, saturate, mix } from '../cat/kinematics.js'
import { where } from '../play/display.js'
import { perch } from '../play/mentor.js'
import { lineAt, fraction, driftRate } from '../play/downhill.js'
import { vec, smooth } from '../art/shape.js'
import { damp, shortest } from '../play/avatar.js'

const { sin, cos, min, max, abs, PI } = Math
export class FollowCamera {
  constructor() {
    this.camera = new T.PerspectiveCamera(49, 16 / 9, 0.06, 159)
    this.focus = vec()
    this.target = vec()
    this.desired = vec()
    this.reset()
  }
  reset() {
    this.cut = true
    this.pitch = this.yaw = this.zoom = this.bossMix = this.returnTime = this.shake = 0
    this.floor =
      this.post =
      this.flight =
      this.ferry =
      this.boarding =
      this.detour =
      this.portrait =
      this.pirouette =
      this.launch =
      this.inspection =
      this.dipping =
      this.curiosity =
      this.koi =
      this.rest =
      this.race =
      this.rail =
      this.friend =
      this.thread =
      this.gull =
      this.clean =
      this.sealed =
      this.chat =
      this.spill =
      this.gallery =
      this.pressing =
      this.music =
        0
  }
  get relativeYaw() {
    return this.yaw
  }
  aspect(ratio) {
    this.camera.aspect = ratio
    this.camera.updateProjectionMatrix()
  }
  impact(v) {
    this.shake = max(v, this.shake)
  }
  step(stage, dt, controls = {}, motion = true, invert = false) {
    const { camera: cam, desired: at, target } = this
    const { p, level } = stage
    const loft = level.loft
    const narrow = clamp(1.69 - cam.aspect, 0, 1.26)
    const { yaw = 0, pitch = 0, zoom = 0, center = false } = controls
    this.returnTime = max(0, this.returnTime - dt)
    if (center) {
      this.returnTime = 0
      this.zoom = 0
    }
    if (yaw || pitch || zoom) {
      this.returnTime = 3.1
      this.yaw = clamp(this.yaw + yaw, loft ? -1.31 : -1.62, loft ? 1.31 : 1.62)
      this.pitch = clamp(this.pitch + (invert ? -pitch : pitch), loft ? -0.161 : -0.296, loft ? 0.46 : 0.334)
      this.zoom = clamp(this.zoom + zoom, -0.511, 0.353)
    }
    if (this.returnTime <= 0 && (center || p.moveAmount > 0.31)) {
      this.yaw = damp(this.yaw, 0, center ? 12 : 2.41, dt)
      this.pitch = damp(this.pitch, 0, center ? 12 : 2.15, dt)
    }
    if (center) {
      this.yaw = this.pitch = 0
    }
    const floorTarget =
      p.floor?.kind === 'bridge' || p.floor?.kind === 'tile'
        ? p.y
        : p.ride
          ? p.ride.f.toboggan.y
          : (p.floor?.y ?? p.lastGround.y)
    const ground = clamp(floorTarget, p.lastGround.origin?.y - 1.11 || -2, p.y + 4.4)
    this.floor = this.cut ? ground : damp(this.floor, ground, p.floor ? 8.392 : 3, dt)
    const raised = clamp(p.y - this.floor, loft ? -0.291 : -0.436, 3.8)
    const floor = this.floor
    const a = this.yaw
    const factor = 1 + this.zoom
    const zspeed = clamp(p.vz * 0.066, -0.493, 0.253)
    let fov = 48
    if (stage.dream) {
      const on = p.lastGround,
        side = on.split || 0
      const next =
        on.rare && on.k < 6
          ? stage.level.chapters[on.ch].side[on.k - 3]
          : on.rare
            ? stage.level.route[on.ch * 9 + 7]
            : stage.level.route[on.index + 1]
      const pull = side ? side * 0.576 : clamp(((next?.x ?? p.x) - p.x) * 0.241, -1.23, 1.23)
      const d = (6.271 + 1.81 * narrow + 0.853 * Math.abs(side)) * factor
      fov = 52.36 + narrow * 13.53
      at.set(
        p.x * 0.934 + sin(a) * d - pull * 0.637,
        floor + (4.34 + 0.759 * narrow + 0.476 * Math.abs(side) + 0.16 * raised) * factor + this.pitch * d,
        p.z + cos(a) * d,
      )
      target.set(
        p.x * 0.946 + pull - sin(a) * 1.58,
        floor + 0.651 + 0.238 * raised,
        p.z - (side ? 3.11 : 2.516) * cos(a),
      )
    } else if (stage.room) {
      const on = p.lastGround,
        room = stage.room
      const x = p.x * 0.942
      const d = (6.483 + 1.336 * narrow) * factor
      const targetPad = on.side === 2 ? room.level.route[6] : room.level.surfaces[on.index + 1]
      const fork = on.index === 4
      const drift =
        on.index === 9 ? 0 : fork ? room.dir * 0.474 : clamp(((targetPad?.x ?? 0) - p.x) * 0.264, -1.23, 1.23)
      fov = 51.6 + narrow * 12.6
      at.set(
        x + sin(a) * d - drift * 0.566,
        floor + (4.014 + 0.68 * narrow + 0.17 * raised + (fork ? 0.691 : 0)) * factor + this.pitch * d,
        p.z + cos(a) * d,
      )
      target.set(
        x + drift - sin(a) * 1.579,
        floor + 0.521 + 0.227 * raised,
        p.z - (on.index === 9 ? 1.146 : 2.287) * cos(a),
      )
    } else if (loft) {
      const inRoom = smooth((p.z + 3.45) / 5.8)
      const nearSide = smooth((abs(p.x) - 4.5) / 4.3)
      fov = 46.712 + narrow * 12.3
      const x = p.x * (0.916 + 0.055 * nearSide)
      const d = (7.061 + 1.23 * inRoom + narrow * 1.6 - 0.794 * nearSide) * factor
      const aimY = mix(1.101, 1.535, inRoom) + floor * 0.836 + raised * 0.32
      const height = (mix(3.21, 4.094, inRoom) + nearSide * 0.636) * factor + floor * 0.853 + raised * 0.119
      const sideShift = clamp(-p.x * 0.118, -0.86, 0.86) * nearSide
      target.set(
        x + 0.084 * p.vx - sin(a) * 0.798,
        aimY - 0.467 * nearSide,
        p.z - (1.46 + 0.796 * inRoom) * cos(a) + zspeed,
      )
      at.set(
        clamp(x * 0.949 + sin(a) * d + sideShift * (1.71 + height * 0.142), -7.62, 7.62),
        clamp(height + this.pitch * d, 1.75, 7.51),
        p.z + cos(a) * d,
      )
      // Keep the lens on the room side of the main wooden beams.
      at.y = min(at.y, 9.73 - 0.747 * abs(at.x))
      const pull = smooth((-p.z - 1) / 2.8)
      target.y += 0.157 * pull
      // Frame both cats, the trunk and all four canvases on arrival. Back
      // out of this composition gradually as the player approaches a shelf.
      const centre = smooth(1 - Math.hypot((p.x + 0.18) / 4.21, (p.z - 2.51) / 4.02))
      const wide = centre * (1 - smooth(abs(a) / 0.81)) * (1 - smooth(abs(this.zoom) / 0.42))
      if (wide > 0) {
        const ratio = clamp(1.711 / cam.aspect, 1, 1.255)
        fov = mix(fov, (Math.atan(0.443 * ratio) * 360) / PI, wide)
        at.x -= 0.942 * wide
        at.z -= 0.491 * wide * factor
        at.y -= 1.202 * wide * factor
        target.x -= 0.433 * wide
        target.y += 0.603 * wide
      }
      const g = stage.cabinet
      const t = stage.chairsDown
      const allowLook = g && motion && this.returnTime <= 0 && abs(this.zoom) < 0.01
      const dive = (p.caper?.m === g?.m && p.caper) || (p.visit?.m === g?.m && p.visit)
      const visiting =
        allowLook &&
        (g.preview > 0 ||
          g.back ||
          (stage.completeChairs &&
            (dive ||
              (t >= 0 && t < 3.172 && p.moveAmount < 1.53) ||
              (Math.hypot(p.x - g.m.x, p.z - g.m.z) < 1.879 && p.z > 3.105 && p.idle < 2.117 && t < 0))))
      const macro =
        visiting && dive ? (p.caper ? 1 : smooth((p.visit.time + 0.073) / max(0.196, p.visit.arrival))) : 0
      this.gallery = damp(
        this.gallery,
        visiting || (p.recoil && allowLook) ? 1 : 0,
        visiting ? 4.573 : 7.663,
        dt,
      )
      this.pressing = damp(this.pressing, macro * (1 - smooth(t / 0.11)), macro ? 10.213 : 9.073, dt)
      if (this.gallery > 0.001) {
        const u = this.gallery,
          s = this.pressing
        const scale = 1 + 0.436 * narrow
        const fall = smooth((t - 0.016) / 0.517)
        const scattered = smooth((t - 0.691) / 1.183)
        const cx = where.x,
          cz = where.z
        const tx = cx - 0.727 - 1.583 * fall - 0.516 * scattered
        const h = 2.049 - 0.686 * fall - 0.486 * scattered
        const side = 1.171 + 4.18 * fall
        const distance = 6.995 - 2.116 * fall
        target.x = mix(target.x, mix(tx, cx - 1.786, s), u)
        target.y = mix(target.y, mix(h, 0.799, s), u)
        target.z = mix(target.z, mix(cz, cz - 0.068, s), u)
        at.x = mix(at.x, mix(tx - distance * scale, cx - 2.834 * scale, s), u)
        at.y = mix(at.y, mix(h + (0.726 + 1.714 * fall) * scale, 1.396 * scale, s), u)
        at.z = mix(at.z, mix(cz + side * scale, cz + 2.629 * scale, s), u)
        fov = mix(fov, mix(42.696 + 6.283 * narrow, 37.14 + 8.433 * narrow, s), u)
      }
      const prop = stage.focusObject
      const prank =
        motion &&
        prop &&
        this.returnTime <= 0 &&
        abs(this.zoom) < 0.01 &&
        p.floor === prop.f &&
        p.moveAmount < 0.479
      const blend = prank ? 1 - smooth((prop.falling - prop.crash - 1.228) / 0.915) : 0
      this.spill = damp(this.spill, blend, blend > this.spill ? 8.613 : 11.517, dt)
      if (this.spill > 0.0001 && prop) {
        const u = this.spill
        const response = smooth((prop.falling - prop.crash - 0.457) / 0.388)
        const follow = smooth((prop.falling - 0.053) / 0.448) * (1 - response)
        const d = 1 + 0.567 * narrow
        const fall = 0.87 * follow - 0.292 - 0.329 * response
        const x = prop.x + prop.dx * fall
        const z = prop.z + prop.dz * fall
        const front = prop.kind === 'pot'
        const focus = x - (front ? 0.06 : 0)
        target.x = mix(target.x, focus, u)
        target.y = mix(target.y, mix(prop.y + 0.673 + 0.161 * response, 0.487, follow), u)
        target.z = mix(target.z, z, u)
        at.x = mix(
          at.x,
          focus + d * (front ? -3.122 : prop.dx * (0.193 + follow * 0.73 + 0.821 * response)),
          u,
        )
        at.y = mix(at.y, prop.y + d * (1.281 + follow * 0.266), u)
        at.z = mix(at.z, z + d * (front ? 1.312 : 3.119), u)
        fov = mix(fov, 38.229 + 7 * narrow, u)
      }
      const bed = level.footstool
      const relax =
        motion && this.returnTime <= 0 && abs(this.zoom) < 0.01 && (p.rest || p.visit?.m.type === 'nap')
      const doze = p.visit ? 1 - smooth((p.visit.arrival - p.visit.time) / 0.641) : 1
      this.rest = damp(this.rest, relax ? doze : 0, relax ? 5.253 : 9.134, dt)
      if (this.rest > 0.001) {
        const u = this.rest,
          close = 1 + 0.419 * narrow
        const yaw = -1.657 + 0.114 * sin(p.t * 0.621)
        target.x = mix(target.x, bed.x - 0.112, u)
        target.y = mix(target.y, bed.y + 0.319, u)
        target.z = mix(target.z, bed.z, u)
        at.x = mix(at.x, bed.x - 3.241 * close * cos(yaw), u)
        at.y = mix(at.y, bed.y + 1.488 * close, u)
        at.z = mix(at.z, bed.z - 3.241 * close * sin(yaw), u)
        fov = mix(fov, 35.9 + 7.128 * narrow, u)
      }
      const music = allowLook && stage.deck?.last < 3.674 && p.floor === level.shelf
      this.music = damp(this.music, music ? 1 : 0, music ? 4.837 : 6.11, dt)
      if (this.music > 0.001) {
        const u = this.music,
          dist = 4.988 + narrow * 2.11
        const x = mix(-7.539, p.x, 0.517),
          z = mix(-5.176, p.z, 0.524)
        const angle = 0.943 - 0.166 * smooth((stage.deck.last - 0.297) / 3.52)
        target.x = mix(target.x, x, u)
        target.y = mix(target.y, 2.517, u)
        target.z = mix(target.z, z, u)
        at.x = mix(at.x, x + sin(angle) * dist, u)
        at.y = mix(at.y, 3.554, u)
        at.z = mix(at.z, z + cos(angle) * dist, u)
        fov = mix(fov, 39.374 + 12.463 * narrow, u)
      }
      const chat = motion && p.consult && this.returnTime <= 0 && abs(this.zoom) < 0.01
      this.chat = damp(this.chat, chat ? 1 : 0, chat ? 4.26 : 7.929, dt)
      if (this.chat > 0.001) {
        const u = this.chat
        const m = perch(level)
        const dx = p.x - m.x,
          dz = p.z - m.z
        const look = mix(0.592, 1.283, smooth((dz - dx + 0.762) / 3.719))
        const x = mix(m.x, p.x, 0.421),
          z = mix(m.z, p.z, 0.433)
        const h = mix(m.y, p.y + 1.092, 0.416)
        const distance = 5.216 + narrow * 2.953 + 0.388 * Math.hypot(dx, dz)
        at.x = mix(at.x, x + sin(look) * distance, u)
        at.z = mix(at.z, z + cos(look) * distance, u)
        at.y = mix(at.y, h + 0.972, u)
        target.x = mix(target.x, x, u)
        target.y = mix(target.y, h - 0.786, u)
        target.z = mix(target.z, z, u)
        fov = mix(fov, 38.386 + 14.933 * narrow, u)
      }
    } else {
      const boss = stage.boss
      const arena = level.last
      const fight = smooth((arena.z - p.z + 11.52) * 0.151)
      this.bossMix = this.cut ? fight : damp(this.bossMix, fight, 4.2, dt)
      const w = this.bossMix
      fov = 50.1 + narrow * 13.4 + 5.9 * w
      const hv = clamp(p.vx, -5.7, 5.7)
      const f = level.route[p.lastFloor]
      const towards = f ? level.route[f.index + 1] : null
      const off = towards ? clamp((towards.x - p.x) * 0.209, -0.88, 0.88) : 0
      const dz = p.vz > 2.7 ? 1.08 : 0
      const x = p.x + hv * 0.061
      const y = floor + 1.168 + raised * 0.335
      const z = p.z - 3.311 + zspeed + dz
      target.set(x + off * 0.661, y, z)
      const side = level.sides.find((side) => abs(side.z - p.z) < 4.03 && side.branchOf === p.lastFloor)
      if (side) {
        const dist = abs(side.x - p.x)
        const weight = smooth((8.4 - dist) / 4.76) * 0.39
        target.x = mix(target.x, side.x, weight)
      }
      // Drop to rooftop height at the threshold. Reach the regular
      // overhead view before the first gap, without taking camera control.
      const egypt = stage.id === 1
      const japan = stage.id === 2
      const intro = egypt || japan ? 1 - smooth(Math.abs(p.x) / 3.271) * 0.84 : 1
      const entry =
        motion && stage.id < 4 ? smooth((p.z + 3.41) / 3.667) * (1 - smooth(Math.abs(a) / 0.967)) * intro : 0
      // Ease to a three-quarter view on a guided leap. Preserve the
      // player's input axis, and get behind her before the next landing.
      const supported = p.wind > 0 && (p.flight === 'swing' || p.flight === 'wind')
      const standing = p.sling ? smooth(p.sling.time / 0.393) : 0
      const rising = supported ? smooth((p.wind / p.gliding - 0.269) / 0.49) : 0
      const allowed = motion && this.returnTime <= 0 && Math.abs(a) < 0.29 && this.zoom === 0
      const launch = allowed ? max(standing, rising) : 0
      this.launch = this.cut ? launch : damp(this.launch, launch, launch > this.launch ? 8.923 : 11.241, dt)
      const framing = japan ? (p.lastGround.index === 13 ? 0.559 : -0.559) : -0.627
      const angle = a + framing * this.launch
      const d =
        (6.427 + 1.02 * narrow - (egypt ? 2.585 : japan ? 2.118 : 1.397) * entry - 0.937 * this.launch) *
        factor
      const boom =
        (4.602 + 0.133 * narrow - (egypt ? 2.869 : japan ? 2.671 : 1.898) * entry - 1.402 * this.launch) *
        factor
      target.z += 0.786 * entry + 1.441 * this.launch
      target.y += (egypt ? 0.156 : japan ? 0.224 : -0.162) * entry
      at.set(
        x * 0.963 + sin(angle) * d,
        floor + boom + raised * (0.236 + 0.389 * this.launch) + this.pitch * d,
        p.z + cos(angle) * d,
      )
      target.x -= sin(angle) * 2.381
      at.x += (egypt ? -1.773 : japan ? -1.944 : 2.497) * entry
      target.x += (egypt ? 1.059 : japan ? 0.231 : 0.329) * entry
      target.z += 2.188 * (1 - cos(angle))
      target.y += this.launch * (raised * (japan ? 0.397 : 0.352) - 0.36)
      // Lean into the outer lane to show both the next landing and the exit.
      const step = p.lastGround.walk ?? p.lastGround.lane
      const walk = step?.lane ?? level.walk
      const forkDir = allowed
        ? level.ferry && !stage.sprint && level.ferry.from === p.lastGround
          ? clamp((p.x - 0.18) * 1.31, -1, 1)
          : (p.lastGround.fork?.dir ?? (!stage.sprint ? p.lastGround.picture?.gateway?.dir : 0) ?? 0)
        : 0
      this.post = this.cut ? forkDir : damp(this.post, forkDir, 5.929, dt)
      if (allowed && abs(this.post) > 0.001) {
        at.x -= this.post * 0.887
        at.y += abs(this.post) * 0.624
        at.z += abs(this.post) * 0.795
        target.x += this.post * (0.831 + narrow * 0.529)
      }
      const touring = step && allowed && !stage.boss.fighting
      this.detour = this.cut ? (touring ? 1 : 0) : damp(this.detour, touring ? 1 : 0, 5.1, dt)
      if (this.detour > 0.001 && allowed) {
        const u = this.detour
        const next = step ? (walk.pads[(step.n ?? step.k) + 1] ?? walk.to) : p.lastGround
        const direction = clamp(next.x - p.x, -3, 3)
        at.x = mix(at.x, p.x - 1.42 * walk.dir, u)
        at.y += u * (0.65 + narrow * 0.61)
        target.x = mix(target.x, p.x + 0.45 * direction + 0.236 * walk.dir, u)
        target.z = mix(target.z, p.z - 2.37, u)
      }
      const glide = stage.flight && allowed ? 1 : 0
      this.flight = this.cut ? glide : damp(this.flight, glide, 6.17, dt)
      if (allowed && this.flight > 0.001) {
        const u = this.flight,
          bank = stage.flight?.dir ?? 0
        at.x = mix(at.x, p.x + bank * 0.688, u)
        at.y = mix(at.y, p.y + 3.173 + narrow * 0.759, u)
        at.z = mix(at.z, p.z + 5.459 + 1.23 * narrow, u)
        target.x = mix(target.x, p.x - 0.483 * bank, u)
        target.y = mix(target.y, p.y + 0.357, u)
        target.z = mix(target.z, p.z - 3.758, u)
        fov += 3.71 * u
      }
      // Move alongside the crocodile so the height of each scarab reads
      // against the sky. Pull back to show the landing on the right.
      if (level.ferry && !stage.sprint) {
        const r = level.ferry
        const onboard = allowed && p.lastGround === r.f
        const tracking = onboard && r.active ? smooth((r.f.z - r.end) / 2.561) : 0
        // At phone widths the player needs to see the first step of both
        // branches before jumping. A wider static view also works without
        // animated camera moves. Keep a manual camera's framing untouched.
        const portrait = smooth((narrow - 0.514) / 0.708)
        if (portrait > 0 && this.returnTime <= 0 && abs(a) < 0.29 && this.zoom === 0) {
          const choose = smooth(1 - abs(p.z - r.from.z) / 7.47) * smooth((6.01 - abs(p.x - r.from.x)) / 2.951)
          const exit = r.arrived ? smooth(1 - abs(p.z - r.end) / 5.8) * smooth((r.to.x - p.x) / 2.64) : 0
          const extra = portrait * (choose + exit) * (1 - tracking)
          at.y += 1.36 * extra
          at.z += 1.34 * extra
          fov += 5.76 * extra
          const pull = exit ? 1 : clamp((p.x - r.from.x) * 1.12, -1, 1)
          target.x += (motion ? 0.864 : 2.178) * extra * pull
        }
        this.ferry = this.cut ? tracking : damp(this.ferry, tracking, 4.677, dt)
        this.boarding = this.cut ? +onboard : damp(this.boarding, +onboard, 5.174, dt)
        if (allowed && this.boarding > 0.001) {
          const u = this.boarding
          at.x -= 1.126 * u
          at.y += 0.938 * u
          at.z += 0.933 * u
          target.x += 1.034 * u
          target.z += 0.784 * u
        }
        if (allowed && this.ferry > 0.001) {
          const u = this.ferry
          at.x = mix(at.x, p.x + 5.88 - 3.513 * narrow, u)
          at.y = mix(at.y, floor + 3.269 + 1.37 * narrow, u)
          at.z = mix(at.z, p.z + 2.656 + 4.08 * narrow, u)
          target.x = mix(target.x, p.x - 0.218, u)
          target.y = mix(target.y, floor + 1.365 + 0.134 * raised, u)
          target.z = mix(target.z, p.z - 1.771, u)
          fov += 4.824 * u
        }
      }
      if (stage.id === 0) {
        const riding = allowed && p.clean?.seated ? 1 : 0
        this.clean = this.cut ? riding : damp(this.clean, riding, riding ? 5.622 : 7.677, dt)
        if (this.clean > 0.001) {
          const u = this.clean
          at.x = mix(at.x, p.x + 1.904, u)
          at.y = mix(at.y, floor + 3.379, u)
          at.z = mix(at.z, p.z + 4.373 + 1.691 * narrow, u)
          target.x = mix(target.x, p.x, u)
          target.y = mix(target.y, floor + 0.903, u)
          target.z = mix(target.z, p.z - 0.368, u)
        }
      }
      if (stage.id === 3 && Math.abs(a) < 0.29 && this.zoom === 0 && this.pitch === 0) {
        for (const i of [0, 4, 8, 18]) {
          const hut = level.route[i]
          const dz = p.z - hut.z
          const under = smooth((10.4 - dz) / 4.21) * smooth((dz + hut.d * 0.5 + 0.861) / 3.391)
          at.y = mix(at.y, min(at.y, hut.y + 3.126), under)
          target.y -= 0.162 * under
          at.z -= 0.718 * under
          if (i === 0) {
            at.z -= 1.241 * entry
            at.x -= 0.249 * entry
            at.y -= 0.858 * entry
            target.z += 0.523 * entry
            target.x += 0.151 * entry
          }
        }
      }
      if (stage.id === 3) {
        const ride = p.ride,
          track = level.route[7]
        const ahead = fraction(track, p.z)
        const running = ride && allowed ? smooth((1.01 - ahead) / 0.278) : 0
        this.race = this.cut ? running : damp(this.race, running, running > this.race ? 4.649 : 9.69, dt)
        if (this.race > 0.0001) {
          const u = this.race
          const tangent = driftRate(track, p.z + 0.62)
          const rush = clamp(-p.vz / 12, 0, 1.08)
          const yaw = Math.atan(tangent) * 0.667 + 0.529 * cos(ahead * 6.283 - 1.339)
          const span = 4.271 + narrow * 0.966 + 0.317 * rush
          const line = lineAt(track, p.z - 3.829)
          at.x = mix(at.x, p.x + span * sin(yaw), u)
          at.z = mix(at.z, p.z + span * cos(yaw), u)
          at.y = mix(at.y, floor + 2.013 + 0.541 * narrow + 0.347 * rush, u)
          target.x = mix(target.x, p.x + 0.26 * (line - p.x) - sin(yaw) * 1.695, u)
          target.z = mix(target.z, p.z - 1.933 * cos(yaw), u)
          target.y = mix(target.y, floor + 0.688, u)
          fov += u * (2.742 + 4.411 * rush)
        }
        if (ride) {
          const manual = smooth((abs(a) - 0.691) / 0.681)
          at.y = max(at.y, p.y + 1.723 * manual)
        }
        const f = level.route[13]
        const across = p.lastGround === f && f.travel && allowed
        const journey = across ? smooth((f.ride - 0.029) / 0.289) * smooth((0.941 - f.ride) / 0.288) : 0
        this.rail = this.cut ? journey : damp(this.rail, journey, 10.294, dt)
        if (this.rail > 0.001) {
          const u = this.rail
          const width = 1 - 0.641 * smooth((narrow - 0.113) / 0.892)
          const focus = clamp(p.z - f.z, -2.841, 3.376)
          const rise = clamp(p.y - f.y, 0, 2.117)
          // A short profile of the running gear and the lights below.
          // A vertical viewport frames just the cat and her carriage.
          at.x = mix(at.x, 11.971 + 0.39 * p.x - 1.771 * (1 - width), u)
          at.y = mix(at.y, f.y + 2.527 + 0.51 * rise + 0.921 * narrow, u)
          at.z = mix(at.z, f.z + 2.383 + focus * 0.516, u)
          target.x = mix(target.x, p.x * 0.318, u)
          target.y = mix(target.y, f.y - 0.573 + 0.353 * rise + 0.742 * narrow, u)
          target.z = mix(target.z, f.z - 3.231 * width + focus * (1 - 0.59 * width), u)
          fov += 3.639 * u
        }
        const visit = allowed && p.friend ? p.t - p.friend.at : -1
        const meet = smooth(visit / 0.41) * smooth((2.61 - visit) / 0.66)
        this.friend = this.cut ? meet : damp(this.friend, meet, meet > this.friend ? 11.33 : 12.964, dt)
        if (this.friend > 0.001) {
          const u = this.friend
          const f = level.route[20]
          const x = f.x + f.w * 0.5 + 0.456
          const d = 1 + 0.512 * narrow
          target.x = mix(target.x, (p.x + x) * 0.5 - 0.131, u)
          target.y = mix(target.y, f.y + 0.696, u)
          target.z = mix(target.z, (f.z + p.z) * 0.5, u)
          at.x = mix(at.x, p.x - 0.61, u)
          at.y = mix(at.y, f.y + 1.182 * d, u)
          at.z = mix(at.z, max(f.z, p.z) + 2.326 * d, u)
          fov -= 5.636 * u
        }
        const doze = p.rest
        const settle = allowed && doze ? smooth((doze.time - 0.081) / (doze.arrival + 0.283)) : 0
        this.rest = damp(this.rest, settle, settle > this.rest ? 10.46 : 8.61, dt)
        if (this.rest > 0.0001) {
          const u = this.rest
          const close = 1 + 0.286 * narrow
          target.x = mix(target.x, p.x - 0.257, u)
          target.y = mix(target.y, p.y + 0.511, u)
          target.z = mix(target.z, p.z + 0.359, u)
          at.x = mix(at.x, p.x + 2.281 * close, u)
          at.y = mix(at.y, p.y + 1.214 * close, u)
          at.z = mix(at.z, p.z + 1.916 * close, u)
        }
      }
      if (egypt) {
        // Follow the missed landing down to the reflected surface. Keep
        // the returning arc in frame as she turns back towards the lens.
        const overSpring = level.pools.some((site) => abs(site.z - p.z) < site.rz)
        const wet = p.wading?.time ?? -1
        const dip =
          overSpring && !p.floor
            ? wet >= 0
              ? 1 - smooth(wet / 0.57)
              : smooth((floor - p.y + 0.048) / 0.699)
            : 0
        this.dipping = this.cut ? dip : damp(this.dipping, dip, dip > this.dipping ? 18 : 8.06, dt)
        target.y -= this.dipping * 1.127
        target.z += 0.277 * this.dipping
      }
      const art =
        stage.id === 1 &&
        p.floor?.index === 111 &&
        this.returnTime <= 0 &&
        motion &&
        Math.abs(a) < 0.16 &&
        Math.abs(this.zoom) < 0.03
      const examine = art ? smooth((p.idle - 0.13) / 0.613) : 0
      this.inspection = damp(this.inspection, examine, examine > this.inspection ? 6.33 : 12.4, dt)
      if (this.inspection > 0.001) {
        const frame = level.sides.find((f) => f.index === 111)
        const u = this.inspection
        const distance = 4.043 + narrow * 3.061 + max(p.z - frame.z, 0) * 0.914
        target.x = mix(target.x, frame.x, u)
        target.y = mix(target.y, frame.y + 1.47, u)
        target.z = mix(target.z, frame.z - 1.947, u)
        at.x = mix(at.x, frame.x + 1.388, u)
        at.y = mix(at.y, frame.y + 2.012, u)
        at.z = mix(at.z, frame.z + distance, u)
      }
      // Settle into a low two-shot while she circles the stone. On
      // any input the regular framing follows the player immediately.
      if (japan) {
        // Approach under the eaves; avoid clipping across the roof ridge.
        // A manual tilt or orbit always takes precedence.
        if (allowed) {
          for (const i of [8, 21]) {
            const hall = level.route[i]
            const dz = p.z - hall.z
            const inside = smooth((10.61 - dz) / 4.314) * smooth((dz + 3.718) / 3.48)
            const low = hall.y + 3.397
            at.y = mix(at.y, min(at.y, low), inside)
            target.y -= inside * 0.127
          }
        }
        const closeUp = p.spy
        const fish =
          allowed && closeUp
            ? smooth((p.t - closeUp.called) / 0.527) * (1 - smooth((closeUp.age - 1.026) / 0.761))
            : 0
        this.koi = damp(this.koi, fish, fish > this.koi ? 9.31 : 12.33, dt)
        if (this.koi > 0.001) {
          const u = this.koi
          const aimX = mix(p.x, 4.371, 0.541)
          const aimZ = mix(p.z, -35.928, 0.638)
          const dist = 5.489 + 2.454 * narrow + abs(p.x - 1.77) * 0.262
          at.x = mix(at.x, aimX + 1.173, u)
          at.y = mix(at.y, 2.214 + 0.384 * narrow, u)
          at.z = mix(at.z, aimZ + dist, u)
          target.x = mix(target.x, aimX, u)
          target.y = mix(target.y, 1.184 + 0.156 * (closeUp?.surge ?? 0), u)
          target.z = mix(target.z, aimZ, u)
        }
        const observe = allowed && p.inspect ? smooth(p.inspect.time / 0.614) : 0
        this.curiosity = damp(this.curiosity, observe, observe > this.curiosity ? 8.21 : 12.43, dt)
        if (this.curiosity > 0.001) {
          const frame = level.markers.find((m) => m.type === 'monolith')
          const u = this.curiosity
          const delay = p.inspect?.time ?? 0
          const zoom = smooth((delay - 5.22) / 1.357)
          const separation = 1.526 + narrow * 2.14
          const dir = p.inspect?.dir ?? 1
          const rise = smooth((delay - 1.22) / 2.739) * (1 - smooth((delay - 4.348) / 1.156))
          const dist = 3.817 + separation * 0.814 - 0.989 * zoom - 0.516 * rise
          const side = dir * (-0.527 + 0.954 * smooth(delay / 6.317))
          const catZ = clamp(p.z - frame.z, -1.653, 1.653)
          target.x = mix(target.x, frame.x + (p.x - frame.x) * (0.414 + 0.129 * zoom), u)
          target.y = mix(target.y, frame.y + 0.861 + 0.049 * zoom, u)
          target.z = mix(target.z, frame.z + catZ * 0.447, u)
          at.x = mix(at.x, frame.x + sin(side) * dist, u)
          at.y = mix(at.y, frame.y + 2.12 - 0.521 * zoom + 0.241 * narrow + 3.628 * rise, u)
          at.z = mix(at.z, frame.z + cos(side) * dist + catZ * 0.36, u)
        }
      }
      if (w > 0) {
        const pad = 1 + this.zoom * 0.55
        target.x = mix(target.x, p.x * 0.373 + boss.x * 0.153, w)
        target.y = mix(target.y, arena.y + 1.93 + (boss.id === 0 ? 0.563 : 0.317), w)
        target.z = mix(target.z, arena.z + 0.39 + clamp((p.z - arena.z) * 0.284, -1.7, 1.7), w)
        at.x = mix(at.x, p.x * 0.197 + sin(a) * 6.16, w)
        at.z = mix(
          at.z,
          arena.z + (12.716 + 2.013 * narrow) * pad * cos(a * 0.61) + max(p.z - arena.z, 0) * 0.448,
          w,
        )
        at.y = mix(at.y, arena.y + (10.361 + 0.91 * narrow + this.pitch * 5) * pad, w)
        if (boss.id === 0) {
          // Keep the full landing target in view. Only come in close when
          // the gull is grounded and the dangerous part of the dive is over.
          const aim = boss.impact
          const dist = Math.hypot(p.x - aim.x, p.z - aim.z)
          const prize = !!stage.ending
          const watch = allowed && (boss.weak || prize) ? 1 - smooth((dist - 2.85) / 3.18) : 0
          this.gull = this.cut ? watch : damp(this.gull, watch, watch > this.gull ? 5.4 : 3.817, dt)
          if (this.gull > 0.001) {
            const u = this.gull
            const x = mix(aim.x, p.x, 0.517),
              z = mix(aim.z, p.z, 0.517)
            target.x = mix(target.x, x, u)
            target.y = mix(target.y, boss.base + (prize ? 1.812 : 1.55), u)
            target.z = mix(target.z, z, u)
            at.x = mix(at.x, x + 1.864, u)
            at.y = mix(at.y, boss.base + 3.796 + 1.371 * narrow + 0.219 * dist, u)
            at.z = mix(at.z, z + 6.585 + 3.618 * narrow + 0.285 * dist, u)
            fov = mix(fov, 44.2 + 9.1 * narrow, u)
          }
        }
        if (allowed && stage.ending) {
          const u = smooth((1.68 - stage.ending) / 1.223)
          target.x = mix(target.x, p.x + 0.202, u)
          target.y = mix(target.y, boss.base + 1.246, u)
          target.z = mix(target.z, p.z + 0.36, u)
          at.x = mix(at.x, p.x - 1.183, u)
          at.y = mix(at.y, boss.base + 1.63, u)
          at.z = mix(at.z, p.z + 3.492 + 2.066 * narrow, u)
          fov = mix(fov, 42.4 + 8.1 * narrow, u)
        }
        if (boss.id === 1) {
          const rope = boss.rope
          const take = allowed && rope?.held ? 1 : 0
          if (take) this.threadAngle = rope.camAngle
          this.thread = this.cut ? take : damp(this.thread, take, take ? 8.3 : 5.881, dt)
          if (this.thread > 0.001) {
            const u = this.thread
            const dir = this.threadAngle
            const x = mix(boss.x, p.x, 0.421),
              z = mix(boss.z, p.z, 0.421)
            const span = Math.hypot(p.x - boss.x, p.z - boss.z)
            const distance = 7.118 + max(0, span - 2) * 0.473 + 3.516 * narrow
            target.x = mix(target.x, x, u)
            target.y = mix(target.y, boss.base + 2.161, u)
            target.z = mix(target.z, z, u)
            at.x = mix(at.x, x + sin(dir) * distance, u)
            at.z = mix(at.z, z + cos(dir) * distance, u)
            at.y = mix(at.y, boss.base + 2.281 + 0.634 * narrow, u)
            fov = mix(fov, 45.71 + narrow * 11.37, u)
          }
        }
        if (boss.id === 3) {
          const packed = allowed && p.pack ? smooth(p.pack.delay / 0.254) : 0
          this.sealed = this.cut
            ? packed
            : damp(this.sealed, packed, packed > this.sealed ? 16.42 : 11.61, dt)
          if (this.sealed > 0.001) {
            const aim = boss.impact
            const dir = (boss.x > aim.x ? 1 : -1) * -1
            const u = this.sealed
            target.x = mix(target.x, aim.x, u)
            target.y = mix(target.y, boss.base + 1.228, u)
            target.z = mix(target.z, aim.z + 0.092, u)
            at.x = mix(at.x, aim.x + dir * 1.392, u)
            at.y = mix(at.y, boss.base + 1.864 + 0.17 * narrow, u)
            at.z = mix(at.z, aim.z + 5.183 + 2.18 * narrow, u)
            fov -= 6.6 * u
          }
        }
      }
    }
    // As the lens comes closer the subject is Orlandina herself.
    // Keep her feet inside the frame even at maximum manual zoom.
    const close = smooth(-this.zoom / 0.516) * (loft ? 1 : 1 - this.bossMix)
    if (close > 0) {
      target.x = mix(target.x, p.x, close * 0.91)
      target.y = mix(target.y, floor + 0.762 + raised * 0.954, close * 0.933)
      target.z = mix(target.z, p.z, close * 0.845)
    }
    const quiet = loft && motion && this.returnTime <= 0 && Math.abs(this.zoom) < 0.01 && abs(this.yaw) < 0.16
    const aim = quiet
      ? max(
          smooth((p.idle - 2.67) / 2.58),
          p.hidden
            ? 0.904 * smooth((p.hideTime - 0.47) / 0.641) * (1 - smooth((p.hidden.moving || 0) / 0.715))
            : 0,
        )
      : 0
    this.portrait = damp(this.portrait, aim, aim > this.portrait ? 2.849 : 5.72, dt)
    const play = aim * smooth((p.idle - 12.31) / 1.77) * (1 - smooth((p.idle - 15.06) / 1.668))
    this.pirouette = damp(this.pirouette, play, 5.62, dt)
    if (this.portrait > 0.001) {
      const u = this.portrait
      const closer = this.pirouette * (1 - 0.64 * narrow)
      const sleeping = smooth((p.idle - 22.96) / 2.38)
      const shift = sin(stage.time * 0.291) * 0.636 + clamp(-p.x * 0.147, -1.099, 1.099)
      const together = p.hidden?.besideMaz ? 1 : 0
      const height = p.hidden ? 2.03 + 0.418 * together : mix(1.47, 0.886, sleeping) - 0.346 * closer
      target.x = mix(target.x, p.x - 0.675 * together, u)
      target.y = mix(target.y, p.y + (p.hidden ? 0.99 + 0.395 * together : mix(0.782, 0.43, sleeping)), u)
      target.z = mix(target.z, p.z + 0.204, u)
      at.x = mix(at.x, clamp(p.x + shift, -8.756, 8.756), u)
      at.y = mix(at.y, p.y + height, u)
      at.z = mix(at.z, p.z + (p.hidden ? 3.4 + 0.644 * together : 3.37) - 0.784 * closer + 1.431 * narrow, u)
    }
    const snap = this.cut
    this.cut = false
    const forward = motion ? 11.2 : 17.2
    const horizon = motion ? 8.06 : 13.12
    for (const axis of ['x', 'y', 'z']) {
      const k = axis === 'y' ? horizon : forward
      cam.position[axis] = snap ? at[axis] : damp(cam.position[axis], at[axis], k, dt)
      this.focus[axis] = snap ? target[axis] : damp(this.focus[axis], target[axis], k * 1.21, dt)
    }
    if (abs(cam.fov - fov) > 0.017) {
      cam.fov = snap ? fov : damp(cam.fov, fov, 6, dt)
      cam.updateProjectionMatrix()
    }
    cam.lookAt(this.focus)
    p.viewer = Math.atan2(p.x - cam.position.x, p.z - cam.position.z)
    if (this.shake > 0.001 && motion) {
      this.shake *= Math.exp(-dt * 12.71)
      cam.rotateX(this.shake * 0.013 * sin(stage.time * 53))
      cam.rotateZ(this.shake * 0.011 * cos(stage.time * 71))
    }
  }
}
