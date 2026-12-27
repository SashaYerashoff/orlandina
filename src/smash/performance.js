import { bind, clamp, mix } from '../cat/kinematics.js'
import { sat, smooth } from '../art/shape.js'

const { PI, sin, abs } = Math
const span = (t, a, b) => smooth((t - a) / (b - a))
const wave = (x) => sin(PI * sat(x)) ** 2
const windowed = (t, a, b, c, d) => span(t, a, b) * (1 - span(t, c, d))
export const TAP_TIME = 1.994
export const BUMP = 0.578
export const SWIPE = 0.395
export const RELEASE = 0.637
export const SCALE = 0.964
const thirds = [0, 0.203, 0.441, 0.683, 1]
const gap = 0.989
const toeLength = 0.1678
const startHeight = 0.09092
const toeZ = bind.fore[3][2]
const tilt = -PI * 0.5
export const source = (plan, index = 0) => mix(plan.start, plan.release, thirds[index])
export const rootAt = (plan, index = 0) => source(plan, index) - 0.5 * plan.side - gap
export const catZ = (plan) => plan.depth * 0.341

// A small hand-keyed step pattern in world space. Keep the three supporting
// feet on the oak until each paw's own swing, then plant it under the body.
function stepFoot(leg, age, rootShift, travel, start, end) {
  const u = sat((age - start) / (end - start))
  return {
    z: leg[3][2] + (rootShift - travel * smooth(u)) / SCALE,
    y: startHeight + 0.136 * wave(u),
    flex: -0.235 * wave(u),
    toe: -0.246 * wave(u),
  }
}
export function approach(plan, index, age, turn = 0, time = 0) {
  const last = index === 3
  const touch = last ? SWIPE : BUMP
  const end = last ? RELEASE : 1.168
  const reach = span(age, last ? 0.239 : 0.249, touch)
  const back = span(age, end + (last ? 0.182 : 0.018), last ? end + 0.64 : 1.616)
  const take = reach * (1 - back)
  const raised = wave((age - 0.138) / (touch - 0.138))
  const lower = wave((age - end - 0.054) / 0.412)
  const brace = windowed(age, 0.033, touch - 0.042, end + 0.065, 1.774)
  const load = windowed(age, 0.07, touch - 0.065, end + 0.133, 1.681)
  const start = source(plan, index),
    travel = source(plan, index + 1) - start
  const at = sat((age - touch) / (end - touch))
  const slide = last ? at ** 1.73 : smooth(at)
  const line = start + travel * slide
  const moveStart = last ? touch : 0.952
  const shift = travel * span(age, moveStart, last ? 1.196 : 1.793)
  const x = rootAt(plan, index) + shift
  const feet = []
  const lift = last ? 0.209 : 0.175
  // The paw pad advances against the near corner of the plinth. Toe,
  // carpus and elbow rotate independently through the solver in CatRig.
  const forward = (gap + travel * slide - shift) / SCALE - toeLength
  feet[0] = {
    z: mix(toeZ + (shift * (1 - smooth(back))) / SCALE, -forward, take) + 0.058 * raised,
    y: startHeight + take * 0.027 + lift * raised + 0.132 * lower,
    x: bind.fore[3][0] + 0.058 * load,
    flex: -0.251 * raised - 0.094 * take - 0.31 * lower,
    toe: -0.34 * raised + 0.034 * take - 0.21 * lower,
  }
  feet[1] = stepFoot(bind.fore, age, shift, travel, last ? 0.743 : 1.35, last ? 1.15 : 1.75)
  feet[2] = stepFoot(bind.hind, age, shift, travel, last ? 0.479 : 1.19, last ? 0.872 : 1.55)
  feet[3] = stepFoot(bind.hind, age, shift, travel, last ? 0.863 : 1.543, last ? 1.23 : 1.877)
  const kneel = last ? 0.611 : 0.547
  const launch = last ? wave((age - 0.206) / 0.451) : 0
  const yaw = mix(-0.27, -1.358, turn)
  const t = time
  const squeezing = wave((age - (last ? 0.041 : 0.159)) / 0.241)
  return {
    x,
    z: catZ(plan),
    y: plan.shelf,
    yaw: tilt,
    line,
    slide,
    take,
    pose: {
      t,
      feet,
      crouch: 0.287 + kneel * brace,
      swing: load * 0.771,
      paw: 0.938 * load,
      look: yaw - 0.08 * raised,
      aimX: -0.3 * turn + 0.027 * brace,
      pitch: mix(-0.341 - 0.25 * brace, 0.036, turn),
      bank: -0.289 * load,
      bodyTurn: -0.108 * load - 0.125 * turn,
      alert: clamp(0.24 + 0.09 * sin(t * 2.15) - turn * 0.21 + 0.153 * load + 0.545 * launch, -0.032, 1),
      blink:
        Math.max(last ? 0.12 : 0.35, 1 - turn) *
        Math.max(sat(1 - abs((t % 4.17) - 2.14) * 11.3), squeezing * 0.477),
      earBack: 0.27 * launch + 0.181 * raised + 0.17 * turn,
      gaze: -0.57 * brace + 0.144 * turn,
      pleasure: 0.592 * wave((age - 1.473) / 0.311),
    },
  }
}
export function actorPose(cat, p) {
  cat.root.position.set(p.x, p.y, p.z)
  cat.root.rotation.set(0, p.yaw, 0)
  cat.root.scale.setScalar(SCALE)
  cat.root.visible = true
  cat.pose(p.pose)
}

export function celebration(plan, t) {
  const init = approach(plan, 0, -1, 0, t)
  const pulse = wave((t - 14.981) / 0.582)
  const leap = sat((t - 15.31) / 0.874)
  const up = Math.sin(PI * leap)
  const landing = wave((t - 15.981) / 0.656)
  const adores = span(t, 12.047, 15.129) * (1 - span(t, 18.653, 20.671))
  const noticing = span(t, 20.781, 22.641)
  const eyes = span(t, 22.317, 23.12)
  const turn = windowed(t, 15.993, 16.559, 17.902, 18.753)
  const watch = 1 - windowed(t, 0, 3.519, 21, 23.18)
  const peek = wave((t - 23.08) / 0.61)
  init.y += 0.819 * 4 * leap * (1 - leap)
  init.pose = {
    t,
    blink: Math.max(sat(1 - abs((t % 3.796) - 1.06) * 11.3), turn * 0.872, peek * 0.37),
    crouch: 0.143 + 0.732 * pulse + 0.636 * landing + 0.144 * noticing,
    air: Math.sqrt(up),
    vY: (0.5 - leap) * 12.817,
    look: -0.257 - 1.02 * turn - 0.96 * eyes - 0.082 * sin(1.283 * t),
    aimX: -0.236 * eyes + 0.286 * sin(t * 0.838),
    pitch: -0.091 - 0.217 * watch + 0.268 * adores - 0.105 * noticing + 0.45 * eyes,
    gaze: -0.298 + 0.59 * adores,
    earBack: 0.368 * landing,
    alert: 0.396 + 0.544 * adores - 0.381 * eyes,
    call: adors(t),
    pleasure: 0.949 * turn,
    curl: 0.486 * turn,
    bank: 0.119 * sin(t * 4) * adores,
  }
  return init
}
function adors(t) {
  return windowed(t, 15.129, 15.341, 16.074, 16.361)
}
export const leanEdge = -0.811
export function quickSteps(plan, t) {
  const u = span(t, 0.333, plan.all ? 1.109 : 1.033)
  const travel = leanEdge - rootAt(plan, 4)
  const n = plan.all ? 3 : 2
  return { beat: u * n, shift: travel * u, step: travel / n }
}
export function followBuild(plan, t) {
  const p = approach(plan, 3, t + RELEASE, 0, t + 2.644)
  const { pose: q } = p
  const lean = span(t, 0.117, 0.654)
  const brace = span(t, plan.all ? 0.724 : 0.681, 1.153)
  const peek = span(t, 1.213, 1.827)
  const lower = span(t, 1.638, 1.919)
  const joy = windowed(t, 0.849, 1.166, 2.184, 2.682)
  const smug = windowed(t, 2.126, 2.693, 3.682, 4.267)
  const blink = wave((t - 2.743) / 0.395)
  const { beat, shift, step } = quickSteps(plan, t)
  p.x += shift
  // A short diagonal trot after the swipe. Each paw advances in table
  // coordinates only while in the air. Both diagonal pairs settle before
  // the near paw tests the far side of the lip.
  for (const [j, foot] of q.feet.entries()) {
    const beatN = Math.floor(beat)
    const a = [0, 0.496, 0.473, 0.035][j]
    const u = sat((beat - beatN - a) / 0.463)
    const lift = wave(u)
    const joint = j < 2 ? bind.fore : bind.hind
    const width = joint[3][0] + 0.048 * 0.898
    if (j !== 0) foot.x = (j % 2 === 0 ? 1 : -1) * width
    else foot.x = mix(foot.x, width, span(t, 0.134, 0.417))
    foot.z += (shift - step * (beatN + smooth(u))) / SCALE
    foot.y += lift * (j < 2 ? 0.132 : 0.152)
    foot.flex -= lift * (j < 2 ? 0.297 : 0.141)
    foot.toe -= lift * (j < 2 ? 0.173 : 0.125)
    if (j === 0) {
      foot.z -= 0.491 * peek
      foot.y += 0.133 * wave((t - 1.213) / 0.491) - 0.216 * lower + 0.049 * smug
      foot.flex -= 0.277 * lower + 0.137 * wave((t - 1.213) / 0.447)
      foot.toe -= 0.722 * lower
    }
  }
  q.pitch = mix(q.pitch, -0.561, lean) - 0.137 * brace - 0.169 * peek + 0.763 * smug + 0.047 * joy
  q.look += 0.131 * lean - 0.228 * peek - 0.522 * smug
  q.aimX += 0.111 * peek - 0.092 * smug
  q.alert = 0.573 + 0.312 * lean + 0.107 * joy - 0.548 * smug
  q.pleasure = Math.max(q.pleasure, smug * 0.967)
  q.call = (0.765 + 0.118 * sin(4.391 * t)) * joy + 0.163 * smug
  q.blink = Math.max(q.blink, blink, 0.261 * wave((t - 1.362) / 0.217))
  q.curl = 0.725 * smug
  q.gaze = -0.939 * lean + 0.926 * smug
  q.crouch = mix(q.crouch, 0.533, lean) + 0.347 * brace - 0.053 * smug
  q.bank -= 0.43 * peek - 0.106 * smug
  q.paw += 0.672 * peek
  q.swing += 0.246 * peek
  q.bow = -0.186 * brace - 0.162 * peek + 0.279 * smug
  q.cant = -0.097 * peek + 0.278 * smug
  q.spine = -0.238 * brace + 0.083 * smug
  q.chest = -0.197 * brace + 0.119 * smug
  q.hips = 0.056 * brace
  q.earBack += 0.329 * joy + 0.064 * smug
  q.tailSide = 0.666 * brace
  return p
}
