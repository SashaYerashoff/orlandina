import * as T from 'three'
import { randomSeed } from '../core/catalog.js'

// Store microscopic variation in the bind pose. Mipmaps filter it away
// during play and only reveal it in inserts and other portrait shots.
let grain
export function poreTexture() {
  if (grain) return grain
  const rand = randomSeed(16821)
  const size = 256,
    bytes = new Uint8Array(size * size * 4)
  for (let j = 0; j < bytes.length; j++) bytes[j] = Math.floor(rand() * 256)
  grain = new T.DataTexture(bytes, size, size)
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.magFilter = T.LinearFilter
  grain.minFilter = T.LinearMipmapLinearFilter
  grain.generateMipmaps = true
  grain.userData.shared = true
  grain.needsUpdate = true
  return grain
}
const base = `
 varying vec3 vSculpt;
 uniform sampler2D skinVariation;
 float ridge(float w,float s){float x=w/s;return exp(-x*x);}
`
const texture = `
    #include <color_fragment>
    vec3 localSkin=vSculpt;
    vec2 sampleA=localSkin.xy+vec2(.842,.342)*localSkin.z;
    vec2 sampleB=localSkin.yz+vec2(-.561,.712)*localSkin.x;
    vec3 grain=texture2D(skinVariation,1.98*sampleA).rgb-.5;
    vec3 down=texture2D(skinVariation,vec2(1.52,2.1)*sampleB).bga-.5;
    vec3 blush=texture2D(skinVariation,sampleB*.081).rgb-.5;
    float stipple=grain.g+down.b;
    diffuseColor.rgb*=1.+vec3(.039,.042,.053)*stipple+vec3(.011,.026,.031)*(blush.r+blush.b);
`
const veins = `
    // Fine vessels fork from the concha to the helix, below the skin.
    float inside=smoothstep(.535,.72,vPinna)*(1.-smoothstep(.936,1.,vPinna));
    float stretch=abs(localSkin.x)-.112;
    float depth=localSkin.y-.019;
    vec2 tissue=vec2(stretch+sin(depth*19.)*.007,depth+.008*cos(stretch*46.));
    float radial=length(tissue);
    float phi=atan(tissue.y,tissue.x+.001);
    float branch=sin(5.*phi+.637*cos(radial*24.-phi*4.));
    float offshoot=sin(12.*phi-.824*radial*26.+.61*sin(radial*44.));
    float capillaries=ridge(branch,.091)+.522*ridge(offshoot,.147)*ridge(abs(branch)-.27,.28);
    float blur=1.-smoothstep(.163,.671,fwidth(branch));
    float under=inside*capillaries*blur*smoothstep(.078,.173,depth);
    diffuseColor.rgb*=1.-under*vec3(.017,.132,.146);
    diffuseColor.rgb+=vec3(.103,.001,.001)*inside;
`
const velvet = `
    #include <normal_fragment_maps>
    vec3 pores=grain+down;
    normal=normalize(normal+pores*.059);
    roughnessFactor=clamp(roughnessFactor+.086*stipple,.34,.85);
`
const finish = `
    float edge=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
    float shade=1.-smoothstep(.12,.86,dot(outgoingLight,vec3(.24,.62,.14)));
    vec3 scatter=vec3(1.,.392,.223)*diffuseColor.rgb;
    outgoingLight+=scatter*(.018+.13*shade+pow(edge,3.)*.331);
    outgoingLight+=vec3(.126,.086,.055)*pow(edge,5.)*max(.22,normal.y);
    #include <opaque_fragment>
`
const transmission = `
    float edge=1.-abs(dot(normalize(vViewPosition),normal));
    float through=inside*(1.-.73*under);
    outgoingLight+=vec3(1.,.208,.081)*(.197*through+.253*pow(edge,2.8));
    #include <opaque_fragment>
`
export function complexion(mat, ear) {
  const varying = ear ? 'varying float vPinna;' : ''
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.skinVariation = { value: poreTexture() }
    shader.vertexShader =
      varying +
      'varying vec3 vSculpt;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vSculpt=position;' + (ear ? 'vPinna=uv.y;' : ''),
      )
    shader.fragmentShader =
      varying +
      base +
      shader.fragmentShader
        .replace('#include <color_fragment>', texture + (ear ? veins : ''))
        .replace('#include <normal_fragment_maps>', velvet)
        .replace('#include <opaque_fragment>', ear ? transmission : finish)
  }
  mat.customProgramCacheKey = () => (ear ? 'pinna' : 'skin')
  return mat
}
