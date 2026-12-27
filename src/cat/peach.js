import * as T from 'three'
import { skinMarks } from './freckles.js'
import { poreTexture } from './surface.js'
import { skinTone } from './skin.js'
import { bind } from './kinematics.js'

const base = `
 varying vec3 vSculpt;
 uniform sampler2D skinVariation;
 float ridge(float w,float s){float x=w/s;return exp(-x*x);}
`
const tissue = `
    #include <color_fragment>
    // Material coordinates are fixed to the rest mesh. Mipmaps filter
    // everything down to a clean silhouette in the ordinary play camera.
    vec3 localSkin=vSculpt;
    vec2 sampleA=localSkin.xy+vec2(.842,.342)*localSkin.z;
    vec2 sampleB=localSkin.yz+vec2(-.561,.712)*localSkin.x;
    vec3 grain=texture2D(skinVariation,2.24*sampleA).rgb-.5;
    vec3 down=texture2D(skinVariation,vec2(1.71,2.7)*sampleB).bga-.5;
    vec3 tint=texture2D(skinVariation,sampleB*.081).rgb-.5;
    vec3 veil=texture2D(skinVariation,.228*sampleA).rgb-.5;
    float stipple=grain.g+down.b;
    diffuseColor.rgb*=1.+vec3(.105,.141,.132)*stipple+vec3(.092,.123,.119)*(tint.r+veil.g);
    diffuseColor.rgb*=vec3(.718,1.035,1.389);
`
// The down along the bridge follows the inner corner of the eye.
// Keep the markings in head coordinates so they cross the lid seam.
const markings = `
    vec2 snout=vec2(abs(localSkin.x),localSkin.y);
    float faceFront=1.-smoothstep(-.273,-.145,localSkin.z);
    float dust=grain.g+down.r+.67*grain.r+.59*down.b;
    vec2 skinUV=snout + vec2(.0066*dust+.0091*tint.g+.005*veil.b,.0052*grain.b+.0054*down.g+.004*tint.b);
    float x=skinUV.x,y=skinUV.y;
    float browY=y-.147-.157*(x-.149);
    float velvet=ridge(x,.142)*ridge(y+.004,.23)*smoothstep(-.195,-.128,y);
    float cheek=ridge(x-.202,.125)*ridge(y+.041-.199*(x-.16),.078);
    float patchY=y+.093-.226*(x-.074);
    float tearX=x-.085-.324*(y+.081)-.0027*sin(y*76.);
    float eyeSocket=length(vec2((x-.205)/.135,(y-.055-.247*(x-.194))/.112));
    float orbit=ridge(eyeSocket-.61,.512);
    float soot=ridge(tearX,.024)*ridge(y+.026,.079)+.49*ridge(tearX+.009,.056)*ridge(y+.018,.093);
    float eyeliner=ridge(tearX-.004,.0138)*ridge(y+.016,.052);
    float flake=ridge(x-.098-.373*(y-.174),.026)*ridge(y-.176,.052);
    float spot=ridge(x-.164,.017)*ridge(browY-.011,.029);
    float forehead=ridge(x,.097)*ridge(y-.166,.167);
    float saddle=ridge(x,.068+.067*smoothstep(-.156,.063,y))*ridge(y+.081,.136);
    float blaze=ridge(x,.058+.035*smoothstep(-.141,.018,y))*ridge(y+.086,.083);
    float mask=clamp(.204*cheek+.194*orbit+.227*forehead+.183*velvet+.251*flake+.194*spot,0.,.828);
    vec3 web=vec3(.132,.093,.083);
    float browHair=clamp(.731*velvet+.176*cheek+.163*orbit+.226*forehead,0.,1.);
    // The nap fans out from the nose. Work in a second projection
    // over the cheek, where the surface turns away from the face.
    vec2 napUV=vec2(localSkin.x*(1.-.674*y),localSkin.y-.331*localSkin.z);
    float nap=texture2D(skinVariation,napUV*vec2(2.51,.716)).a-.5;
    float fluff=texture2D(skinVariation,(napUV+vec2(.297,.579))*vec2(.873,1.511)).r-.5;
    vec3 fur=mix(diffuseColor.rgb,web,mask);
    fur=mix(fur,vec3(.246,.201,.154),.692*saddle);
    fur=mix(fur,vec3(.414,.238,.116),.536*blaze);
    float sideMask=clamp(soot*.456+eyeliner*.168+.171*ridge(x-.098,.048)*ridge(patchY,.037),0.,1.);
    fur*=1.-vec3(.912,.92,.903)*sideMask;
    float edgeY=y+.147-.072*x+.0037*cos(x*98.);
    fur*=1.-.554*ridge(edgeY,.016)*ridge(x,.078);
    float muzzleShadow=ridge(x-.142,.027)*ridge(y+.163,.033);
    // Faint grey-brown on the outside of the lips and under the jaw.
    float chin=ridge(y+.276,.033)*ridge(x,.123);
    float mouthside=ridge(x-.132,.052)*ridge(y+.224-.487*(x-.131),.032);
    fur*=1.-vec3(.361,.32,.298)*(chin+.911*mouthside);
    fur*=1.+(.227*chin+.314*mouthside)*dust;
    fur*=1.-.22*muzzleShadow;
    fur*=max(.244,1.+(.317*browHair+.177*sideMask+.067*mask)*dust
       +browHair*(.682*nap+.351*fluff)+.109*fluff);
    diffuseColor.rgb=mix(diffuseColor.rgb,fur,faceFront);
`
const freckles = `
    vec2 muzzle=vec2(abs(localSkin.x),localSkin.y+.32)/vec2(.234,.353);
    float upperLip=smoothstep(.424,.472,-localSkin.z)*smoothstep(-.254,-.245,localSkin.y)*(1.-smoothstep(-.194,-.175,localSkin.y));
    float cleft=upperLip*ridge(localSkin.x,.00512)*(1.-mouthUV.x);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.057,.025,.023),cleft*.934);
    vec3 marks=texture2D(features,muzzle).gba;
    float pads=1.-smoothstep(-.315,-.254,localSkin.z);
    marks.rg*=1.-.763*mouthUV.w*smoothstep(.049,.163,abs(localSkin.x));
    float shortCoat=ridge(localSkin.x,.118)*ridge(localSkin.y+.082,.132)*pads*(1.-smoothstep(.0,.032,localSkin.y));
    diffuseColor.rgb*=1.-marks.r*pads*vec3(.601,.784,.737);
    diffuseColor.rgb*=1.+marks.g*pads*vec3(.157,.176,.139);
    diffuseColor.rgb*=1.+(marks.b-.187)*shortCoat*vec3(1.825,1.675,1.586);
`
const veins = `
    vec2 membraneUV=(localSkin.xy-vec2(.14,-.045))/vec2(.7,.846);
    float inside=smoothstep(.058,.596,auricle.x);
    float skinEnd=smoothstep(.213,.656,auricle.y);
    float vessel=texture2D(features,membraneUV).r*skinEnd;
    float warmth=mix(.24,1.,inside)*skinEnd*smoothstep(.22,.558,auricle.y);
    float cuff=skinEnd*(1.-smoothstep(.069,.643,auricle.x));
    float speck=texture2D(skinVariation,vec2(1.967,.674)*sampleA).a-.5;
    diffuseColor.rgb*=1.+(.573*speck+.207*stipple+.224*tint.g)*cuff;
    diffuseColor.rgb*=1.-vec3(.331,.311,.276)*cuff;
    diffuseColor.rgb*=1.-vessel*vec3(.052,.291,.335);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.199,.198),.158*warmth);
`
// Distances in bind space keep all four toes registered with the skin even
// at maximum wrist flexion. Relief changes lighting, never ground contact.
const padBlend = `
    float meld(float a,float b){
        float w=max(.491-abs(a-b),0.);
        return min(a,b)-.509*w*w;
    }
`
const pads = `
    float height=0.;
    float spread=length(fwidth(localSkin));
    float detail=1.-smoothstep(.007,.036,spread);
    if(localSkin.y<.34 && detail>0.){
        bool fore=localSkin.z<0.;
        float side=abs(localSkin.x)-(fore?${bind.fore[3][0]}:${bind.hind[3][0]});
        float toe=abs(side);
        float forward=(fore?${bind.fore[3][2]}:${bind.hind[3][2]})-localSkin.z;
        float y=localSkin.y;
        float middle=length(vec2((toe-.023)/.0186,(forward-.111+.151*(toe-.023))/.0265));
        float outside=length(vec2((toe-.0685)/.0168,(forward-.089+.243*(toe-.0685))/.0237));
        float individual=min(middle,outside);
        float palm=length(vec2(toe/.0555,(forward-.027)/.031));
        float crown=length(vec2((toe-.011)/.021,(forward-.043)/.0239));
        float heel=length(vec2((toe-.039)/.0234,(forward-.011)/.0235));
        float center=length(vec2(toe/.022,(forward-.009)/.026));
        palm=meld(meld(palm,crown),meld(heel,center));
        float imprint=min(individual,palm)+smoothstep(.021,.048,y)*1.5;
        if(fore && forward<-.042){
            float carpal=length(vec2(side/.019,(y-.197+side*.182+toe*.534)/.023));
            imprint=min(imprint,carpal+smoothstep(-.086,-.067,forward));
        }
        float aa=clamp(spread*18.,.076,.36);
        float pad=1.-smoothstep(.971-aa,.971+aa,imprint);
        float dome=1.-smoothstep(.014,1.129,imprint);
        float edge=ridge(imprint-1.089,.135);
        float knuckle=1.-smoothstep(.094,.129,y);
        float split=min(toe,abs(toe-.046));
        float crease=knuckle*ridge(split,.0052)*smoothstep(.056,.118,forward);
        float blush=knuckle*smoothstep(.058,.125,forward);
        float fold=y-.146+side*.199+forward*.274;
        float wrinkle=ridge(fold,.0047)+.63*ridge(fold-.025-side*.269,.0045);
        wrinkle*=1.-smoothstep(.04,.088,abs(forward+.008));
        diffuseColor.rgb*=1.-detail*(blush*vec3(.206,.247,.213)+vec3(.064,.207,.22)*(crease+edge+.575*wrinkle));
        vec3 rose=mix(vec3(.631,.142,.155),vec3(.971,.301,.325),.13+.841*dome+stipple*.09);
        diffuseColor.rgb=mix(diffuseColor.rgb,rose,pad*detail*(y>.12?.68:.91));
        height=detail*(.00412*dome+.00011*pad-.00024*edge-.00091*wrinkle-.00065*crease);
    }
`
const relief = `
    vec3 screenX=dFdx(-vViewPosition),screenY=dFdy(-vViewPosition);
    vec3 gx=cross(screenY,normal),gy=cross(normal,screenX);
    float det=dot(screenX,gx);
    vec3 slope=(dFdx(height)*gx+dFdy(height)*gy)*sign(det)/max(1e-10,abs(det));
    normal=normalize(normal-slope);
`
const tailSkin = `
    float tip=smoothstep(1.721,2.692,localSkin.z);
    float gather=ridge(localSkin.z-.999,.091);
    float band=cos(179.*localSkin.z+27.*localSkin.x+12.*localSkin.y);
    float nap=texture2D(skinVariation,vec2(.598*localSkin.z,2.49*(localSkin.x+localSkin.y))).g-.5;
    diffuseColor.rgb*=1.-tip*vec3(.748,.681,.62);
    diffuseColor.rgb*=1.+tip*(.473*nap+.216*stipple);
    diffuseColor.rgb*=1.-gather*(1.+band)*vec3(.011,.036,.044);
`
const surface = `
    #include <normal_fragment_maps>
    vec3 pores=grain+down;
    normal=normalize(normal+pores*.046+veil*.011);
    roughnessFactor=clamp(roughnessFactor+.115*stipple,.42,.841);
`
const finish = `
    vec3 eyeRay=normalize(vViewPosition);
    float edge=1.-clamp(dot(eyeRay,normal),0.,1.);
    float shade=1.-smoothstep(.082,.748,dot(outgoingLight,vec3(.24,.62,.14)));
    vec3 scatter=vec3(1.,.684,.652)*diffuseColor.rgb;
    outgoingLight+=scatter*(.012+.103*shade+pow(edge,3.)*.293);
    outgoingLight+=vec3(.095,.069,.061)*pow(edge,4.)*max(.215,normal.y);
`
const mouth = `
    float recessed=smoothstep(.017,.218,min(mouthUV.y,1.-mouthUV.y))*mouthUV.x;
    float damp=smoothstep(.015,.092,mouthUV.y)*(1.-smoothstep(.339,.471,mouthUV.y));
    vec3 bounced=diffuseColor.rgb*vec3(.631,.589,.634);
    bounced+=vec3(.014,.003,.003)*damp;
    bounced+=vec3(.053,.009,.006)*smoothstep(.064,.55,mouthUV.z)*recessed;
    bounced*=1.-.134*smoothstep(.453,.721,mouthUV.y);
    outgoingLight=mix(outgoingLight,bounced,.818*recessed);
    float gap=smoothstep(.845,.958,mouthUV.x)*smoothstep(.0,.112,mouthUV.y);
    outgoingLight=mix(outgoingLight,min(outgoingLight,bounced*1.52),.763*gap);
    // Warm contact between the resting lips. A smile can open gradually
    // without showing the lining or tongue through an almost closed rim.
    float curved=smoothstep(.098,.934,mouthUV.x);
    float soft=(1.-smoothstep(.007,.103,mouthUV.z))*curved;
    float line=smoothstep(.027,.548,mouthUV.y);
    vec3 lip=mix(vec3(.271,.132,.111),vec3(.041,.018,.02),line);
    outgoingLight=mix(outgoingLight,lip,.974*soft);
    float open=smoothstep(.038,.226,mouthUV.z);
    float rim=smoothstep(.0,.034,mouthUV.y)*(1.-smoothstep(.046,.111,mouthUV.y));
    outgoingLight=mix(outgoingLight,vec3(.496,.133,.119),open*curved*rim*.654);
`
const through = `
    // Light from behind passes through the thin, warm ear. Render both
    // sides with the same network of tiny vessels inside the cartilage.
    float transmission=.141;
    #if NUM_DIR_LIGHTS > 0
      float backLight=max(0.,-dot(normal,directionalLights[0].direction));
      transmission+=.254*backLight*min(1.74,directionalLights[0].color.r);
    #endif
    #if NUM_DIR_LIGHTS > 1
      float kicker=max(0.,-dot(normal,directionalLights[1].direction));
      transmission+=.267*kicker*min(1.85,directionalLights[1].color.g);
    #endif
    float filterLight=smoothstep(.176,.789,abs(auricle.x));
    float thin=warmth*(.359+.641*filterLight)*(1.-.691*vessel);
    outgoingLight+=vec3(1.,.176,.105)*transmission*thin*.438;
    outgoingLight*=1.-vec3(.013,.079,.102)*vessel;
`
export function peach(part) {
  const ear = part === 'ear',
    face = part === 'face',
    tail = part === 'tail',
    body = part === 'body'
  const mat = new T.MeshStandardMaterial({
    color: tail ? skinTone : 0xffffff,
    vertexColors: !tail,
    roughness: ear ? 0.579 : 0.607,
  })
  const varying = ear ? 'varying vec2 auricle;' : face ? 'varying vec4 mouthUV;' : ''
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.skinVariation = { value: poreTexture() }
    if (ear || face) shader.uniforms.features = { value: skinMarks() }
    const bind = ear
      ? 'vSculpt=position+vec3(.257,.207,.022); auricle=uv;'
      : 'vSculpt=position;' +
        (face
          ? 'mouthUV=vec4(uv,morphTargetInfluences[0]+morphTargetInfluences[1],morphTargetInfluences[1]);'
          : '')
    shader.vertexShader =
      varying +
      'varying vec3 vSculpt;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + bind)
    const masks = ear || face ? 'uniform sampler2D features;' : ''
    shader.fragmentShader =
      varying +
      masks +
      base +
      (body ? padBlend : '') +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          tissue +
            (face || part === 'lid' ? markings : '') +
            (ear ? veins : face ? freckles : body ? pads : tail ? tailSkin : ''),
        )
        .replace('#include <normal_fragment_maps>', surface + (body ? relief : ''))
        .replace(
          '#include <opaque_fragment>',
          finish + (ear ? through : face ? mouth : '') + '\n#include <opaque_fragment>',
        )
  }
  mat.customProgramCacheKey = () => 'sphynx-' + part
  return mat
}
