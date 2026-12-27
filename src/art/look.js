import * as T from 'three'

// High quality only. All samples stay linear until the final film curve.
// The same depth buffer provides soft contact between the scenery, softens
// far-away roofs and gives the idle close-up a controlled focal plane.
const shader = `
uniform sampler2D plate;
uniform sampler2D distances;
uniform vec2 px;
uniform vec2 clipPlanes;
uniform float angle;
uniform float focus;
uniform float portrait;
uniform float radius;
uniform vec3 sunlight;
uniform vec3 shadow;
uniform float mist;
uniform float glow;
varying vec2 v;

float rangeAt(vec2 tc){
   float sampleZ=texture2D(distances,tc).x;
   return clipPlanes.x*clipPlanes.y/(clipPlanes.y+sampleZ*(clipPlanes.x-clipPlanes.y));
}
vec3 unpackPoint(vec2 tc,float z){
   return z*vec3((tc*2.-1.)*angle*vec2(px.y/px.x,1.),-1.);
}
float shade(vec3 origin,vec3 normal,float r,vec2 turn){
   vec2 axis=turn;
   vec2 window=vec2(px.x/px.y,1.)*r/max(.001,-origin.z*2.*angle);
   float dark=0.;
   for(int i=0;i<16;i++){
      float stepSize=(float(i)+1.)*.0625;
      vec2 tc=v+window*(.123+stepSize*stepSize*1.412)*axis;
      vec3 delta=unpackPoint(tc,rangeAt(tc))-origin;
      float d=max(.003,length(delta));
      float a=clamp((dot(normal,delta)-.031*r)/d-.149,0.,1.);
      dark+=a*(1.-smoothstep(.59*r,2.38*r,d));
      axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
   }
   return clamp(1.-dark*(3.25/16.),.345,1.);
}

void main(){
   float d=rangeAt(v);
   vec3 base=texture2D(plate,v).rgb;
   vec3 P=unpackPoint(v,d);
   vec3 dx=dFdx(P),dy=dFdy(P);
   vec3 N=normalize(cross(dx,dy));
   float nearZ=clamp(1.-(d-12.)/23.,0.,1.);
   float farZ=smoothstep(focus+4.374,focus+29.7,d);
   float shift=abs(d-focus);
   float portraitBlur=portrait*smoothstep(.83,4.24,shift);
   float rad=min(.44,max(.061,d*.0291))*radius;
   float theta=6.28318*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   vec2 spin=vec2(cos(theta),sin(theta));
   float ao=d<39.?shade(P,N,rad,spin):1.;
   ao=mix(1.,ao,nearZ*.912*(1.-portraitBlur));
   vec3 fine=textureLod(plate,v,1.003).rgb;
   float blur=max(farZ,portraitBlur);
   float dof=1.584*farZ;
   dof=max(dof,portraitBlur*2.613);
   vec3 soft=textureLod(plate,v,dof).rgb;
   base+=clamp(base-fine,vec3(-.044),vec3(.053))*.098*nearZ;
   base=mix(base,soft,blur*.697);
   base*=ao*mix(shadow,vec3(1.),ao);
   float lum=dot(base,vec3(.2126,.7152,.0722));
   vec3 veil=textureLod(plate,v,4.9).rgb;
   vec3 local=textureLod(plate,v,3.2).rgb;
   vec3 warm=max(veil-.661,vec3(0.))*.184+max(local-1.071,vec3(0.))*.223;
   base+=min(vec3(.633),warm)*sunlight*glow;
   base+=mist*farZ*vec3(.015,.018,.026);
   float mood=smoothstep(.042,.77,lum);
   base*=mix(shadow,sunlight,mood);
   base+=vec3(.0019,.0023,.0034)*(1.-mood);
   base*=mix(1.,.817,portraitBlur);
   base*=1.-.211*smoothstep(.242,.693,length(v-.5));
   gl_FragColor=vec4(max(vec3(.0),base),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
}
`

// The loft, four seasons, and the night library.
const looks = [
  [[1.034, 0.991, 0.926], [0.916, 0.947, 1.09], 0.918, 0.827, 0.02],
  [[1.041, 1.028, 0.989], [0.812, 0.911, 1.112], 1.168, 1.141, 0.713],
  [[1.116, 1.054, 0.912], [0.82, 0.862, 1.073], 1.194, 0.965, 0.491],
  [[1.105, 1.028, 0.973], [0.738, 0.898, 1.143], 1.176, 1.126, 0.872],
  [[1.052, 1.041, 1.093], [0.798, 0.88, 1.076], 1.291, 0.966, 0.339],
  [[1.02, 0.989, 1.062], [0.905, 0.941, 1.128], 1.17, 0.943, 0.127],
]
export class TravelLens {
  constructor(gl) {
    this.available = gl.extensions.has('EXT_color_buffer_float')
    this.size = new T.Vector2()
    if (!this.available) return
    const target = (this.target = new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      depthTexture: new T.DepthTexture(1, 1),
      minFilter: T.LinearMipmapLinearFilter,
      generateMipmaps: true,
      samples: Math.min(4, gl.capabilities.maxSamples),
    }))
    const uniforms = (this.uniforms = {
      plate: { value: target.texture },
      distances: { value: target.depthTexture },
      px: { value: new T.Vector2() },
      clipPlanes: { value: new T.Vector2() },
      angle: { value: 1 },
      focus: { value: 6 },
      portrait: { value: 0 },
      glow: { value: 1 },
      radius: { value: 1 },
      mist: { value: 0.3 },
      sunlight: { value: new T.Vector3() },
      shadow: { value: new T.Vector3() },
    })
    const mat = (this.pass = new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: shader,
    }))
    this.screen = new T.Scene()
    this.cam = new T.Camera()
    const quad = (this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat))
    quad.frustumCulled = false
    this.screen.add(quad)
  }
  render(gl, scene, view, world) {
    const { camera } = view
    if (!this.available) return gl.render(scene, camera)
    const { target, uniforms: u } = this
    const { x, y } = gl.getDrawingBufferSize(this.size)
    if (x !== target.width || y !== target.height) target.setSize(x, y)
    const [sunlight, shadow, bloom, r, mist] = looks[world === -2 ? 5 : world + 1]
    u.px.value.set(1 / x, 1 / y)
    u.clipPlanes.value.set(camera.near, camera.far)
    u.angle.value = Math.tan((camera.fov * Math.PI) / 360)
    u.focus.value = camera.position.distanceTo(view.focus)
    u.portrait.value = view.portrait
    u.sunlight.value.fromArray(sunlight)
    u.shadow.value.fromArray(shadow)
    u.glow.value = bloom
    u.radius.value = r
    u.mist.value = mist
    const prior = gl.getRenderTarget()
    gl.setRenderTarget(target)
    gl.render(scene, camera)
    gl.setRenderTarget(prior)
    gl.render(this.screen, this.cam)
  }
  dispose() {
    this.target?.dispose()
    this.quad?.geometry.dispose()
    this.pass?.dispose()
  }
}
