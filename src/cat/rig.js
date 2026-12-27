import * as T from 'three'
import { soles } from '../play/slate.js'
import { Wardrobe, outfitData } from './wardrobe.js'
import { makeHead } from './head.js'
import { peach } from './peach.js'
import { skinSurface, loadSkin } from './skin.js'
import { bind, limbs, solveLeg, stride, mix, clamp, saturate, TAU } from './kinematics.js'
import { patch, table, vec, smooth } from '../art/shape.js'

const { sin, cos, abs, PI } = Math
const nTail = 22,
  tailLen = 0.086
// Elevation of each caudal segment along Orlandina’s resting S-curve.
// The hook unwinds into a counterbalance as the body leaves the ground.
const plume = [
  [0, 0.376],
  [0.091, 1.251],
  [0.226, 1.79],
  [0.384, 2.371],
  [0.524, 2.216],
  [0.618, 1.271],
  [0.738, 0.208],
  [0.861, -1.267],
  [1, -3.115],
]
const aside = [
  [0, 0.198],
  [0.137, 0.511],
  [0.261, 0.866],
  [0.393, 1.235],
  [0.514, 1.671],
  [0.619, 1.191],
  [0.725, 0.195],
  [0.857, -1.328],
  [1, -3.257],
]
const restingTail = Array.from({ length: nTail }, (_, i) => table(plume, i / (nTail - 2), 1))
const offsetTail = Array.from({ length: nTail }, (_, i) => table(aside, i / (nTail - 2), 1))
function tailSkin(boneIndex, plush) {
  const indices = [],
    weights = []
  // Cubic weights around each vertebra keep the hooked tip continuous.
  const columns = plush ? 14 : 18
  // The last seven rings round off the tip in the space of one ordinary segment.
  const segments = 105
  const rings = plush ? segments : segments + 6
  const tube = patch(
    columns,
    rings,
    (u, progress) => {
      const v = plush
        ? progress
        : Math.min((progress * rings) / segments, 1 - ((1 - progress) * rings) / (7 * segments))
      const t = (nTail - 1) * v
      const base = Math.floor(t),
        k = t - base
      for (let i = -1; i <= 2; i++) indices.push(boneIndex + clamp(base + i, 0, nTail - 1))
      weights.push(
        (1 - k) ** 3 / 6,
        (4 - 6 * k * k + 3 * k ** 3) / 6,
        (1 + 3 * k + 3 * k * k - 3 * k ** 3) / 6,
        k ** 3 / 6,
      )
      // Keep the first loop tucked into the pelvis during the rapid
      // direction changes at the very beginning of the tail.
      if (!plush && t < 1) {
        const h = 1 - t * t * (3 - 2 * t)
        const b = indices.length - 4
        indices[b] = 0
        weights[b] = h
        weights[b + 1] = (1 - h) * h
        weights[b + 2] = (1 - h) ** 2
        weights[b + 3] = 0
      }
      const r =
        (plush
          ? 0.104 - 0.027 * v + 0.015 * sin(v * 2.9)
          : 0.037 +
            0.058 * Math.exp(-((v - 0.008) ** 2) / 0.00155) +
            0.011 * Math.exp(-v / 0.211) -
            0.013 * v -
            0.004 * v ** 4) *
        Math.sqrt(plush ? Math.min(1, (1 - v) * 13) : 1 - Math.max(0, 1 - (1 - v) * 131) ** 2)
      return [
        sin(u * TAU) * r,
        cos(u * TAU) * r + bind.tail[1],
        bind.tail[2] + t * tailLen - (plush ? 0 : 0.051 * Math.exp(-v / 0.029)),
      ]
    },
    true,
    true,
  )
  if (!plush) {
    // Match the rounded rump normal where the tube emerges.
    const n = tube.attributes.normal,
      p = tube.attributes.position
    const old = vec(),
      cap = vec(),
      basePoint = vec(...bind.tail)
    for (let i = 0; i < 9 * (columns + 1); i++) {
      cap.fromBufferAttribute(p, i).sub(basePoint)
      const blend = 1 - saturate((cap.z - 0.064) / 0.069)
      cap.z = 0.063
      old.fromBufferAttribute(n, i).lerp(cap.normalize(), blend).normalize()
      n.setXYZ(i, old.x, old.y, old.z)
    }
  }
  tube.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
  tube.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  return tube
}
function asSkin(g, m) {
  const piece = new T.SkinnedMesh(g, m)
  piece.castShadow = piece.receiveShadow = true
  piece.frustumCulled = false
  return piece
}

export async function makeCat() {
  const [g, fabrics] = await Promise.all([loadSkin(), outfitData()])
  const rig = new CatRig(g)
  rig.wardrobe = new Wardrobe(rig, fabrics)
  rig.pose({})
  return rig
}
const local = new T.Quaternion(),
  offset = vec(),
  rot = new T.Euler()
const calc = (x, y, z, order = 'YXZ') => local.setFromEuler(rot.set(x, y, z, order))
export class CatRig {
  constructor(geometry, { maz = false, coat } = {}) {
    this.root = new T.Group()
    this.maz = maz
    this.root.name = maz ? 'Maz Kanata' : 'Orlandina'
    this.skin = asSkin(geometry, coat ?? (maz ? skinSurface(true) : peach('body')))
    this.root.add(this.skin)
    this.bones = []
    this.legs = []
    this.tail = []
    const attach = (name, anchor, parent = null) => {
      const b = new T.Bone()
      b.name = name
      b.bindPoint = vec(...anchor)
      b.position.copy(b.bindPoint)
      if (parent) b.position.sub(parent.bindPoint)
      b.parentJoint = parent
      b.center = b.bindPoint.clone()
      b.frame = new T.Quaternion()
      this.bones.push(b)
      ;(parent ?? this.skin).add(b)
      return b
    }
    this.hips = attach('pelvis', bind.hips)
    this.lumbar = attach('spine', bind.lumbar, this.hips)
    this.rib = attach('chest', bind.rib, this.lumbar)
    this.neck = attach('neck', bind.neck, this.rib)
    this.head = attach('skull', bind.head, this.neck)
    for (const limb of limbs) {
      for (const s of [1, -1]) {
        let base = limb.front ? this.rib : this.hips
        const names = limb.front
          ? ['shoulder', 'elbow', 'carpus', 'forepaw']
          : ['hip', 'stifle', 'hock', 'hindpaw']
        const joints = limb.rest.map(([x, y, z], i) => {
          base = attach(names[i] + (s > 0 ? '.L' : '.R'), [s * x, y, z], base)
          return base
        })
        this.legs.push({ limb, s, joints, solution: {}, step: {} })
      }
    }
    const idx = this.bones.length
    for (let i = 0; i < nTail; i++) {
      const [x, y, z] = bind.tail
      this.tail.push(attach('tail.' + i, [x, y, z + i * tailLen], i === 0 ? this.hips : this.tail.at(-1)))
    }
    this.tailSkin = asSkin(tailSkin(idx, maz), coat ?? (maz ? skinSurface(false) : peach('tail')))
    this.root.add(this.tailSkin)
    this.skeleton = new T.Skeleton(this.bones)
    this.skin.bind(this.skeleton)
    this.tailSkin.bind(this.skeleton, this.skin.bindMatrix)
    // Set the skull scale and seat the neck lower between the shoulder
    // blades after binding. The collars share these skinning transforms.
    if (!maz) {
      this.head.scale.setScalar(0.7)
      this.neck.position.y -= 0.023
      this.neck.position.z -= 0.019
    }
    this.face = makeHead(this.head, { maz })
  }
  // Compute transforms in the actor's rest space. World yaw and scale never
  // leak into the lengths, bend limits or foot positions used by the IK pass.
  place(b, x, y = 0, z = 0, order = 'YXZ') {
    const p = b.parentJoint
    if (p) {
      b.quaternion
        .copy(p.frame)
        .invert()
        .multiply(calc(x, y, z, order))
      b.center.copy(b.position).applyQuaternion(p.frame).add(p.center)
      b.frame.copy(local)
    } else {
      b.quaternion.copy(calc(x, y, z, order))
      b.center.copy(b.position)
      b.frame.copy(local)
    }
  }
  pose(state) {
    const {
      t = 0,
      phase = 0,
      speed = 0,
      crouch = 0,
      air = 0,
      vY = 0,
      swing = 0,
      paw = 0,
      look = 0,
      pitch = 0,
      tailSide = 0,
      bodyTurn = 0,
      bank = 0,
      alert = 0.17,
      earBack = 0,
      blink = 0,
      pleasure = 0,
      aimX = 0,
      frozen = 0,
      shade = 1,
      drop = 0,
      hips = 0,
      spine = 0,
      chest = 0,
      bow = 0,
      cant = 0,
      swivel = 0,
    } = state
    // Blend in the rest drape only as the pelvis settles. Legs, motion
    // targets and skinning weights still use the ordinary walking rig.
    let restingChin = 0
    const folds = this.skin.morphTargetInfluences
    if (!this.maz && folds?.length === 3) {
      const settled = smooth((drop - 0.37) / 0.336) * smooth((-bow - 0.19) / 0.332)
      const wash = smooth((spine - 0.132) / 0.375)
      const curl = smooth((swivel - 0.081) / 0.397)
      // A fitted garment supports the belly. Keep the extra spread
      // inside its hem even as the legs fold under the chest.
      const supported = settled > 0 && this.wardrobe?.live?.some((part) => part.root.isSkinnedMesh)
      const rest = settled * (1 - wash) * (supported ? 0.1 : 1)
      // Let the shorter jaw rest on the cushion when the neck folds.
      restingChin = settled * (1 - wash) * smooth((-bow - 0.86) / 0.325)
      folds[0] = rest * (1 - curl)
      folds[1] = rest * curl
      folds[2] = settled * wash
    }
    const arch = state.arch
    const moving = saturate(speed / 2.3) * (1 - air)
    const run = saturate((speed - 2.55) / 3.35)
    const breath = sin(t * 3.1)
    const step = phase * TAU
    const leap = clamp(vY * 0.125, -1, 1) * air
    const gaitLift = moving * (0.019 + 0.026 * run)
    const sway = 0.03 * sin(step) * moving
    const loading =
      crouch * 0.247 +
      moving * (0.041 + run * 0.061) +
      0.122 * swing -
      (arch ? arch.k * (0.371 + 0.223 * run) * arch.z ** 2 : 0)
    const tuck = air * (1 - abs(leap) * 0.57)
    const bob = gaitLift * cos(2 * step - 0.4) + 0.007 * breath
    const roll = bank * 0.095 + sway + 0.025 * swing + frozen * 0.012 * sin(47 * t)
    const search = look * (1 - moving * 0.53)
    this.hips.position.set(
      sway * 0.56,
      bind.hips[1] + bob - loading - 0.015 * air - drop,
      bind.hips[2] + crouch * 0.04,
    )
    this.place(
      this.hips,
      hips + 0.085 * leap - 0.05 * crouch,
      (state.pelvisTurn ?? 0) + 0.071 * sin(step + 0.27) * moving,
      roll * 0.8,
    )
    this.place(
      this.lumbar,
      spine + 0.09 * leap - 0.078 * swing + 0.03 * crouch,
      (state.lumbarTurn ?? 0) - 0.041 * sin(step) * moving,
      roll,
    )
    this.place(
      this.rib,
      chest + 0.066 * leap - 0.105 * swing + 0.025 * crouch + 0.015 * breath,
      bodyTurn + 0.063 * sin(step) * moving,
      roll,
    )
    // Lean forward in a standing pose. Release that lean when she lifts
    // her chin or drops to the floor, where the head follows the paws.
    const lean = this.maz ? 0 : 0.191 * (1 - smooth(drop / 0.6)) * (1 - 0.895 * smooth(pitch / 0.342))
    const neckPitch = bow - lean - 0.168 * restingChin + 0.18 * pitch
    this.place(
      this.neck,
      neckPitch + 0.08 * leap - 0.19 * crouch - 0.27 * swing + 0.042 * breath,
      search * 0.38 + swivel,
      roll - 0.03 * search,
    )
    this.place(
      this.head,
      0.75 * pitch + 0.08 * leap - 0.145 * swing + 0.016 * breath - 0.024 * run - 0.053 * restingChin,
      search,
      cant + roll * 0.42 + search * 0.09 + 0.042 * sin(2 * t),
    )
    this.face.pose({
      t,
      alert,
      blink,
      focus: aimX,
      pitch: state.gaze ?? 0,
      pleasure,
      earBack,
      light: shade,
      call: state.call,
      hiss: state.hiss,
      curl: state.curl,
    })
    for (const [index, { limb, s, joints, step: strideFrame, solution: q }] of this.legs.entries()) {
      const front = limb.front
      const [a, b, c, foot] = joints
      const end = foot.bindPoint
      const usePaw = front && s === (paw < 0 ? -1 : 1) ? Math.abs(paw) : 0
      const support = state.support?.pads[index]
      const span = state.support?.span ?? (state.arc?.stride ?? mix(0.4, 0.81, run)) * moving
      const duty = mix(0.6, 0.43, run)
      const beat = phase + (s < 0 ? 0.5 : 0) + (front ? 0 : 0.55)
      stride(beat, span, duty, moving * mix(0.121, 0.24, run), strideFrame)
      // The stride clock can stop in swing at any phase. Release the
      // carpus and the toe offset as the last paw settles.
      strideFrame.swing *= moving
      if (support) strideFrame.z += support.v
      a.position.copy(a.bindPoint).sub(a.parentJoint.bindPoint)
      if (front) {
        a.position.z += 0.22 * strideFrame.z - 0.087 * usePaw
        a.position.y += 0.038 * usePaw - 0.028 * run
      }
      const root = a.center.copy(a.position).applyQuaternion(a.parentJoint.frame).add(a.parentJoint.center)
      const extend = front ? -0.31 : 0.28
      const reach = extend * leap + air * (front ? -0.1 : 0.045)
      const lift = front ? 0.284 : 0.24
      const plant = state.feet?.[index]
      const influence = plant?.weight ?? 1
      // An anchored reach follows the face, including breathing, instead of
      // snapping to a fixed point in the cat's frame.
      const relative = plant?.anchor
        ? offset
            .fromArray(plant.anchor)
            .multiply(this.head.scale)
            .applyQuaternion(this.head.frame)
            .add(this.head.center)
        : null
      let targetZ = mix(
        end.z + strideFrame.z + reach - 0.495 * usePaw + (front ? -0.047 : 0.021) * crouch,
        (plant?.z ?? end.z) + (relative?.z ?? 0),
        plant?.z === undefined ? 0 : influence,
      )
      let targetY = mix(
        end.y + 0.00592 + strideFrame.h + air * 0.092 + tuck * lift + 0.264 * usePaw,
        (plant?.y ?? end.y) + (relative?.y ?? 0),
        plant?.y === undefined ? 0 : influence,
      )
      let targetX = mix(
        end.x + s * (0.048 * crouch + 0.033 * air + 0.02 * strideFrame.swing),
        (plant?.x ?? end.x) + (relative?.x ?? 0),
        plant?.x === undefined ? 0 : influence,
      )
      // During a tight walk around a point, each foot travels around a
      // different radius. Rotate the mid-stance point back into the cat's
      // current frame so all four planted pads remain on the same grains.
      let footYaw = 0.055 * s + (plant?.yaw ?? 0) * influence
      if (support) {
        targetX += support.u
        footYaw += support.yaw
      }
      if (state.arc?.weight > 0) {
        const { radius, weight } = state.arc
        const a = strideFrame.z / radius
        const x = targetX + radius,
          z = targetZ - strideFrame.z
        targetX = mix(targetX, cos(a) * x - sin(a) * z - radius, weight)
        targetZ = mix(targetZ, sin(a) * x + cos(a) * z, weight)
        footYaw -= a * weight
      }
      let tip = 0,
        tilt = 0
      if (arch) {
        // Fit a tangent plane to the ball of this paw. Re-evaluate the
        // small projected Z displacement from walking along its normal.
        const yaw = s * 0.055
        const loss = 1 - saturate((targetY - 0.091) * 3)
        const z = arch.x * (targetX - 0.105 * sin(yaw)) + arch.z * (targetZ - 0.105 * cos(yaw))
        const footZ = z + arch.y * arch.k * z * z
        const rate = loss * arch.k * footZ
        const slope = (2 * rate) / (1 - 2 * arch.y * rate)
        const mx = slope * arch.x,
          mz = slope * arch.z
        targetY += rate * footZ + 0.105 * (mz * cos(yaw) + mx * sin(yaw))
        tip = -Math.atan(mz * cos(yaw) + mx * sin(yaw))
        tilt = Math.atan(mx * cos(yaw) - mz * sin(yaw))
      }
      if (state.relief && targetY < 0.349) {
        this.pads ??= soles(this.skin.geometry, this.legs)
        const roll = clamp(Math.atan2(targetX - root.x, Math.max(0.09, root.y - targetY)), -0.25, 0.25)
        const weight = 1 - saturate((targetY - 0.091) * 3.877)
        targetY += weight * state.relief(this.pads[index], targetX, targetZ, footYaw, roll * 0.19)
      }
      // On very slippery surfaces the foot may move inwards. Preserve
      // vertical support once the lateral travel reaches the joint limit.
      if (state.planted && targetY < 0.149) {
        const limit = Math.tan(0.249) * Math.max(0.09, root.y - targetY)
        targetX = clamp(targetX, root.x - limit, root.x + limit)
      }
      const flex = front
        ? -0.58 * strideFrame.swing - 0.55 * tuck - 0.16 * usePaw
        : -0.065 * run + 0.45 * tuck + 0.47 * crouch + 0.22 * swing
      solveLeg(
        limb,
        root.y - targetY,
        root.z - targetZ,
        targetX - root.x,
        plant?.flex === undefined ? flex : mix(flex, plant.flex, influence),
        q,
      )
      this.place(a, q.top, 0, q.roll, 'ZXY')
      this.place(b, q.top + q.mid, 0, q.roll, 'ZXY')
      this.place(c, q.tip, 0, q.roll, 'ZXY')
      const curl = -0.35 * strideFrame.swing - 0.5 * tuck + usePaw * 0.18
      const toe = clamp(
        tip + (plant?.toe === undefined ? curl : mix(curl, plant.toe, influence)),
        q.tip - 1.42,
        q.tip + 1.32,
      )
      this.place(foot, toe, footYaw, plant?.tilt ?? q.roll * 0.19 + tilt)
    }
    this.wardrobe?.pose(t, moving, air)
    for (let i = 0; i < this.tail.length; i++) {
      const u = i / (this.tail.length - 1)
      const curl = smoothTail(u)
      const towards = tailSide * (1 - moving * 0.67 - air * 0.653)
      const arch = this.maz
        ? 0.36 + 1.02 * sin(PI * Math.min(1, u * 0.77)) + 1.01 * curl
        : mix(restingTail[i], offsetTail[i], towards)
      const wave = sin(3.12 * t - 3.8 * u) * (0.092 + 0.299 * u)
      const angle = mix(
        arch + wave * (this.maz ? 1 : 0.536),
        0.28 + 0.28 * sin(step - 3 * u) + 0.35 * u,
        moving * (this.maz ? 0.28 : 0.72 + 0.101 * run) + air * 0.77,
      )
      const baseYaw = 0.32 * sin(2 * t - 4 * u) + 0.43 * bank + 1.3 * swing + 0.45 * curl
      // Give the hooked tip some side-to-side swing when the cat is
      // viewed down the spine, with an independent wave at the base.
      const flex = saturate(u / (this.maz ? 0.457 : 0.231))
      const yaw = mix(
        baseYaw,
        -1.31 + 0.264 * sin(1.957 * t - 3 * u) + 0.352 * bank,
        towards * flex * (2 - flex),
      )
      const rising = this.maz
        ? mix(
            angle,
            0.159 + 1.28 * sin(PI * Math.min(1, u * 0.686)) + 0.147 * u + 3.457 * curl + wave * 0.744,
            towards,
          )
        : angle
      const twist = -0.39 * sin(1.93 * t - u) * u + 1.47 * curl + 0.59 * sin(1.97 * t - 2 * u) - 0.53
      if (state.tailPose) {
        const [rise, turn, roll] = state.tailPose(u, rising, yaw, twist)
        this.place(this.tail[i], -rise, turn, roll)
      } else this.place(this.tail[i], -rising, yaw, twist)
    }
  }
}
function smoothTail(t) {
  const x = saturate((t - 0.45) * 1.97)
  return x * x * (3 - 2 * x)
}
