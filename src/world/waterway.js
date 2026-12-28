import * as T from 'three'
import { mesh, color } from '../art/shape.js'
import { Craft } from '../art/craft.js'
import { rushes } from '../art/lotus.js'

// Granite voussoirs, timber gates and iron braces at street level.
function sluice(wall) {
  const half = 2.19
  for (const x of [-6.31, 0, 6.31]) {
    const b = wall.at(x, -4.923, 0.324)
    b.box(0x563444, 0, -0.478, 0, 4.76, 3.717, 0.315)
    b.put('coin', 0x563444, 0, 1.21, 0.025, 4.71, 0.198, 4.71, [1.5708, 0, 0])
    for (let i = 0; i < 14; i++) {
      const u = half * ((i + 0.5) / 7 - 1)
      const h = 3.47 + Math.sqrt(half * half - u * u)
      b.bar(
        i % 3 === 0 ? 0x573732 : i % 3 === 1 ? 0x704237 : 0x63372f,
        u,
        h * 0.5 - 2.27,
        0.169,
        0.302,
        h,
        0.117,
      )
    }
    for (const dir of [-1, 1]) {
      const wing = b.at(1.11 * dir, 0, 0.26)
      wing.post(0x273b4d, [dir, 0.955, 0], [-dir, -1.69, 0], 0.134, 'bronze', true)
      for (const h of [-1.6, 0.64, 2.184]) wing.bar(0x31405b, 0, h, 0, 2.13, 0.185, 0.13, 0, 'bronze')
      for (let j = 0; j < 5; j++) {
        b.bar(
          j % 2 ? 0xa98b77 : 0xba9d85,
          dir * 2.544,
          0.863 - 0.699 * j,
          0.176,
          0.615,
          0.674,
          0.518,
          0,
          'stone',
        )
      }
    }
    for (let i = 0; i < 13; i++) {
      const a = ((i - 6) * Math.PI) / 13
      const key = i === 6
      b.bar(
        key ? 0xffdb9c : i % 2 ? 0xd4b191 : 0xc6a28a,
        2.536 * Math.sin(a),
        1.187 + 2.536 * Math.cos(a),
        0.181,
        0.612,
        key ? 1.129 : 0.662,
        key ? 0.754 : 0.559,
        [0, 0, -a],
        'stone',
      )
    }
    b.bar(0x76504a, 0, 4.419, 0.061, 6.277, 0.212, 0.274, 0, 'stone')
  }
}

// A short reach of the canal or Nile. All three wave rings follow the hulls
// in world coordinates, including when a ferry is carrying the player.
export function waterway(scene, level, flock) {
  if (level.id > 1) return null
  const summer = level.id === 1
  const { near, far, y, halfWidth } = level.water
  const nile = level.ferry && !level.ferry.f.disabled ? level.ferry : null
  const boats = level.route.filter((f) => f.kind === 'boat')
  const curve = new T.ShaderMaterial({
    fog: true,
    defines: flock ? { FLEET: 1 } : nile ? { SEBEK: 1 } : {},
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      t: { value: 0 },
      deep: { value: color(summer ? 0x156784 : 0x145973) },
      shoal: { value: color(summer ? 0x58d4bd : 0x41bdb9) },
      skiff: { value: new T.Vector3() },
      hull: { value: boats.map(() => new T.Vector3()) },
      fleet: { value: flock ? [new T.Vector3(), ...flock.ducks.map(() => new T.Vector3())] : [] },
    },
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec3 water;
      void main(){
        water=(modelMatrix*vec4(position,1.)).xyz;
        vec4 mvPosition=viewMatrix*vec4(water,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      varying vec3 water;
      uniform vec3 deep,shoal;
      uniform float t;
      uniform vec3 hull[3];
      #ifdef SEBEK
      uniform vec3 skiff;
      #endif
      #ifdef FLEET
        uniform vec3 fleet[4];
      #endif
      void main(){
        vec2 p=water.xz;
        float a=sin(dot(p,vec2(1.42,3.8))+t*1.7);
        float b=sin(dot(p,vec2(2.03,-5.24))+.6*a+t*1.465);
        float c=sin(14.1*p.y+t*2.7+.61*b+.43*a);
        float d=cos(dot(p,vec2(7.87,5.1))+.66*a-t*1.218);
        float wave=(a+b+.71*c+.55*d)*.293;
        float glow = smoothstep(.60,.82,wave);
        float foam=0.,shadow=0.;
        for(int i=0;i<3;i++){
          vec2 offset=abs(p-hull[i].xy)-vec2(hull[i].z*.407,1.71);
          float r=length(max(offset,vec2(0.)));
          foam+=smoothstep(.72,.96,sin(r*13.8-3.85*t+.4*c))*exp(-1.32*r);
          shadow+=1.-smoothstep(.0,1.97,r);
        }
        #ifdef FLEET
        for(int i=0;i<4;i++){
          vec2 off=p-fleet[i].xy;
          float d2=dot(off,off);
          if(d2<2.4&&fleet[i].z>0.){
            float r=sqrt(d2)/fleet[i].z;
            foam+=smoothstep(.41,.89,sin(r*16.36-6.57*t+.36*c))*(1.-smoothstep(.35,1.55,r));
            shadow+=1.-smoothstep(.19,.879,r);
          }
        }
        #endif
        #ifdef SEBEK
        // Displacement around the swimmer. Only the V wake varies with speed.
        vec2 q=p-skiff.xy;
        if(abs(q.x)<4.4 && q.y>-4.7 && q.y<7.7) {
          float d=length(vec2(q.x*.681,(q.y+.166)*.315));
          float r=length(vec2(q.x, max(0.,abs(q.y)-1.546)));
          shadow+=1.-smoothstep(.461,1.87,r);
          foam+=(1.-smoothstep(.8,1.357,d))*smoothstep(.593,.918,sin(d*27.3-t*4.86+.372*c));
          float wake=abs(q.x)-.927-.228*(q.y+1.91);
          foam+=skiff.z*smoothstep(-3.,-1.6,q.y)*(1.-smoothstep(.097,.79,abs(wake+.14*b)))*
            (1.-smoothstep(2.4,7.53,q.y))*(.196+.82*smoothstep(-.4,.74,sin(q.y*13.47-14.82*t+a)));
        }
        #endif
        vec3 col=mix(deep,shoal,.494+.244*wave+.19*sin(p.y*.514+a*.2));
        col=mix(col,deep,min(1.,shadow*.844));
        col+=vec3(.62,.85,.85)*(.773*glow+foam*.715);
        col+=vec3(.79,.66,.365)*pow(max(0.,cos(p.x*.94-1.6+wave*.57)),9.)*max(0.,c)*.243;
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
  const b = new Craft(scene, 0, y, (near + far) / 2)
  const length = near - far
  const sheet = mesh(b.node, new T.PlaneGeometry(2 * halfWidth, length), curve)
  sheet.rotation.x = -Math.PI * 0.5
  sheet.receiveShadow = sheet.castShadow = false
  for (const s of [-1, 1]) {
    if (!summer) sluice(b.at(0, 0, s * length * 0.5, s > 0 ? 0 : Math.PI))
    for (const end of [true, false]) {
      const x = end ? 0 : s * 9.711,
        z = end ? (s * length) / 2 : 0
      b.bar(
        summer ? 0xcb8545 : 0x92745e,
        x,
        summer ? -2.62 : -3.51,
        z,
        end ? 19.81 : 0.581,
        summer ? 5.69 : 7.47,
        end ? 0.487 : length,
        0,
        'stone',
      )
      b.bar(
        summer ? 0xffde95 : 0xdcbf9f,
        x,
        0.223,
        z,
        end ? 19.91 : 0.61,
        0.181,
        end ? 0.636 : length,
        0,
        'stone',
      )
    }
    for (let i = 0; i < 9; i++) {
      const z = length * ((i + 0.288) / 9 - 0.5)
      const x = s * (9.18 - 0.297 * Math.sin(i * 7.31))
      rushes(b, x, -0.24, z, 0.77 + 0.28 * Math.sin(i * 4.19), -s * 1.42)
    }
  }
  const whole = b.bake()
  return (t, p) => {
    whole.visible = p.z < near + 68 && p.z > far - 22
    if (!whole.visible) return
    curve.uniforms.t.value = t
    boats.forEach((f, i) => curve.uniforms.hull.value[i].set(f.x, f.z, f.w))
    if (nile) curve.uniforms.skiff.value.set(nile.f.x, nile.f.z, nile.v)
    if (flock) {
      const water = curve.uniforms.fleet.value
      water[0].set(flock.x, flock.z, 1.064)
      for (const d of flock.ducks) water[1 + d.n].set(d.x, d.z, d.wet ? 0.711 : 0)
    }
  }
}
