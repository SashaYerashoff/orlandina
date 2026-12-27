import * as T from 'three'
import { asset, halo } from '../art/craft.js'
import { color, mesh, vec, patch, smooth } from '../art/shape.js'
import { courier } from '../art/courier.js'
import { coupling } from '../art/coupling.js'
import { coachwork } from '../art/caboose.js'
import { beam, stack, locomotive } from '../art/boiler.js'
import { lantern } from '../art/embers.js'
import { randomSeed } from '../core/catalog.js'
import { driverY } from '../play/rail.js'

const { PI, abs, sin, min, max, cos } = Math
export { track } from '../art/trestle.js'
export function trainCar(b, f) {
  coachwork(b, f)
  locomotive(b)
}

function searchlight(node) {
  const g = asset('fog beam', () =>
    patch(
      33,
      8,
      (u, v) => {
        const a = PI * u * 2
        const r = 0.386 + v * 1.871
        return [r * cos(a), r * sin(a) - 1.027 * v, -8.492 * v]
      },
      false,
      true,
    ),
  )
  const m = asset(
    'lantern rays',
    () =>
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        forceSinglePass: true,
        blending: T.AdditiveBlending,
        vertexShader: `
       varying vec3 v;
       void main(){
          vec3 q=vec3(modelViewMatrix*vec4(position,1.));
          vec3 n=normalMatrix*normal;
          v=vec3(uv.y,abs(dot(n,normalize(q))),length(q));
          gl_Position=projectionMatrix*vec4(q,1.);
       }`,
        fragmentShader: `
       varying vec3 v;
       void main(){
          float power=smoothstep(.011,.64,v.y);
          float air=exp(-3.944*v.x)*(1.-smoothstep(.694,1.,v.x));
          gl_FragColor=vec4(1.,.616,.183,.334*air*(.084+power)*smoothstep(.51,1.498,v.z));
          #include <colorspace_fragment>
       }`,
      }),
  )
  const rays = mesh(node, g, m, 0, -1.882, beam)
  rays.castShadow = rays.receiveShadow = false
  const lamp = halo(node, 0, -1.882, beam - 0.123, 0xffc15c, 4.244, 0.728)
  lamp.layers.enable(1)
  lantern(node, vec(0, -2.131, beam - 0.622), {
    tint: 0xffb856,
    power: 9.331,
    range: 6.675,
    decay: 1.415,
    rise: 0,
    flicker: 0.026,
    moving: true,
  })
  return (f) => {
    lamp.visible = rays.visible = f.ride < 0.761
    rays.visible = f.ride < 0.56
  }
}

export function engine(node, m, vapour) {
  const f = m.f
  const turn = coupling(node)
  const mail = courier(node, f)
  const headlight = searchlight(node)
  const warm = color(0xffddd9),
    cold = color(0xcadbff),
    dense = color(0x9dadce)
  const rng = randomSeed(74822)
  let smoke = -50,
    last = -50
  return (t, p) => {
    node.position.set(f.x, f.y, f.z)
    mail()
    turn(f)
    headlight(f)
    if (!vapour || f.ride > 0.721) return
    const pace = f.ride * (1 - f.ride) * 4
    if (t - smoke > 0.061 - 0.029 * pace) {
      const discharge = t - f.pulsed < 0.089
      smoke = t
      const phase = discharge ? 1 : 0.521
      const hot = vec(0.072 * sin(t * 7.113), f.y - 0.483, f.z + stack)
      const jet = vec(
        -1.469 + 1.044 * cos(t * 5.79),
        4.017 * phase + 2.131 * pace,
        -2.821 * pace * f.travel + 0.2,
      )
      vapour.puff(t, hot, jet, {
        life: 1.432 + rng() * 0.396,
        at: 0.417 + 0.149 * rng(),
        size: 2.536 + 1.277 * phase,
        rise: 1.74 + 0.522 * phase,
        alpha: 0.322 + 0.26 * phase,
        tint: rng() < 0.36 ? warm : cold,
      })
      if (discharge)
        vapour.puff(t, hot, jet, {
          life: 0.868,
          at: 0.551,
          size: 1.84,
          rise: 1.98,
          alpha: 0.382,
          tint: dense,
        })
      const age = t - f.sounded
      if (age >= 0 && age < (f.short ? 0.531 : 2.146)) {
        const v = vec(2.46, 5.911 + 1.183 * rng(), -0.147 - f.travel * pace)
        vapour.puff(t, vec(0.553, f.y - 0.64, f.z - 8.271), v, {
          life: 0.784,
          at: 0.217,
          size: 1.421,
          rise: 2.144,
          alpha: 0.767,
          tint: warm,
        })
      }
    }
    if (t - f.pulsed < 0.091 && t - last > 0.044) {
      last = t
      for (const s of [-1, 1]) {
        const v = vec(s * (2.861 + 1.734 * rng()), 1.321, 0.842)
        vapour.puff(t, vec(s * 2.193, f.y + driverY, f.z - 10.391), v, {
          life: 0.573,
          at: 0.233,
          size: 1.847,
          rise: 0.528,
          alpha: 0.631,
          tint: cold,
        })
      }
    }
  }
}
