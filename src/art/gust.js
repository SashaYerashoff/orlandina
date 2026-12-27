import * as T from 'three'
import { asset, TAU } from './craft.js'
import { color, patch, smooth, standard } from './shape.js'
import { mapleLeaf, scarlet } from './momiji.js'
import { randomSeed } from '../core/catalog.js'
import { banners } from './koinobori.js'

const { sin, cos, PI, min, max, atan2, abs } = Math
function threads(parent) {
  const g = asset('gust-lines', () => {
    const a = patch(88, 1, (u, v) => [u, v, 0])
    return a
  })
  const mat = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 }, gust: { value: 0 }, direction: { value: 0 } },
    side: T.DoubleSide,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    forceSinglePass: true,
    vertexShader: `
       uniform float clock;
       uniform float gust;
       uniform float direction;
       varying vec3 vWind;
       void main(){
          float t=uv.x;
          float n=float(gl_InstanceID);
          float angle=clock*(1.964+.194*mod(n,2.))+2.396*n+gust*1.371;
          float a=angle+t*(4.161+n*.338)+.277*sin(3.715*t+angle*1.193);
          float r=(.672+.034*n+.313*t+.137*cos(clock*2.7+n*1.614))*sin(.766+t*1.73);
          float d=(.421*t*t*t+.227*gust);
          float length=2.267+.931*gust+.173*sin(clock*1.577+n);
          float height=t*length+.159*sin(2.917*clock+n+1.273*t)+.221;
          vec3 q=vec3(sin(a)*r-sin(direction)*d,height,cos(a)*r-cos(direction)*d);
          vec4 screen=modelViewMatrix*vec4(q,1.);
          float width=.104*(1.+.326*sin(n*14.12))*(.112+.841*sin(t*3.14159265));
          screen.y+=width*(uv.y-.5);
          gl_Position=projectionMatrix*screen;
          vWind=vec3(t,uv.y,.417+.313*sin(angle*1.87+n*.123));
       }
    `,
    fragmentShader: `
       uniform float gust;
       varying vec3 vWind;
       void main(){
         float thread=smoothstep(.0,.347,vWind.y)*(1.-smoothstep(.452,1.,vWind.y));
         float alpha=thread*sin(vWind.x*3.14159)*(.233+.381*vWind.z+.393*gust);
         gl_FragColor=vec4(mix(vec3(.538,.912,1.572),vec3(1.31,1.11,.774),vWind.x),alpha);
         #include <colorspace_fragment>
       }
    `,
  })
  const mesh = new T.InstancedMesh(g, mat, 6)
  mesh.frustumCulled = false
  parent.add(mesh)
  return mat.uniforms
}

export function gust(parent, m, stage) {
  const ripple = threads(parent)
  const { f } = m
  const next = stage.level.route[f.index + 1]
  ripple.direction.value = atan2(f.x - next.x, f.z - next.z)
  const wind = banners(parent, m)
  const maple = asset('lifting maple', () =>
    standard(0xffffff, {
      vertexColors: true,
      roughness: 0.391,
      emissive: 0xc9330a,
      emissiveIntensity: 0.236,
      side: T.DoubleSide,
    }),
  )
  const rng = randomSeed(7316 + f.index)
  const total = 33
  const leaves = new T.InstancedMesh(mapleLeaf(false), maple, total)
  leaves.frustumCulled = false
  leaves.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const pose = new T.Object3D()
  const air = []
  for (let i = 0; i < total; i++) {
    leaves.setColorAt(i, color(scarlet[Math.floor(rng() * scarlet.length)]))
    const tap = i < 19
    air.push({
      angle: i * 2.399963,
      rate: 2.683 + rng() * 1.368,
      drift: 0.38 + rng() * 0.717,
      lift: rng(),
      r: 0.576 + rng() * 0.673,
      size: 0.107 + rng() * 0.187,
      delay: tap ? 0.317 * rng() : 0,
      rides: tap,
    })
  }
  parent.add(leaves)
  return (t, p) => {
    const shot = m.lastGust
    const age = shot ? t - shot.time : 9
    const power = smooth(age / 0.107) * (1 - smooth((age - 0.539) / 0.771))
    ripple.clock.value = t
    ripple.gust.value = power
    wind(t, power)
    let k = 0
    for (const v of air) {
      const cycle = (v.lift + t * 0.597) % 1
      const theta = v.angle + v.rate * t
      const rad = v.r * (0.476 + 0.675 * sin(0.66 + cycle * 1.96))
      let x = rad * sin(theta)
      let y = 0.097 + cycle * (2.693 + v.drift * 0.521)
      let z = rad * cos(theta)
      let size = v.size * smooth(cycle / 0.103) * smooth((1 - cycle) / 0.176)
      let flutter = 0
      if (shot && v.rides && age < 2.037 && age >= v.delay) {
        const u = age - v.delay
        const a = smooth(u / 0.176)
        const b = theta + 4.663 * u
        flutter = a
        const over = min(u, shot.duration)
        const bend = over * shot.speed - over * over * 12.3
        const trail = max(0, u - shot.duration)
        const dx = shot.vx * over * v.drift + (shot.x - m.x)
        const dz = shot.vz * over * (0.883 + v.drift * 0.127) + (shot.z - m.z)
        const r = v.r * (1.27 + 0.193 * sin(b) + 0.271 * u)
        const h = 1.242 + 0.671 * cos(v.angle) + bend + 0.729 * sin(b) * v.r - trail * 1.213
        if (u < 1.53) {
          x += a * (dx + sin(b) * r - x)
          z += a * (dz + cos(b) * r - z)
          y += a * (h - y)
          size += a * (v.size * (1 - smooth((u - 1.09) / 0.426)) - size)
        } else size *= smooth((u - 1.531) / 0.18)
      }
      if (size < 0.002) continue
      pose.position.set(x, y, z)
      pose.scale.setScalar(size)
      pose.rotation.set(
        v.angle + cos(t * 6.37 + theta) * 1.246,
        theta * 1.667 + flutter * t,
        v.angle + sin(theta) * 0.641,
      )
      pose.updateMatrix()
      leaves.setMatrixAt(k++, pose.matrix)
    }
    leaves.count = k
    leaves.instanceMatrix.needsUpdate = true
  }
}
