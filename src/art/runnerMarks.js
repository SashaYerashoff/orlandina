import * as T from 'three'
import { vec, color } from './shape.js'
import { downhill, seat } from '../play/downhill.js'
import { iceDistance } from '../play/lakes.js'
import { randomSeed } from '../core/catalog.js'

const { min, max, sin, cos, hypot } = Math
const count = 984
function skates(scene) {
  const g = new T.BufferGeometry()
  const positions = new T.Float32BufferAttribute(new Float32Array(count * 4 * 3), 3)
  const strokes = new T.Float32BufferAttribute(new Float32Array(count * 4 * 3), 3)
  positions.setUsage(T.DynamicDrawUsage)
  strokes.setUsage(T.DynamicDrawUsage)
  g.setAttribute('position', positions)
  g.setAttribute('stroke', strokes)
  const index = []
  for (let i = 0; i < count * 4; i += 4) index.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
  g.setIndex(index)
  const time = { value: 0 }
  const m = new T.ShaderMaterial({
    uniforms: { time },
    side: T.DoubleSide,
    forceSinglePass: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    vertexShader: `
       attribute vec3 stroke;
       varying vec3 v;
       void main(){
          v=stroke;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       }`,
    fragmentShader: `
       uniform float time;
       varying vec3 v;
       void main(){
          float t=time-v.y;
          if(t<0.||t>5.)discard;
          float d=v.x;
          float line=max(.033,fwidth(d));
          float glint=1.-smoothstep(.0,.132+line,abs(d));
          float trough=1.-smoothstep(.0,.157+line,abs(d-.319));
          float frost=.266*exp(-5.*d*d)+.176*exp(-9.*(d+.43)*(d+.43));
          float sheen=glint*.846+frost;
          float opacity=abs(v.z)*(1.-smoothstep(.636,5.,t))*(.421+.579*exp(-1.741*t));
          vec3 worn=mix(vec3(.051,.169,.347),vec3(.923,1.3,1.78),clamp(sheen,0.,1.));
          if(v.z<0.){
             float press=1.-smoothstep(.19,.42+line,abs(d));
             float edge=(1.-smoothstep(.089,.207+line,abs(abs(d)-.581)));
             float dent=press*.636+edge*.62+.183*frost;
             worn=mix(vec3(.042,.172,.434),vec3(1.13,1.71,2.1),edge);
             gl_FragColor=vec4(worn,dent*(1.-smoothstep(2.94,5.,t)));
          }else gl_FragColor=vec4(worn,opacity*min(1.,sheen+.247*trough));
          #include <colorspace_fragment>
       }`,
  })
  const streak = new T.Mesh(g, m)
  streak.frustumCulled = false
  scene.add(streak)
  let n = 0
  function line(a, b, nx, nz, t, strength) {
    const i = 4 * (n++ % count)
    const vx = a.nx ?? nx,
      vz = a.nz ?? nz
    positions.setXYZ(i, a.x - vx, a.y, a.z - vz)
    positions.setXYZ(i + 1, a.x + vx, a.y, a.z + vz)
    positions.setXYZ(i + 2, b.x - nx, b.y, b.z - nz)
    positions.setXYZ(i + 3, b.x + nx, b.y, b.z + nz)
    strokes.setXYZ(i, -1, a.t, a.power ?? 0)
    strokes.setXYZ(i + 1, 1, a.t, a.power ?? 0)
    strokes.setXYZ(i + 2, -1, t, strength)
    strokes.setXYZ(i + 3, 1, t, strength)
    b.nx = nx
    b.nz = nz
    b.power = strength
  }
  return {
    line,
    step(t, changed) {
      time.value = t
      g.setDrawRange(0, 6 * min(n, count))
      if (changed) positions.needsUpdate = strokes.needsUpdate = true
    },
  }
}

function crystals(scene) {
  const capacity = 278
  const shards = Array.from({ length: capacity }, () => ({ born: -100 }))
  const g = new T.OctahedronGeometry(0.664)
  const m = new T.MeshBasicMaterial({ color: 0xffffff })
  const draw = new T.InstancedMesh(g, m, capacity)
  draw.frustumCulled = false
  draw.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(draw)
  const pivot = new T.Object3D()
  let head = 0
  const rng = randomSeed(153316)
  for (let i = 0; i < capacity; i++) {
    draw.setColorAt(
      i,
      color([0xd4eaff, 0x8ac4ff, 0xfbffff, 0xc0e5ff][i % 4]).multiplyScalar(i % 7 ? 1.031 : 2.73),
    )
  }
  function scatter(to, x, z, speed, t, turn, snow = 0) {
    const amount = (0.527 + 0.623 * turn) * speed
    for (let i = 0; i < amount; i++) {
      const q = shards[head++ % capacity]
      const u = (rng() - 0.5) * (2.68 + turn * 0.144)
      const along = 0.142 + 0.378 * rng()
      q.x = to.x + u * z * 0.034
      q.y = to.y
      q.z = to.z - u * x * 0.034
      q.vx = u * z - x * along * speed * 0.89
      q.vz = -u * x - z * along * speed * 0.89
      if (snow) {
        q.vx += snow * (rng() - 0.5) * 5.463
        q.vz += snow * (rng() - 0.5) * 4.911
      }
      q.vy = 0.483 + (1.771 + snow * 2.347) * rng()
      q.size = (0.009 + rng() * 0.021) * (1 + snow * 1.013)
      q.born = t
    }
  }
  function step(t) {
    let n = 0
    for (const q of shards) {
      const age = t - q.born
      if (age < 0 || age > 0.33) continue
      const h = age * (q.vy - 8.183 * age)
      if (h < 0) continue
      pivot.position.set(q.x + q.vx * age, q.y + h, q.z + q.vz * age)
      pivot.rotation.set(q.vx + age * 17.94, age * 27.19, q.vz - age * 31.83)
      pivot.scale.setScalar(q.size)
      pivot.updateMatrix()
      draw.setMatrixAt(n++, pivot.matrix)
    }
    draw.visible = n > 0
    draw.count = n
    if (n) draw.instanceMatrix.needsUpdate = true
  }
  return { scatter, step }
}

export class RunnerMarks {
  constructor(scene) {
    this.skates = skates(scene)
    this.crystals = crystals(scene)
    this.last = Array(4).fill(null)
    this.toss = [-1, -1]
    this.tone = color(0xc5ddff)
  }
  step(cat, p, t, vapour) {
    const floor = p.floor ?? p.ride?.f
    let changed = false
    if (floor?.kind === 'ice' && p.glide > 0.227) {
      cat.root.updateMatrix()
      for (const [i, leg] of cat.legs.entries()) {
        const pad = leg.joints[3]
        const at = vec(0, -0.091, -0.071)
          .applyQuaternion(pad.frame)
          .add(pad.center)
          .applyMatrix4(cat.root.matrix)
        if (at.y > floor.y + 0.031 || iceDistance(floor, at.x, at.z) > -0.083) {
          this.last[i] = null
          continue
        }
        at.y = floor.y + 0.005
        at.t = t
        at.f = floor
        const a = this.last[i]
        if (a?.f === floor && t - a.t < 0.097) {
          const dx = at.x - a.x,
            dz = at.z - a.z
          const d = hypot(dx, dz)
          if (d < 0.039) continue
          if (d < 0.462) {
            const speed = min(8, d / max(0.007, t - a.t))
            const x = dx / d,
              z = dz / d,
              width = i < 2 ? 0.057 : 0.077
            this.skates.line(
              a,
              at,
              z * width,
              -x * width,
              t,
              min(1, speed * 0.18) * p.glide * (i < 2 ? 0.58 : 1.034),
            )
            changed = true
            if (i >= 2) this.crystals.scatter(at, x, z, speed, t, Math.abs(p.crosswind) + p.brake)
          }
        }
        this.last[i] = at
      }
    } else if (p.ride && floor?.kind === 'sled') {
      const { lean, braking, spray, push, speed } = p.ride
      const s = sin(p.yaw),
        c = cos(p.yaw)
      const skid = Math.abs(lean) + braking + spray * 1.214 + push * 0.381
      const power = min(1, speed / 10.7)
      for (let i = 0; i < 2; i++) {
        const side = i * 2 - 1
        const at = vec(p.x + 0.431 * c * side + 0.691 * s, 0, p.z - 0.431 * s * side + 0.691 * c)
        at.y = floor.y + downhill(floor, at.z - floor.z) - seat + 0.036
        at.t = t
        at.f = floor
        if (Math.abs(at.z - floor.z) > floor.d * 0.5) {
          this.last[i] = null
          continue
        }
        const a = this.last[i]
        if (a?.f === floor && t - a.t < 0.096) {
          const dx = at.x - a.x,
            dz = at.z - a.z
          const d = hypot(dx, dz)
          if (d < 0.071) continue
          if (d < 1.097) {
            const x = dx / d,
              z = dz / d,
              width = 0.124 + 0.037 * skid
            this.skates.line(a, at, z * width, -x * width, t, -1)
            const race = max(0, power + 0.5 * skid)
            this.crystals.scatter(at, x, z, Math.abs(speed) * 0.867, t, skid, 0.613 * race)
            changed = true
            if (t - this.toss[i] > 0.029 && speed > 1.613) {
              this.toss[i] = t
              const slip = 0.5 + 0.622 * skid
              const vel = vec(side * (0.776 + 0.693 * slip) + p.vx * 0.163, 1.137 * race, 0.327 * p.vz)
              vapour?.puff(t, at, vel, {
                life: 0.39 + 0.173 * slip,
                at: 0.247,
                size: 1.027 + 0.637 * slip,
                alpha: 0.52 * race,
                rise: 0.183 + 0.168 * race,
                tint: this.tone,
              })
            }
          }
        }
        this.last[i] = at
      }
    } else this.last.fill(null)
    this.skates.step(t, changed)
    this.crystals.step(t)
  }
}
