import * as T from 'three'
import { color, patch, table } from './shape.js'
import { sculpture } from './sculpture.js'
import { TAU } from './craft.js'

const { PI, sin, cos, abs } = Math
const contour = [
  [0, 0.006, 0.003, -0.017],
  [0.026, 0.066, 0.059, -0.014],
  [0.091, 0.108, 0.103, -0.012],
  [0.177, 0.151, 0.151, -0.003],
  [0.286, 0.177, 0.177, 0.005],
  [0.461, 0.158, 0.146, 0.018],
  [0.653, 0.106, 0.106, 0.027],
  [0.813, 0.052, 0.059, 0.03],
  [0.887, 0.033, 0.049, 0.021],
  [0.918, 0.005, 0.041, 0.016],
]
const length = 1.692
const center = 0.634

// The second UV coordinate encodes both the fin group and a distance
// along a ray. Preserve the individual surface coordinates when merging.
function zone(g, n) {
  const { uv } = g.attributes
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) + n * 3)
  return g
}
function fancyDress() {
  const d = sculpture()
  // A wooden dorsal fin on a leather saddle. The actual attachment
  // follows the same section of the fish as its scales and fins.
  d.coat(
    patch(
      27,
      24,
      (u, v) => {
        const a = TAU * u,
          t = v * 0.999
        const width = 0.408 * (1 - t) ** 1.343
        const rear = 0.014 + 0.391 * t + 0.046 * t * t
        const y = 0.174 + 0.579 * t
        const shade = color(0x263645).lerp(color(0x57748c), 0.563 + 0.327 * sin(t * 4.862) + 0.212 * cos(a))
        if (t < 0.046 || t > 0.974) shade.lerp(color(0x1f2739), 0.61)
        return [0.082 * sin(a) * (1 - t) ** 0.721, y, rear + cos(a) * width, shade]
      },
      false,
      true,
    ),
  )
  d.ball([0, 0.172, 0.003], [0.129, 0.052, 0.418], 0x77311b, 19, 8)
  for (const i of [-1, 1]) {
    const z = 0.001 + i * 0.183
    const r = i === 1 ? 0.164 : 0.18
    d.coat(
      patch(
        36,
        9,
        (u, v) => {
          const a = u * TAU
          const lift = 0.006 + 0.015 * sin(v * PI) ** 0.343
          return [
            sin(a) * (r + lift),
            0.008 + cos(a) * (r + lift),
            z + (v - 0.5) * 0.084,
            color(v < 0.119 || v > 0.872 ? 0x662417 : 0xaa4b2f),
          ]
        },
        false,
        true,
      ),
    )
    for (const s of [-1, 1]) {
      d.coat(
        patch(
          37,
          6,
          (u, v) => {
            const a = u * TAU
            const t = v * TAU
            return [
              sin(a) * (r + 0.014 + 0.005 * sin(t)),
              0.008 + cos(a) * (r + 0.014 + 0.005 * sin(t)),
              z + s * 0.037 + 0.005 * cos(t),
            ]
          },
          false,
          true,
        ),
        0xffc763,
      )
      d.ball([s * 0.092, 0.202, z], [0.021, 0.021, 0.018], 0xe8a14f, 8, 5)
      d.ball([s * (r + 0.017), 0.051, z], [0.032, 0.048, 0.053], 0x713222, 10, 7)
      d.ball([s * (r + 0.042), 0.051, z], [0.015, 0.033, 0.039], 0xffcc53, 10, 7)
    }
  }
  return d.combine()
}

export function carp(disguise = false) {
  const sculpt = sculpture(0xfff0cc)
  const coat = patch(
    27,
    51,
    (u, v) => {
      const a = u * TAU
      const t = v * 0.918
      const crown = table(contour, t, 3)
      const cheeks = 1 + 0.082 * cos(t * 34 + 1.68) * Math.max(0, 1 - t * 6)
      const x = sin(a) * table(contour, t, 1) * cheeks
      const y = cos(a) * table(contour, t, 2) + crown
      return [x, y, t * length - center]
    },
    true,
    true,
  )
  const shade = (x, y, z, rx, ry, rz, c, n = 10, m = 6) => sculpt.ball([x, y, z], [rx, ry, rz], c, n, m)
  for (const s of [-1, 1]) {
    // Recessed gold-rimmed eye, nostril, pouting barbels.
    shade(s * 0.119, 0.038, -0.417, 0.031, 0.038, 0.045, 0x381a18)
    shade(s * 0.129, 0.043, -0.42, 0.029, 0.035, 0.038, 0xffbc47)
    shade(s * 0.14, 0.046, -0.426, 0.023, 0.027, 0.029, 0x160f21)
    shade(s * 0.149, 0.063, -0.438, 0.009, 0.009, 0.011, 0xffffff, 7, 5)
    shade(s * 0.058, 0.045, -0.541, 0.012, 0.006, 0.013, 0x9a4934)
    sculpt.line(
      [
        [s * 0.048, -0.018, -0.608],
        [s * 0.082, -0.029, -0.628],
        [s * 0.119, -0.087, -0.536],
        [s * 0.136, -0.073, -0.466],
      ],
      (u) => 0.008 - 0.006 * u,
      0xffce9e,
      8,
      4,
    )
    // Ray-supported pectorals and a smaller pair of pelvic fins.
    for (let i = 0; i < 2; i++) {
      const size = i ? 0.654 : 1
      const fin = patch(
        15,
        9,
        (u, v) => {
          const a = -0.046 + u * 1.14
          const d = 0.296 * size * v * (0.75 + 0.286 * sin(u * PI) + 0.028 * cos(27 * u))
          const x = (i ? 0.083 : 0.145) + d * cos(a)
          const y = -0.037 - 0.098 * v - 0.037 * i + 0.042 * cos(PI * u) * v
          return [s * x, y, (i ? 0.172 : -0.242) + 0.127 * u + d * sin(a)]
        },
        s > 0,
      )
      sculpt.coat(zone(fin, 3))
    }
  }
  shade(0, -0.013, -0.631, 0.058, 0.031, 0.022, 0xd7725f)
  shade(0, -0.016, -0.646, 0.042, 0.016, 0.009, 0x7d3229)
  const details = sculpt.combine()
  const fish = sculpture()
  fish.coat(zone(details, 4))
  fish.coat(coat)
  // Dorsal sail folds low over the spine toward the peduncle.
  const dorsal = patch(
    24,
    7,
    (u, v) => {
      const t = 0.278 + 0.422 * u
      const y = table(contour, t, 2) + table(contour, t, 3)
      const height = 0.142 * (0.26 + 0.73 * (1 - u) ** 1.117) * sin(PI * u) ** 0.457
      return [
        0.012 * v * sin(PI * u),
        y - 0.015 + 0.006 * cos(7 * PI * u) + height * v,
        t * length - center + 0.104 * v,
      ]
    },
    true,
  )
  if (!disguise) fish.coat(zone(dorsal, 2))
  else fish.coat(zone(fancyDress(), 5))
  for (const s of [-1, 1]) {
    const tail = patch(
      16,
      12,
      (u, v) => {
        const notch = 0.211 + 0.209 * sin(0.576 * PI * u) ** 1.448 - 0.057 * u ** 14
        const z = 0.811 + v * notch
        const y = 0.023 + s * (0.044 + 0.19 * v ** 0.78) * u + 0.031 * v
        return [0.026 * v * (1 - u) + 0.013 * cos(4.44 * v + u * 3), y, z]
      },
      s > 0,
    )
    fish.coat(zone(tail, 1))
  }
  return fish.combine()
}

const material = () =>
  new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, fold: { value: 0 } },
    transparent: true,
    depthWrite: true,
    vertexColors: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
   uniform float t;
   uniform float fold;
   attribute vec4 swim;
   varying vec3 pigment;
   varying vec3 vNorm;
   varying vec3 view;
   varying vec3 part;
   varying vec3 local;
   varying float breed;
   varying float play;
   void main(){
      float region=floor(uv.y/3.);
      vec2 uv0=vec2(uv.x,uv.y-3.*region);
      vec3 q=position;
      float v=clamp((q.z+.491)*.578,0.,1.);
      if(region>4.5){
        float w=clamp((q.y-.183)/.539,0.,1.);
        float roll=fold*1.399;
        q.y+=(cos(roll)-1.)*w*.54;
        q.x+=sin(roll)*w*.54;
        v=mix(v,.281,smoothstep(.153,.263,q.y));
      }
      float amp=.023+.209*v*v;
      float beat=swim.x-v*5.31;
      float bend=swim.z*1.137;
      float speed=1.+.416*swim.y;
      float shift=sin(beat)*amp*speed;
      float slope=(.418*v*sin(beat)-5.31*amp*cos(beat))*.578*speed;
      shift+=.512*v*v*bend;
      slope+=.5918*v*bend;
      // Preserve the width of each cross-section as the wave travels.
      float scale=inversesqrt(1.+slope*slope);
      q.x=shift+position.x*scale;
      q.z-=position.x*slope*scale+.039*v*v*abs(slope);
      q.y+=.016*cos(beat*.96+.74)*v;
      if(region>2.5&&region<3.5){
        q.y+=.091*sin(swim.x*1.116+position.x*2.7)*uv0.y;
        q.z+=.061*cos(swim.x*.948)*uv0.y;
      }
      vec3 axis=vec3((normal.x+slope*normal.z)*scale,normal.y,(-slope*normal.x+normal.z)*scale);
      mat4 pose=modelMatrix*instanceMatrix;
      vNorm=mat3(pose)*axis;
      breed=swim.w;
      play=swim.x;
      pigment=color;
      part=vec3(uv0,region);
      local=position;
      vec4 world=pose*vec4(q,1.);
      vec2 light=world.xz;
      float flicker=sin(dot(light,vec2(4.786,9.331))+t*1.738);
      world.x+=.006*sin(light.y*17.31-t*2.83+.696*flicker);
      world.y+=.004*cos(6.89*light.x+11.73*light.y-t*2.476)+.005*flicker;
      view=cameraPosition-world.xyz;
      gl_Position=projectionMatrix*viewMatrix*world;
   }`,
    fragmentShader: `
   varying vec3 pigment;
   varying vec3 vNorm;
   varying vec3 view;
   varying vec3 part;
   varying vec3 local;
   varying float breed;
   varying float play;
   void main(){
     vec3 V=normalize(view);
     vec3 n=normalize(vNorm);
     if(!gl_FrontFacing)n=-n;
     float shimmer=.47+.61*max(0.,dot(n,normalize(vec3(-.348,.783,.579))));
     float spec=pow(max(0.,dot(n,normalize(V+vec3(-.411,.655,-.51)))),26.);
     vec3 c=pigment;
     float alpha=1.;
     if(part.z<.5){
        float v=part.y;
        float g=sin(21.3*v+local.x*8.15+breed)+.473*cos(local.y*23.34+19.57*v+breed*3.1)
          +.192*sin(local.x*56.1-v*45.9)+.064*cos(local.z*132.+local.x*78.);
        float pattern=smoothstep(-.226,-.093,g+.02)*smoothstep(-.085,.024,local.y);
        vec3 vermilion=vec3(1.686,.069,.012);
        if(mod(breed,5.)>3.5)vermilion=vec3(1.634,.553,.027);
        if(mod(breed,4.)<.5&&g<-.571&&local.y>-.011) c=vec3(.038,.024,.052);
        c=mix(c,vermilion,pattern);
        vec2 map=part.xy*vec2(26.,44.);
        float fade=1.-smoothstep(.413,1.426,max(fwidth(map.x),fwidth(map.y)));
        map.x+=.5*mod(floor(map.y),2.);
        vec2 cell=fract(map)-.5;
        float flake=smoothstep(.193,.396,cell.y+.834*cell.x*cell.x);
        c*=1.-.286*flake*fade*smoothstep(.146,.288,v);
        c+=vec3(.235,.217,.166)*fade*exp(-18.*dot(cell,cell))*smoothstep(.18,.354,v);
        c+=vec3(.069,.039,.014)*cos(play*.328+v*22.+local.x*14.27);
     }else if(part.z<3.5){
        float ray=pow(max(.0,cos(part.x*65.+(1.-part.y)*1.417)),3.);
        alpha=.74-.238*part.y+.206*ray;
        c=mix(vec3(1.28,.548,.193),vec3(1.227,1.091,.846),.34+.67*part.y);
        c*=.886+.214*ray;
     }else if(c.r>.938&&c.g>.918)c*=1.53;
     float depth=smoothstep(5.,29.,length(view));
     c=c*shimmer+vec3(.819,.826,.638)*spec;
     c=mix(c,vec3(.019,.183,.143),.104+.43*depth);
     if(part.z>4.5)c=pigment*(shimmer+.08)+vec3(.114,.129,.19)*spec+vec3(.091,.153,.231)*pow(max(0.,1.-abs(dot(n,V))),4.);
     gl_FragColor=vec4(c,alpha);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
  })

export function shoalView(scene, school) {
  const geometry = carp()
  const swim = new T.InstancedBufferAttribute(new Float32Array(school.length * 4), 4)
  swim.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('swim', swim)
  const koi = new T.InstancedMesh(geometry, material(), school.length)
  const shadows = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec2 q;
      void main(){
        q=uv-.5;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 q;
      void main(){
        gl_FragColor=vec4(.002,.021,.029,exp(-dot(q,q)*17.)*.681);
        #include <colorspace_fragment>
      }`,
    }),
    school.length,
  )
  scene.add(koi, shadows)
  koi.frustumCulled = shadows.frustumCulled = false
  koi.renderOrder = -215
  shadows.renderOrder = -219
  koi.instanceMatrix.setUsage(T.DynamicDrawUsage)
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const o = new T.Object3D()
  return (t, p) => {
    koi.material.uniforms.t.value = t
    let n = 0
    for (const f of school) {
      if (abs(f.center - p.z) > 19 || f.yaw === undefined) continue
      const { scale: s, yaw } = f
      o.position.set(f.x, f.y, f.z)
      o.scale.setScalar(s)
      o.rotation.set(0.067 * sin(t + f.phase), yaw, -0.167 * f.turn + 0.071 * sin(t * 1.631 + f.phase), 'YXZ')
      o.updateMatrix()
      koi.setMatrixAt(n, o.matrix)
      swim.setXYZW(n, f.stroke, f.surge, -f.turn, f.id)
      o.position.set(f.x + 0.417, -1.061, f.z + 0.06)
      o.scale.set(s * 1.62, s * 3.566, 1)
      o.rotation.set(-PI / 2, yaw, 0, 'YXZ')
      o.updateMatrix()
      shadows.setMatrixAt(n, o.matrix)
      n++
    }
    koi.count = shadows.count = n
    koi.instanceMatrix.needsUpdate = shadows.instanceMatrix.needsUpdate = swim.needsUpdate = true
  }
}

export function trickster(parent, marker) {
  const g = carp(true),
    m = material()
  const swim = new T.InstancedBufferAttribute(new Float32Array(4), 4)
  swim.setUsage(T.DynamicDrawUsage)
  g.setAttribute('swim', swim)
  const koi = new T.InstancedMesh(g, m, 1)
  koi.renderOrder = -215
  koi.frustumCulled = false
  koi.layers.enable(1)
  koi.setMatrixAt(0, new T.Matrix4())
  parent.add(koi)
  return (t) => {
    const f = marker.fish
    koi.visible = !!f
    if (!f) return
    parent.position.set(f.x, f.y, f.z)
    parent.rotation.set(f.tilt, f.yaw, f.roll, 'YXZ')
    parent.scale.setScalar(f.scale)
    m.uniforms.t.value = t
    m.uniforms.fold.value = f.fold
    swim.setXYZW(0, f.stroke, f.surge, -f.bend, 7)
    swim.needsUpdate = true
  }
}
