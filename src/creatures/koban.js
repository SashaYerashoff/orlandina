import * as T from 'three'
import { asset, TAU, turned, geometry } from '../art/craft.js'
import { color, standard, patch, vec } from '../art/shape.js'
import { sculpture } from '../art/sculpture.js'
import { shock, sparks } from './danger.js'

const { cos, sin, PI, min, max } = Math
const black = 0x9b3a0d,
  sun = 0xffdf53,
  cream = 0xffffc9,
  gold = 0xffb025
export const cap = 13
export function minted() {
  return asset('koban', () => {
    const d = sculpture()
    const tiers = [
      [0, -0.071],
      [0.251, -0.071],
      [0.276, -0.091],
      [0.309, -0.091],
      [0.329, -0.079],
      [0.334, -0.057],
      [0.328, -0.036],
      [0.328, 0.036],
      [0.334, 0.057],
      [0.329, 0.079],
      [0.309, 0.091],
      [0.276, 0.091],
      [0.251, 0.071],
      [0, 0.071],
    ]
    const g = turned(tiers, 29)
    const rgb = []
    const swatches = [
      gold,
      gold,
      sun,
      cream,
      sun,
      0xe97f1d,
      black,
      black,
      0xe97f1d,
      sun,
      cream,
      sun,
      gold,
      gold,
    ]
    for (let i = 0; i < tiers.length; i++)
      for (let j = 0; j <= 29; j++) rgb.push(...color(swatches[i]).toArray())
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    d.coat(g)
    // The paw is sunk into both faces. An uneven border catches the light
    // twice in a turn, including on the few frames seen almost edge-on.
    for (const dir of [-1, 1]) {
      const z = dir * 0.078
      d.ball([0, z, 0.059], [0.137, 0.017, 0.106], black, 11, 6)
      d.ball([0, z, 0.011], [0.094, 0.019, 0.082], black, 8, 5)
      for (let j = 0; j < 4; j++) {
        const a = (j - 1.5) * 0.732
        d.ball([0.188 * sin(a), z, -0.187 * cos(a) + 0.008], [0.041, 0.019, 0.053], black, 7, 5)
      }
      const lip = new T.TorusGeometry(0.298, 0.014, 5, 28)
      lip.rotateX(PI / 2).translate(0, 0.088 * dir, 0)
      d.coat(lip, cream)
    }
    const edge = patch(
      64,
      2,
      (u, v) => {
        const a = u * TAU
        const r = 0.331 + 0.0031 * cos(32 * a)
        return [r * cos(a), (v - 0.5) * 0.091, r * sin(a), color(cos(32 * a) > 0.4 ? gold : 0x9f4b0d)]
      },
      true,
      true,
    )
    d.coat(edge)
    return d.combine()
  })
}
function gleam() {
  return asset('koban/glaze', () => {
    const m = standard(0xffffff, { vertexColors: true, metalness: 0.347, roughness: 0.203 })
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying float returnedCoin;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          #include <project_vertex>
          returnedCoin=1.-step(.41,instanceColor.r);
       `,
        )
      shader.fragmentShader =
        'varying float returnedCoin;\n' +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
             #include <color_fragment>
             if(returnedCoin>.5){
                float stamp=smoothstep(.082,.407,diffuseColor.g);
                diffuseColor.rgb=mix(vec3(.019,.084,.093),vec3(.18,.917,.991),stamp);
             }
          `,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `
             #include <emissivemap_fragment>
             float brass=smoothstep(.25,.97,diffuseColor.g+diffuseColor.r*.19);
             vec3 axis=normalize(vNormal);
             float cut=dot(axis,vec3(.397,.093,.818));
             float flare=smoothstep(.676,.881,abs(cut));
             totalEmissiveRadiance+=diffuseColor.rgb*(.163+brass*.724+flare*.741);
          `,
          )
    }
    return m
  })
}

function streak() {
  return asset(
    'trailing sparks',
    () =>
      new T.ShaderMaterial({
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
        vertexShader: `
      varying vec2 ray;
      varying vec3 colour;
      void main(){
         ray=uv;
         colour=instanceColor;
         vec4 at=modelViewMatrix*instanceMatrix*vec4(position,1.);
         gl_Position=projectionMatrix*at;
      }`,
        fragmentShader: `
      varying vec2 ray;
      varying vec3 colour;
      void main(){
         vec2 p=vec2(2.*ray.x-1.,ray.y);
         float q=abs(p.x);
         float t=clamp(p.y,.0,1.);
         float taper=pow(1.-t,.47);
         float u=q/max(.026,taper);
         float core=exp(-19.*u*u);
         float fleck=exp(-212.*pow(abs(u-.398),2.));
         float alpha=core*1.392+exp(-u*u*5.03)*.632+fleck*.893;
         alpha*=pow(1.-t,1.63)*smoothstep(.0,.093,t);
         gl_FragColor=vec4(colour*2.351,alpha);
         #include <colorspace_fragment>
      }`,
      }),
  )
}
function shade() {
  return asset(
    'coin/weight',
    () =>
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: `
       varying vec2 point;
       void main(){
          point=uv-.5;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
       }`,
        fragmentShader: `
       varying vec2 point;
       void main(){
          float r=dot(point,point);
          float a=.632*exp(-19.*r)+.261*(1.-smoothstep(.027,.047,r));
          gl_FragColor=vec4(.023,.002,.013,a);
          #include <colorspace_fragment>
       }`,
      }),
  )
}
function batch(parent, shape, finish) {
  const parts = new T.InstancedMesh(shape, finish, cap)
  parts.count = 0
  parts.frustumCulled = false
  parts.visible = false
  parts.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(parts)
  return parts
}
const at = new T.Matrix4(),
  point = vec(),
  dims = vec(),
  turn = new T.Quaternion(),
  euler = new T.Euler()
function place(node, x, y, z, rx, ry, rz, w, h, d) {
  point.set(x, y, z)
  dims.set(w, h, d)
  turn.setFromEuler(euler.set(rx, ry, rz, 'YXZ'))
  node.setMatrixAt(node.count++, at.compose(point, turn, dims))
}

export function goldRain(parent) {
  const rings = shock(parent),
    flash = sparks(parent)
  const coins = batch(parent, minted(), gleam())
  const trails = batch(parent, geometry('paper'), streak())
  const dots = batch(parent, geometry('paper'), shade())
  const white = color(0xffffff),
    aqua = color(0x56ffff),
    amber = color(0xff8412)
  // Declare the per-coin attribute before the loading screen compiles both
  // vertex programs, even though no coins have been launched yet.
  for (const node of [coins, trails]) {
    node.setColorAt(0, white)
    node.instanceColor.setUsage(T.DynamicDrawUsage)
  }
  return (state, t) => {
    rings(state)
    flash(state, t)
    dots.count = trails.count = coins.count = 0
    for (const [j, shot] of state.shots.entries()) {
      if (shot.ttl <= 0 || j >= cap) continue
      const { x, y, z, age, returned } = shot
      const speed = returned ? 1.531 : 1
      const yaw = Math.atan2(shot.vx, shot.vz)
      const spin = age * 8.15 - j * 0.64
      const k = min(1, age * 7.946, shot.ttl * 18.695)
      const pitch = PI * 0.5 - 0.211 + 0.319 * sin(t * 4.92 + j)
      const scale = (returned ? 1.191 : 1.021) * k
      coins.setColorAt(coins.count, returned ? aqua : white)
      place(coins, x, y, z, pitch, spin, 0.167 * sin(spin * 0.76), scale, scale, scale)
      const length = min(age * 4.754, 1.203 * speed) * k
      const glow = length * 0.5
      trails.setColorAt(trails.count, returned ? aqua : amber)
      place(
        trails,
        x - sin(yaw) * glow,
        y,
        z - cos(yaw) * glow,
        -PI * 0.5,
        yaw,
        0,
        1.044 * speed * k,
        length,
        1,
      )
      const shadow = k * max(0.083, 1.583 - 0.72 * (y - state.base))
      place(dots, x, state.base + 0.049, z, -PI * 0.5, 0, 0, shadow, shadow, 1)
    }
    for (const node of [coins, dots, trails]) {
      node.visible = node.count !== 0
      if (!node.visible) continue
      node.instanceMatrix.needsUpdate = true
      if (node.instanceColor) node.instanceColor.needsUpdate = true
    }
  }
}
