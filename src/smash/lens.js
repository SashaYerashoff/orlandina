import * as T from 'three'

// One linear-light screen pass. A depth buffer separates the foreground from
// the shelves behind it, and supplies short-range occlusion between bricks.
const shader = `
uniform sampler2D plate;
uniform sampler2D zBuffer;
uniform vec2 pixel;
uniform vec2 clipPlanes;
uniform float tangent;
uniform float focus;
uniform float aperture;
varying vec2 v;

float depth(vec2 p){
  float z=texture(zBuffer,p).r;
  return clipPlanes.x*clipPlanes.y/(clipPlanes.y+z*(clipPlanes.x-clipPlanes.y));
}
vec3 world(vec2 p,float d){
  return d*vec3((2.*p-1.)*tangent*vec2(pixel.y/pixel.x,1.),-1.);
}
float occlusion(vec3 P, vec3 N,vec2 turn){
  vec2 dir=turn;
  float total=0.;
  float area=clamp(-P.z*.018,.026,.13);
  float unit=area/(-P.z*2.*tangent);
  vec2 ext=vec2(pixel.y/pixel.x,1.)*unit;
  for(int i=0;i<AO_COUNT;i++){
     float u=(float(i)+1.)/float(AO_COUNT);
     vec2 sp=v+dir*ext*(.116+u*u*1.396);
     vec3 D=world(sp,depth(sp))-P;
     float dist=max(.003,length(D));
     float vote=clamp((dot(N,D)-.0024)/dist-.117,0.,1.);
     total+=vote*(1.-smoothstep(area*.65,area*2.9,dist));
     dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  return clamp(1.-total*(2.676/float(AO_COUNT)),.418,1.);
}
vec3 lens(vec3 base,float d,vec2 spin,float amount){
   vec3 sum=base;
   float w=1.;
   vec2 ext=pixel*(1./pixel.y)*amount;
   vec2 dir=spin;
   float exponent=d>focus?1.:.292;
   for(int i=0;i<TAPS;i++){
      float r=sqrt((float(i)+.33)/float(TAPS));
      vec2 uv=v+r*ext*dir;
      float here=depth(uv);
      float nearEdge=1.-smoothstep(.087,.25,abs(here/d-1.));
      float keep=mix(.041,1.,nearEdge);
      keep=mix(keep,1.,smoothstep(.71,1.,here/d)*exponent);
      vec3 px=textureLod(plate,uv,min(2.14,max(.03,log2(amount/pixel.y*.46)))).rgb;
      float a=keep*(.82+.487*smoothstep(.71,2.4,max(px.r,max(px.g,px.b))));
      sum+=px*a;
      w+=a;
      dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
   }
   return sum/w;
}
void main(){
  float d=depth(v);
  vec3 P=world(v,d);
  vec3 normal=normalize(cross(dFdx(P),dFdy(P)));
  float theta=6.28318*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 spin=vec2(cos(theta),sin(theta));
  vec3 base=texture(plate,v).rgb;
  float farZ=(d-focus)/focus;
  float relative=abs(farZ);
  float blur=aperture*smoothstep(.17,.962,relative*(farZ<0.?1.534:1.));
  float shade=occlusion(P,normal,spin);
  base*=mix(vec3(shade),vec3(1.),.718*blur);
  if(blur>.025){
     float radius=(.0123+.0021*aperture)*blur;
     vec3 bokeh=lens(base,d,vec2(1.,.0),radius);
     base=mix(base,bokeh,smoothstep(.031,.37,blur));
  }
  float back=smoothstep(.382,1.396,farZ);
  // Keep the eye on the face even with sun streaming in behind it.
  base*=mix(1.,.529,back);
  vec3 light=textureLod(plate,v,4.7).rgb;
  vec3 fine=textureLod(plate,v,2.8).rgb;
  vec3 glint=max(vec3(.0),light-.74)*.194+max(vec3(0.),fine-1.052)*.129;
  base+=glint*vec3(1.,.878,.784);
  base=mix(base,base*vec3(1.03,.984,.973)+vec3(.002,.003,.008),.588);
  base*=1.-.337*smoothstep(.237,.714,length(v-.5));
  gl_FragColor=vec4(base,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
export class CinemaLens {
  constructor(gl, quality) {
    this.enabled = quality !== 'low' && gl.extensions.has('EXT_color_buffer_float')
    this.size = new T.Vector2()
    if (!this.enabled) return
    const high = quality === 'high'
    this.limit = high ? 2960000 : 1680000
    const target = (this.target = new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      depthTexture: new T.DepthTexture(1, 1),
      minFilter: T.LinearMipmapLinearFilter,
      generateMipmaps: true,
      samples: high ? Math.min(4, gl.capabilities.maxSamples) : 0,
    }))
    const uniforms = (this.uniforms = {
      plate: { value: target.texture },
      zBuffer: { value: target.depthTexture },
      focus: { value: 6 },
      aperture: { value: 0.65 },
      pixel: { value: new T.Vector2() },
      clipPlanes: { value: new T.Vector2() },
      tangent: { value: 1 },
    })
    const m = (this.pass = new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      defines: { TAPS: high ? 20 : 11, AO_COUNT: high ? 20 : 9 },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: shader,
    }))
    this.screen = new T.Scene()
    this.cam = new T.Camera()
    const quad = (this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), m))
    quad.frustumCulled = false
    this.screen.add(quad)
  }
  render(gl, scene, shots) {
    const { camera } = shots
    if (!this.enabled) return gl.render(scene, camera)
    const { target, uniforms: u } = this
    const { x, y } = gl.getDrawingBufferSize(this.size)
    const q = Math.min(1, Math.sqrt(this.limit / (x * y)))
    const w = Math.max(1, Math.floor(x * q)),
      h = Math.max(1, Math.floor(y * q))
    if (w !== target.width || h !== target.height) target.setSize(w, h)
    u.pixel.value.set(1 / w, 1 / h)
    u.clipPlanes.value.set(camera.near, camera.far)
    u.tangent.value = Math.tan((camera.fov * Math.PI) / 360)
    u.focus.value = shots.depth
    u.aperture.value = shots.blur
    const prev = gl.getRenderTarget()
    gl.setRenderTarget(target)
    gl.render(scene, camera)
    gl.setRenderTarget(prev)
    gl.render(this.screen, this.cam)
  }
  dispose() {
    this.target?.dispose()
    this.quad?.geometry.dispose()
    this.pass?.dispose()
  }
}
