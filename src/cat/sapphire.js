import * as T from 'three'
import { lens } from './sphynx.js'

// The iris sits behind a curved, clear front. Project it down the transmitted
// viewing ray. Reflections, on the other hand, belong to the cornea so the
// lights stay in place as Orlandina glances to one side.
const response = `
  varying vec3 vAmbient;
  varying vec2 vKey;
`
const vertex = `
  #include <common>
  #include <lights_pars_begin>
  ${response}
  varying vec2 aperture;
  varying vec3 pos;
  varying vec3 viewLocal;
  void main(){
    vec4 mv=modelViewMatrix*vec4(position,1.);
    viewLocal=(-mv.xyz)*mat3(modelViewMatrix);
    // The pair of irises reacts to the same light level. The eye axes
    // are parallel even though the geometry is mirrored.
    vec3 face=normalize(-modelViewMatrix[2].xyz);
    vAmbient=ambientLightColor;
    vKey=vec2(0.);
    #if NUM_HEMI_LIGHTS > 0
       vAmbient+=mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,.731);
    #endif
    #if NUM_DIR_LIGHTS > 0
       for(int i=0;i<NUM_DIR_LIGHTS;++i) {
         vec3 light=directionalLights[i].direction;
         vAmbient+=directionalLights[i].color*(.041+.392*max(0.,dot(face,light)));
       }
       vKey=normalize(directionalLights[0].direction*mat3(modelViewMatrix)).xy;
    #endif
    pos=position;
    aperture=uv;
    gl_Position=projectionMatrix*mv;
  }`
const fragment = `
  ${response}
  varying vec2 aperture;
  varying vec3 pos;
  varying vec3 viewLocal;
  uniform vec2 aim;
  uniform float dilation;
  uniform float hand;
  uniform float shade;
  uniform float visibleHeight;
  uniform float mood;
  uniform float scowl;
  const float tau=6.28318530718;
  float rand(float x){
    x=fract(x*.1031);x*=x+33.33;x*=x+x;return fract(x);
  }
  float linen(float a,float count,float warp,float fade){
    float ray=a*count+warp;
    float f=fract(ray);
    float i=floor(ray);
    float sigma=smoothstep(.18,.73,fade*count);
    return mix(mix(rand(mod(i,count)),rand(mod(i+1.,count)),f*f*(3.-2.*f)),.5,sigma)-.5;
  }
  // A soft rectangular reflection on the dome of the cornea. Filter
  // both sides at pixel scale so the highlight stays visible in motion.
  float pane(vec2 uv,vec2 size){
    vec2 d=abs(uv)-size;
    vec2 width=min(vec2(.26),.65*fwidth(uv))+.009;
    vec2 g=1.-smoothstep(-width,width,d);
    return g.x*g.y;
  }
  float rim(float d,float w){return 1.-smoothstep(-w,w,d);}
  float disc(vec2 p, vec2 c, vec2 size,float blur){
    float q=length((p-c)/size);
    return rim(q-1.,blur+min(2.,.57*fwidth(q)));
  }
  float haze(vec2 uv,vec2 c,vec2 dim) {
    vec2 p=(uv-c)/dim;
    return exp(-dot(p,p));
  }

  void main(){
    float skyLevel=dot(vAmbient,vec3(.267,.624,.109));
    float day=smoothstep(.327,1.496,skyLevel);
    float pupilSize=min(.871,dilation*.733+.759*(1.-day));
    vec2 uv=clamp(aperture,0.,1.);
    vec3 cam=normalize(viewLocal);
    vec2 xy=pos.xy;
    vec2 cap=xy-vec2(${lens.x},${lens.y});
    vec2 stretch=vec2(sqrt(${lens.stretchSq}),1.);
    vec2 surface=cap*stretch/${lens.radius};
    float bend=sqrt(max(.036,1.-dot(surface,surface)));
    vec3 normal=normalize(vec3(surface*stretch/bend+vec2(${lens.slopeX},${lens.slopeY}),-1.));
    float incidence=clamp(dot(cam,normal),0.,1.);
    vec3 ray=refract(-cam,normal,.742);
    float film=clamp(1.54-length((xy-aim)*8.8),.11,1.);
    vec2 offset=(ray.xy-.097*vec2(-1.,0.))*film*.012;
    vec2 diameter=vec2(.086,.082)+vec2(.003,.003)*(1.-mood);
    vec2 p=(xy-aim+offset)/diameter;
    float r=length(p);
    float pixelSize=clamp(.36*(length(dFdx(p))+length(dFdy(p))),.003,.79);
    float u=uv.x, v=uv.y;
    float edgeDist=min(u,1.-u);
    float upper=(1.-v)*visibleHeight;
    float lower=v*visibleHeight;

    // A very small amount of pearly sclera shows at the canthi.
    vec3 sclera=mix(vec3(.173,.084,.085),vec3(.239,.237,.242),smoothstep(.0,.219,edgeDist));
    sclera=mix(sclera,vec3(.24,.257,.293),.731*smoothstep(.069,.563,1.-incidence));
    float theta=atan(p.y,p.x+.00001)/tau+.5;
    float width=pixelSize/max(.081,tau*r);
    // Uneven radial fibrils and warmer, broken strands near the collarette.
    float fold=linen(theta,26.,sin(theta*tau*6.+r*8.)*.132,width);
    float spokes=linen(theta,43.,.139*sin(theta*tau*7.+r*5.)+.275*fold,width);
    float spiral=.093*sin(27.*r+theta*tau*13.+spokes*2.);
    theta+=.0073*spokes*(.642+r)+.0081*spiral;
    float fiber=linen(theta,97.,.361*sin(theta*tau*15.+r*5.)+.712*spokes,width);
    float small=linen(theta,198.,.728*sin(theta*tau*26.-3.*r)+r*.83+.881*fiber,width);
    float twill=linen(theta,307.,.416*sin(theta*tau*27.+r*4.5),width);
    float flecks=linen(theta,151.,4.67*r+.18*fold,width);
    float comb=linen(theta,145.,2.19*r-.513*spokes+.317*small,width);
    float breaks=smoothstep(.336,.553,r+spokes*.253)*(1.-smoothstep(.76,.94,r+.162*fiber));
    float drift=.186*fiber+.222*small+.052*spokes+.145*twill+.162*comb;
    drift+=breaks*(.085*spokes+.199*small+.027*twill);
    float bath=1.-smoothstep(-.769,.874,p.y+.13*hand*p.x);
    vec3 sky=mix(vec3(.087,.198,.257),vec3(.241,.494,.616),bath);
    vec3 rays=sky*max(.184,.913+drift*3.23+.672*flecks+.082*fold);

    // The broken, paler ring of the iris radiates out from the pupil.
    vec2 size=vec2(.031+.749*pow(pupilSize,1.417),.43+.288*pupilSize);
    vec2 pupil=p/size;
    pupil.x*=1.+.46*pupil.y*pupil.y*max(0.,1.-1.2*pupilSize);
    float pupilD=length(pupil);
    float frill=length(p/(size+vec2(.268,.179)))-1.-.216*spokes-.131*fiber;
    float ring=exp(-10.271*abs(frill-.09*fold+.16*spiral));
    float inner=1.-smoothstep(-.379,.17,frill);
    rays+=vec3(.124,.169,.16)*ring*(.811+drift+flecks*.738);
    float frost=rim(abs(frill)-.311,.313)*smoothstep(.217,.448,small+.377*comb);
    rays+=vec3(.206,.249,.313)*frost;
    rays+=vec3(.158,.116,.094)*breaks*smoothstep(.22,.423,comb*spokes*2.+twill*.474);
    rays=mix(rays,rays*vec3(.742,.782,1.),inner*.614);
    rays+=vec3(.114,.161,.183)*bath*smoothstep(.323,.714,r);
    rays*=.581+.478*smoothstep(.206,.706,r);
    // A soft violet limbus and translucent edge, with the sclera most
    // exposed on the outer side when both eyes converge on a near object.
    rays=mix(rays,vec3(.061,.144,.229),smoothstep(.742,1.014,r+.167*drift));
    rays=mix(rays,vec3(.019,.04,.074),smoothstep(.901,1.033,r));
    vec3 rgb=mix(sclera,rays,rim(r-1.,pixelSize+.027));

    float fw=max(.025,.56*fwidth(pupilD));
    vec3 ink=vec3(.001,.002,.006)+vec3(.002,.003,.006)*bath;
    rgb=mix(rgb,ink,.412*rim(pupilD-1.045,fw+.187));
    rgb=mix(rgb,ink,rim(pupilD-1.,fw));
    rgb*=.413+.587*smoothstep(.0,.227,edgeDist);
    rgb*=.237+.763*smoothstep(.016,.417,upper);
    rgb*=.577+.423*smoothstep(.021,.167,lower);
    rgb*=mix(vec3(.497,.554,.687),vec3(1.),smoothstep(.0,.447,v));
    vec3 tint=clamp((vAmbient+.179)/(skyLevel+.179),vec3(.596),vec3(1.39));
    rgb*=shade*mix(.371,1.,day)*mix(vec3(1.),tint,.313);

    // Eyelid shadow and broad reflected sky. The narrow highlights have
    // their own parallax on the clear surface, ahead of the iris.
    vec2 axis=mix(vec2(.189,.057+.005*mood),aim,vec2(.398,.476));
    vec2 spec=vec2(hand,1.)*((xy-axis)/diameter-cam.xy*vec2(.198,.164));
    float bright=.471+.529*incidence;
    float sheen=haze(spec,vec2(-.031,.312),vec2(.881,.267));
    float blue=haze(spec,vec2(-.271,-.449),vec2(.614,.329));
    float fres=pow(max(0.,1.-incidence),3.);
    rgb+=vec3(.017,.024,.033)*sheen*bright;
    rgb+=vec3(.004,.008,.013)*blue*bright;
    rgb+=vec3(.087,.132,.153)*fres;
    float high=.148+.193*mood-.127*scowl;
    vec2 lamp=vec2(-.144,high)+vec2(.103,.061)*vKey*vec2(hand,1.);
    vec2 reflected=spec-lamp;
    reflected+=vec2(.151*reflected.y,-.087*reflected.x+.438*reflected.x*reflected.x);
    float panes=pane(reflected,vec2(.059,.082))
        +.57*pane(reflected-vec2(.107,.003),vec2(.027,.075));
    float spark=disc(spec,lamp+vec2(.011,-.023),vec2(.037,.045),.142);
    float pin=disc(spec,lamp+vec2(.178,.034),vec2(.019,.02),.221);
    float glow=haze(spec,lamp+.019,vec2(.203,.148));
    float wet=disc(spec,vec2(.478,-.235),vec2(.026,.019),.718);
    float halo=haze(spec,vec2(.498,-.241),vec2(.087,.043));
    vec3 refl=vec3(1.421,1.541,1.771)*spark+vec3(.431,.573,.627)*panes
        +vec3(.863,.929,1.361)*pin+vec3(.058,.093,.119)*glow
        +vec3(.349,.391,.538)*wet+vec3(.058,.071,.089)*halo;
    float cutoff=smoothstep(.012,.139,upper)*smoothstep(.0,.118,lower);
    rgb+=refl*cutoff*bright*(.644+.382*day);
    // Faint crescent from the lower rim of the cornea.
    float crescent=disc(spec,vec2(.373,-.27),vec2(.478,.282),.166)
        *(1.-disc(spec,vec2(.343,-.219),vec2(.498,.322),.327));
    rgb+=vec3(.081,.117,.173)*bright*crescent*cutoff;
    float tear=exp(-84.*abs(lower-.029))*smoothstep(.0,.193,edgeDist);
    rgb+=vec3(.166,.211,.242)*tear*(.303+.692*bath);
    gl_FragColor=vec4(rgb,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
export function sapphire(s) {
  return new T.ShaderMaterial({
    lights: true,
    uniforms: T.UniformsUtils.merge([
      T.UniformsLib.lights,
      {
        aim: { value: new T.Vector2(0.183, 0.054) },
        dilation: { value: 0.3 },
        mood: { value: 0 },
        scowl: { value: 0 },
        hand: { value: s },
        shade: { value: 1 },
        visibleHeight: { value: 1 },
      },
    ]),
    vertexShader: vertex,
    fragmentShader: fragment,
  })
}
