import * as T from 'three'
import { asset, TAU } from '../art/craft.js'
import { baltic } from '../art/baltic.js'
import { color, patch, mesh, vec } from '../art/shape.js'
import { randomSeed } from '../core/catalog.js'

// The centre is almost flat. Allow sand to roll over a chipped rim on all
// four sides, where it is visible even from the next jump.
export function sandCover(b, f) {
  const rng = randomSeed(1147 + f.index)
  const cloth = asset('slipface', () =>
    patch(
      56,
      50,
      (u, v) => {
        const x = u - 0.5,
          z = v - 0.5
        const d = Math.min(u, v, 1 - u, 1 - v)
        const ridge =
          0.5 + 0.3 * Math.cos(21.3 * x + 78 * z) * Math.sin(28 * x) + 0.2 * Math.sin(21 * z + 9.3 * x)
        const edge = Math.max(0, 1 - 18 * d)
        const bevel = Math.max(0, 1 - 51 * d)
        const h =
          0.003 +
          0.005 * Math.cos(91 * z + 2.641 * Math.sin(17 * x)) +
          edge * 0.069 * ridge -
          bevel * 0.144 * (1.3 - ridge)
        const c = color(0xffffff).multiplyScalar(
          1 - 0.24 * edge * edge + 0.031 * Math.sin(u * 19.944 + v * 113),
        )
        return [x, h, z, c]
      },
      true,
    ),
  )
  b.put(cloth, 0xf1ba6d, 0, 0.007, 0, f.w + 0.194, 1, f.d + 0.194, 0, baltic('sand'))
  for (const s of [-1, 1]) {
    for (let i = 0; i < 38; i++) {
      const size = 0.011 + 0.089 * rng() ** 4
      const x = s * (f.w * 0.5 - rng() * 0.289)
      const z = f.d * (rng() - 0.5)
      b.put(
        'berry',
        i % 3 ? 0xffd791 : 0xf4943b,
        x,
        0.018,
        z,
        size,
        0.91 * size,
        1.3 * size,
        TAU * rng(),
        i % 4 ? 'stone' : 'foil',
      )
    }
  }
}

const noise = `
 float hash21(vec2 p){
    vec3 a=fract(vec3(p.x,p.y,p.x)*.1031);
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
 }
 float dust(vec2 uv){
    vec2 p=floor(uv);
    vec2 f=fract(uv);
    f=f*f*(3.-2.*f);
    return mix(mix(hash21(p),hash21(p+vec2(1.,0.)),f.x),
               mix(hash21(p+vec2(0.,1.)),hash21(p+1.),f.x),f.y);
 }`

function falls(parent, f, rich) {
  const size = new T.Vector2(f.w * 0.5 + 0.086, f.d * 0.5 + 0.086)
  const node = new T.Group()
  parent.add(node)
  const n = rich ? 2800 : 1200
  const g = asset('spill' + n, () => {
    const rng = randomSeed(40413)
    const points = new Float32Array(3 * n)
    const speed = new Float32Array(3 * n)
    for (let i = 0; i < n; i++) {
      const edge = i % 4
      const cluster = [-0.913, 0.248, 0.917, -0.762, 0.843, -0.185, 0.596, -0.519]
      const u = i < (5 * n) / 6 ? cluster[Math.floor(i / 4) % 8] + (rng() - 0.5) * 0.117 : 2 * rng() - 1
      const sign = edge % 2 ? 1 : -1
      points.set(edge < 2 ? [u, rng(), sign] : [sign, rng(), u], 3 * i)
      speed.set([rng(), rng(), rng()], 3 * i)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(points, 3))
    geo.setAttribute('randomness', new T.BufferAttribute(speed, 3))
    return geo
  })
  const uniforms = { t: { value: 0 }, load: { value: 0 }, extent: { value: size } }
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: `
    uniform vec2 extent;
    uniform float t;
    uniform float load;
    attribute vec3 randomness;
    varying float alpha;
    varying vec3 pigment;
    void main(){
       float age=fract(position.y+t*(.906+.557*randomness.y));
       float h=6.57*age*age+age*.897;
       vec2 xz=position.xz*(extent+vec2(.109*age));
       xz+=(randomness.xz-.5)*age*(.37+.66*load)+vec2(.522,.08)*age*age;
       float flutter=.65*sin(17.4*position.x+2.543*t-3.*age+position.z)+.49*cos(17.*position.z-t*3.667);
       vec4 eye=modelViewMatrix*vec4(xz.x,.035-h,xz.y,1.);
       gl_Position=projectionMatrix*eye;
       gl_PointSize=clamp((5.282+randomness.x*17.115)/max(1.,-eye.z),1.,4.7);
       alpha=(1.-smoothstep(.34,1.,age))*(1.-smoothstep(12.,32.,-eye.z));
       alpha*=clamp(.467+flutter*.775+load*.773,.026,1.)*.678;
       pigment=mix(vec3(.848,.335,.043),vec3(2.42,1.375,.626),randomness.z);
    }`,
    fragmentShader: `
    varying float alpha;
    varying vec3 pigment;
    void main(){
       gl_FragColor=vec4(pigment,alpha*(1.-smoothstep(.23,.52,length(gl_PointCoord-.5))));
       #include <colorspace_fragment>
    }`,
  })
  const grains = new T.Points(g, m)
  grains.frustumCulled = false
  grains.renderOrder = 2
  node.add(grains)
  return (t, p) => {
    node.visible = f.z > p.z - 30 && f.z < p.z + 7
    if (!node.visible) return
    node.position.set(f.x, f.y, f.z)
    uniforms.load.value = Math.min(1, f.sink * 1.25)
    uniforms.t.value = t + f.index * 18.13
  }
}

// Low moving sheets of airborne sand live below the play surface.
// Different heights and speeds read as depth without coating the player.
function haze(scene, pools) {
  const mat = new T.ShaderMaterial({
    uniforms: {
      t: { value: 0 },
      fade: { value: 1 },
      springs: { value: new T.Vector2(pools[0].z, pools[1].z) },
    },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 world;
      varying vec2 v;
      void main(){
        v=uv;
        vec4 at=modelMatrix*instanceMatrix*vec4(position,1.);
        world=at.xyz;
        gl_Position=projectionMatrix*viewMatrix*at;
      }`,
    fragmentShader:
      noise +
      `
      uniform float t;
      uniform float fade;
      uniform vec2 springs;
      varying vec3 world;
      varying vec2 v;
      void main(){
        vec2 p=vec2(world.x*.177+world.z*.133-t*.308,world.y*.517+world.z*.023);
        float fog=dust(p)+.571*dust(2.49*p-vec2(t*.263,.944))+.221*dust(7.21*p+vec2(t*.109,2.1));
        float a=smoothstep(.15,1.416,fog)*pow(max(0.,sin(v.y*3.14159)),1.69);
        a*=smoothstep(.0,.31,v.x)*(1.-smoothstep(.73,1.,v.x));
        a*=smoothstep(4.,8.,length(world-cameraPosition))*.518*fade;
        vec2 delta=abs(springs-world.z);
        a*=smoothstep(8.27,13.21,min(delta.x,delta.y));
        gl_FragColor=vec4(mix(vec3(.95,.39,.098),vec3(1.749,1.091,.524),a*2.),a);
        #include <colorspace_fragment>
      }`,
  })
  const g = asset('heat curtains', () => new T.PlaneGeometry(1, 1))
  const strands = new T.InstancedMesh(g, mat, 20)
  strands.frustumCulled = false
  strands.renderOrder = 1
  const o = new T.Object3D()
  const rand = randomSeed(933)
  for (let i = 0; i < 20; i++) {
    o.position.set((rand() - 0.5) * 17, -2.962 + rand() * 1.047, -47 + i * 3)
    o.rotation.y = 0.344 * (rand() - 0.5)
    o.scale.set(33 + rand() * 19, 6 + rand() * 2.2, 1)
    o.updateMatrix()
    strands.setMatrixAt(i, o.matrix)
  }
  scene.add(strands)
  return (t, p, underground) => {
    strands.position.z = p.z
    strands.visible = underground < 0.993
    mat.uniforms.t.value = t
    mat.uniforms.fade.value = 1 - underground
  }
}
export function sirocco(scene, level, quality) {
  const streams = level.surfaces
    .filter((f) => f.kind === 'sand')
    .map((f) => falls(scene, f, quality === 'high'))
  const wind = quality === 'low' ? null : haze(scene, level.pools)
  return (t, p, underground) => {
    wind?.(t, p, underground)
    for (const fn of streams) fn(t, p)
  }
}
