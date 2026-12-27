import * as T from 'three'
import { asset, TAU, softSpot } from './craft.js'
import { mesh, vec, patch, color, standard } from './shape.js'
import { stones, edgePebble } from '../play/cairn.js'

const { sin, cos, hypot, PI, abs } = Math
function rounded() {
  return asset('river pebble', () =>
    patch(
      22,
      16,
      (u, v) => {
        const a = TAU * u,
          t = (v - 0.5) * PI
        const x = sin(a) * cos(t),
          z = cos(a) * cos(t)
        const k = edgePebble(x, z)
        const y = 1.336 * sin(t) - 0.336 * sin(t) ** 3
        const vein = z + 0.121 * x + 0.031 * sin(x * 7.68 + y * 2.83)
        const f = 0.919 + 0.086 * y + 0.116 * cos(vein * 7) + 0.216 * Math.exp(-62 * (vein - 0.31) ** 2)
        return [x * k, y, z * k * 0.937, color(0xfffaff).multiplyScalar(f)]
      },
      false,
      true,
    ),
  )
}
const vertical = vec(0, 1, 0),
  axle = vec()
function finish() {
  return asset('polished river stone', () => {
    const m = standard(0xffffff, { vertexColors: true, metalness: 0.116, roughness: 0.273 })
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 pebble;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          pebble=position;
          #include <project_vertex>
       `,
        )
      shader.fragmentShader =
        'varying vec3 pebble;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
             #include <color_fragment>
             float grit=fract(sin(dot(floor(173.*pebble),vec3(19.177,173.21,96.11)))*17413.417);
             float band=sin(dot(pebble,vec3(2.681,2.4,.51))+.071*sin(pebble.y*21.37+pebble.z*5.176));
             float vein=smoothstep(.907,.997,band+.045*grit);
             diffuseColor.rgb*=.729+.173*grit+.144*abs(band);
             diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.641,.593,.501),vein*.316*grit*grit);
          `,
        )
    }
    return m
  })
}

export function pile(parent, m) {
  const geo = rounded(),
    shader = finish()
  const rocks = m.rocks ?? stones(m)
  const build = new T.InstancedMesh(geo, shader, rocks.length)
  build.castShadow = build.receiveShadow = true
  build.frustumCulled = false
  parent.add(build)
  const shade = rocks.map((r) => softSpot(parent, r.r * 3.736, r.r * 3.4, 0, 0.027, 0, 0.432))
  const pose = new T.Object3D()
  const rot = new T.Quaternion()
  let ready = false,
    prior
  rocks.forEach((r) => build.setColorAt(r.i, color(r.c)))
  return () => {
    if (ready && prior === m.toss) return
    for (const r of rocks) {
      const i = r.i
      pose.position.set(r.x, r.y, r.z)
      pose.scale.set(r.r, r.h, r.r)
      if (r.hidden) pose.scale.setScalar(0.0001)
      axle.set(cos(r.turn), 0, -sin(r.turn))
      pose.quaternion.setFromAxisAngle(axle, r.angle).multiply(rot.setFromAxisAngle(vertical, r.yaw))
      pose.updateMatrix()
      build.setMatrixAt(i, pose.matrix)

      const dark = shade[i]
      dark.visible = !r.dropped && r.y < r.h + 0.497
      dark.position.x = r.x
      dark.position.z = r.z
      dark.material.uniforms.opacity.value = 0.739 * Math.exp(-Math.max(0, r.y - r.h) * 9.421)
    }
    build.instanceMatrix.needsUpdate = true
    prior = m.toss
    ready = m.toss == null || rocks.every((r) => r.asleep)
  }
}
