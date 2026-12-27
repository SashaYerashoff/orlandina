import { mix, bind } from '../cat/kinematics.js'
import { sat, smooth } from '../art/shape.js'

const { sin, cos, min, max, PI, exp } = Math
export const STAND = 1.449
export const LEAP = 1.986
export const DOWN = 2.978
export const SOFA = 2.283
const bearing = -1.791
const length = 4.617
const size = [1.086, 0.919, 1.022]
const radius = 4.612
const step = 0.994
const ease = (t, a, b) => smooth((t - a) / (b - a))
const wave = (x) => sin(PI * sat(x)) ** 2
const windowed = (t, a, b, c, d) => ease(t, a, b) * (1 - ease(t, c, d))
const side = (j) => (j % 2 ? -1 : 1)
const ground = 0.09092

function origin(seat) {
  const x = seat.x - 0.126,
    z = seat.z - 0.07
  return { x, z, landX: x - length * sin(bearing), landZ: z - length * cos(bearing) }
}
function arc(start, d) {
  const yaw = bearing + d / radius
  return {
    x: start.landX + radius * (cos(yaw) - cos(bearing)),
    z: start.landZ - radius * (sin(yaw) - sin(bearing)),
    yaw,
  }
}

// The landing speed runs out over the first stride. The curve then turns
// away from the table towards the window, so Maz can leave without crossing
// the central heap or sliding sideways in the direction of the camera.
export function goodbye(seat, t) {
  const start = origin(seat)
  const u = sat((t - LEAP) / (DOWN - LEAP))
  if (t < DOWN) {
    const y = SOFA * (1 - u) + 7.26 * u * (1 - u)
    return {
      start,
      x: mix(start.x, start.landX, u),
      z: mix(start.z, start.landZ, u),
      y,
      yaw: bearing,
      d: 0,
      u,
    }
  }
  const v = t - DOWN
  const d = 1.796 * v + 0.433 * (1 - exp(-4.796 * v))
  return { ...arc(start, d), start, d, u, y: 0 }
}

// Compute the planted target at its mid-stance location, in world space.
// This keeps all four pads still even on the inside of a tight turn.
function plant(path, j, d) {
  const { start, x, z, yaw } = path
  const a = arc(start, d)
  const u = side(j) * (j < 2 ? 0.205 : 0.209) * size[0]
  const w = (j < 2 ? bind.fore : bind.hind)[3][2] * size[2]
  const dx = a.x + cos(a.yaw) * u + sin(a.yaw) * w - x
  const dz = a.z - sin(a.yaw) * u + cos(a.yaw) * w - z
  return {
    x: (cos(yaw) * dx - sin(yaw) * dz) / size[0],
    z: (sin(yaw) * dx + cos(yaw) * dz) / size[2],
    yaw: a.yaw - yaw,
  }
}
const first = [0.176, 0.675, 0.586, 0.118]
const landed = [0.139, 0.291, 0.427, 0.212]
function stride(path, j) {
  const { d } = path
  const shift = first[j]
  const k = Math.floor((d - shift) / step)
  const a = shift + k * step
  const u = sat((d - a) / (step * 0.378))
  const next = a + step * 0.681
  const from = plant(path, j, k < 1 ? landed[j] : next - step)
  const to = plant(path, j, k < 0 ? landed[j] : next)
  const swing = k < 0 ? 0 : wave(u)
  const f = smooth(u)
  return {
    x: mix(from.x, to.x, f) + side(j) * 0.025 * swing,
    y: ground + swing * (j < 2 ? 0.114 : 0.158),
    z: mix(from.z, to.z, f),
    yaw: mix(from.yaw, to.yaw, f),
    flex: (j < 2 ? -0.297 : 0.104) * swing,
    toe: -0.177 * swing,
    swing,
  }
}

export function departPose(path, t) {
  const { u, d } = path
  const rise = windowed(t, 1.568, 1.83, 1.843, 2.079)
  const flight = windowed(t, LEAP - 0.13, LEAP + 0.083, DOWN - 0.156, DOWN + 0.117)
  const land = wave((t - DOWN + 0.113) / 0.381)
  const travel = ease(t, DOWN - 0.057, DOWN + 0.364)
  const l = (2 * PI * d) / step
  const lookBack = windowed(t, 3.319, 3.887, 4.135, 4.76)
  const paws = []
  for (let j = 0; j < 4; j++) {
    const front = j < 2
    const end = (front ? bind.fore : bind.hind)[3]
    const aim = stride(path, j)
    const delay = j === 0 ? 0 : j === 1 ? 0.033 : j === 2 ? 0.043 : 0.069
    const start = ease(
      t,
      front ? 1.722 + delay : 1.946 + delay * 0.476,
      front ? 2.081 + delay : 2.249 + delay,
    )
    const arrive = ease(t, DOWN - (front ? 0.341 : 0.216) + delay, DOWN + (front ? -0.009 : 0.051) + delay)
    const draw = windowed(u, 0.169, 0.449, 0.729, 0.953)
    const reach = front ? 0.246 - 0.728 * draw : 0.304 - 0.586 * draw
    const lift = front ? 0.589 - 0.352 * draw : 0.174 + 0.269 * draw
    const airborne = start * (1 - arrive)
    paws.push({
      x: mix(side(j) * (front ? 0.201 : 0.206), aim.x, arrive),
      y: mix(ground + lift * start, aim.y, arrive),
      z: mix(end[2] + start * reach, aim.z, arrive),
      toe: (front ? -0.403 : -0.362) * airborne + arrive * aim.toe,
      flex: (front ? -0.516 : 0.173) * airborne + arrive * aim.flex,
      yaw: arrive * aim.yaw,
      swing: airborne + aim.swing * arrive,
    })
  }
  return {
    t,
    feet: paws,
    phase: d / step,
    look: 0.081 * (1 - ease(t, 1.41, 1.886)) - 0.884 * lookBack + 0.149 * travel,
    blink: max(wave((t - 2.894) / 0.214), wave((t - 3.676) / 0.339), wave((t - 5.058) / 0.187)),
    crouch: 0.219 + 0.652 * rise + 0.669 * land - 0.071 * flight + 0.057 * sin(2 * l) * travel,
    drop: 0.018 * travel,
    pitch: -0.168 - 0.251 * flight + 0.196 * lookBack - 0.103 * land + 0.041 * travel * sin(l),
    cant: -0.092 * lookBack + 0.043 * travel * sin(l),
    hips: 0.191 * flight * (1 - 2 * u) + 0.067 * land,
    spine: 0.351 * flight * (1 - 2 * u) - 0.13 * rise - 0.151 * land,
    chest: 0.339 * flight * (1 - 2 * u) - 0.167 * land,
    bow: 0.074 * travel - 0.191 * land,
    bodyTurn: 0.081 * travel * sin(l + 0.579),
    pelvisTurn: 0.078 * travel * sin(l + 0.217),
    lumbarTurn: -0.057 * travel * sin(l),
    bank: 0.148 * travel * sin(l) - 0.055 * flight,
    gaze: -0.618 + 0.399 * lookBack,
    alert: 0.084 + 0.245 * flight,
    earBack: 0.26 * flight + 0.131 * land,
    tailPose: (r, angle, yaw, twist) => {
      const follow =
        0.433 +
        0.801 * sin(PI * r * 0.89) +
        0.237 * r +
        0.118 * cos(t * 3.13 - 6 * r) -
        1.116 * ease(r, 0.729, 1)
      return [
        mix(follow, 0.018 + 0.221 * cos(5.1 * u - 4.1 * r), flight),
        0.448 * sin(t * 2.35 - r * 4.82) + (0.127 + 0.318 * r) * travel + 0.147 * sin(l - r * 4.863) * travel,
        twist,
      ]
    },
  }
}

export function leaving(walker, seat, t) {
  const path = goodbye(seat, t)
  walker.root.position.set(path.x, path.y, path.z)
  walker.root.scale.set(...size)
  walker.face.node.scale.set(1.088, 1.205, 1.069)
  walker.root.rotation.set(0, path.yaw, 0)
  walker.pose(departPose(path, t))
  return path.y
}

// Midpoint of the bulging digit pads. Rotate the offset independently of
// the ankle, especially for the inner paw as Maz turns towards the window.
export function padsAt(seat, t) {
  const path = goodbye(seat, t)
  const c = cos(path.yaw),
    s = sin(path.yaw)
  return departPose(path, t).feet.map((f, j) => {
    const yaw = f.yaw + 0.055 * side(j)
    const ax = (f.x - 0.091 * sin(yaw)) * size[0]
    const az = (f.z - 0.091 * cos(yaw)) * size[2]
    return {
      x: path.x + c * ax + s * az,
      y: path.y + (f.y - ground) * size[1] + 0.093,
      z: path.z - s * ax + c * az,
    }
  })
}
