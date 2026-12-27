import * as T from 'three'
import { asset, turned, TAU } from './craft.js'
import { sculpture } from './sculpture.js'
import { mesh, standard, vec } from './shape.js'
import {
  crankPosition,
  wheelAngle,
  driver,
  coach,
  gauge,
  driverY,
  wheelY,
  drive,
  truck,
  crank,
  mainRod,
} from '../play/rail.js'

const { PI, sin, cos } = Math
const black = 0x211c30,
  iron = 0x444255,
  red = 0xc51c22,
  chrome = 0xcbbbb3,
  brass = 0xeaa04a
const finish = () =>
  asset('brushed running gear', () =>
    standard(0xffffff, { vertexColors: true, metalness: 0.417, roughness: 0.36 }),
  )
function tyre(power) {
  const r = power ? driver : coach
  return asset('brass wheel ' + r, () => {
    const d = sculpture()
    const n = 28
    const lathe = (profile, tint) => d.coat(turned(profile, n).rotateZ(-PI / 2), tint)
    lathe(
      [
        [r - 0.117, 0.134],
        [r - 0.129, -0.128],
        [r - 0.043, -0.196],
        [r + 0.043, -0.191],
        [r + 0.061, -0.147],
        [r, -0.107],
        [r, 0.128],
        [r - 0.026, 0.156],
        [r - 0.117, 0.156],
        [r - 0.117, 0.134],
      ],
      black,
    )
    lathe(
      [
        [r - 0.032, 0.156],
        [r - 0.048, 0.167],
        [r - 0.071, 0.163],
        [r - 0.072, 0.154],
      ],
      brass,
    )
    lathe(
      [
        [r - 0.141, 0.142],
        [r - 0.163, 0.113],
        [r - 0.163, -0.093],
        [r - 0.153, -0.128],
        [r - 0.112, -0.128],
        [r - 0.107, 0.128],
        [r - 0.114, 0.151],
        [r - 0.141, 0.142],
      ],
      red,
    )
    // Rounded tread is tangent to the shared rail height. The inner
    // flange alone drops below it, behind the inner edge of the rail.
    lathe(
      [
        [r + 0.002, -0.081],
        [r + 0.002, 0.097],
        [r - 0.012, 0.119],
      ],
      iron,
    )
    const hub = (y, z, r, x0, x1, c, n = 16) => {
      const g = new T.CylinderGeometry(r * 0.96, r, x1 - x0, n)
      d.coat(g.rotateZ(-PI / 2).translate((x0 + x1) / 2, y, z), c)
    }
    const count = power ? 12 : 10
    for (let i = 0; i < count; i++) {
      const a = (i * TAU) / count
      const g = new T.CylinderGeometry(0.036, 0.073, r - 0.226, 6, 1, true)
      d.coat(g.translate(0.026, (r - 0.093) / 2, 0).rotateX(a), i % 2 ? 0xa10723 : red)
      if (power && i % 2 === 0) hub((r - 0.089) * cos(a), (r - 0.089) * sin(a), 0.019, 0.15, 0.167, brass, 7)
    }
    hub(0, 0, 0.187, -0.127, 0.106, iron)
    hub(0, 0, 0.179, 0.106, 0.166, red)
    hub(0, 0, 0.128, 0.16, 0.193, brass)
    hub(0, 0, 0.077, 0.193, 0.211, black, 8)
    if (power) {
      hub(crank, 0, 0.121, -0.016, 0.154, red)
      hub(crank, 0, 0.089, 0.133, 0.227, brass)
      // A segment of cast iron counterbalances the pin.
      const part = new T.LatheGeometry(
        [
          [r - 0.279, 0.147],
          [r - 0.3, 0.102],
          [r - 0.3, -0.08],
          [r - 0.121, -0.083],
          [r - 0.11, 0.128],
          [r - 0.131, 0.149],
          [r - 0.279, 0.147],
        ].map(([x, y]) => new T.Vector2(x, y)),
        12,
        PI * 0.24,
        PI * 0.52,
      )
      d.coat(part.rotateZ(-PI / 2), iron)
    }
    return d.combine()
  })
}
function link(length, centred = false, piston = false) {
  return asset('running bar ' + length + ' ' + piston, () => {
    const d = sculpture()
    d.coat(new T.BoxGeometry(0.091, 0.123, length).translate(0, 0, -length * 0.5), piston ? iron : chrome)
    d.coat(
      new T.BoxGeometry(0.046, 0.044, length - 0.171).translate(0.037, 0, -length * 0.5),
      piston ? brass : 0x635158,
    )
    const piece = (z, r, x, h, c, n) =>
      d.coat(new T.CylinderGeometry(r, r, h, n).rotateZ(-PI / 2).translate(x, 0, z), c)
    for (const z of centred ? [0, -length * 0.5, -length] : [0, -length]) {
      piece(z, 0.121, 0, 0.132, iron, 14)
      piece(z, 0.098, 0.061, 0.071, brass, 14)
      piece(z, 0.059, 0.103, 0.057, black, 6)
    }
    return d.combine()
  })
}
function crosshead() {
  return asset('piston block', () => {
    const d = sculpture()
    d.coat(new T.BoxGeometry(0.191, 0.348, 0.43).translate(-0.054, 0, -0.091), 0x973623)
    d.coat(new T.CylinderGeometry(0.069, 0.069, 1.027, 10).rotateX(PI / 2).translate(0, 0, -0.693), chrome)
    for (const h of [-0.149, 0.149])
      d.coat(new T.BoxGeometry(0.22, 0.047, 0.51).translate(-0.077, h, -0.086), brass)
    return d.combine()
  })
}
export function coupling(parent) {
  const wheels = (g, n) => {
    const m = new T.InstancedMesh(g, finish(), n)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.layers.enable(1)
    m.frustumCulled = false
    m.castShadow = true
    m.receiveShadow = true
    parent.add(m)
    return m
  }
  const engines = wheels(tyre(true), drive.length * 2)
  const passenger = wheels(tyre(false), truck.length * 2)
  const sides = [-1, 1].map((s) => {
    const bar = mesh(parent, link(drive[0] - drive[2], true), finish(), s * (gauge + 0.291), driverY)
    const rod = mesh(parent, link(mainRod, false, true), finish(), s * (gauge + 0.452), driverY)
    const block = mesh(parent, crosshead(), finish(), s * (gauge + 0.405), driverY)
    for (const m of [bar, rod, block]) m.layers.enable(1)
    if (s < 0) {
      bar.scale.x = -1
      rod.scale.x = -1
      block.scale.x = -1
    }
    return { s, bar, rod, block }
  })
  const matrix = new T.Matrix4(),
    mirror = new T.Matrix4().makeRotationY(PI)
  return (f) => {
    const phase = wheelAngle(f),
      trail = wheelAngle(f, coach)
    for (const [j, { s, bar, rod, block }] of sides.entries()) {
      const v = crankPosition(phase, s)
      const put = (m, zs, y, a) => {
        matrix.makeRotationX(a)
        if (s < 0) matrix.multiply(mirror)
        for (const [i, z] of zs.entries()) {
          matrix.setPosition(s * gauge, y, z)
          m.setMatrixAt(j * zs.length + i, matrix)
        }
      }
      put(engines, drive, driverY, v.angle)
      put(passenger, truck, wheelY, trail)
      bar.position.y = driverY + v.y
      bar.position.z = drive[0] + v.z
      rod.position.y = driverY + v.y
      rod.position.z = v.anchor
      rod.rotation.x = -Math.atan2(v.y, v.reach)
      block.position.z = v.slider
    }
    passenger.instanceMatrix.needsUpdate = engines.instanceMatrix.needsUpdate = true
  }
}
