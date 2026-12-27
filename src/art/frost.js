import * as T from 'three'
import { asset, tex } from './craft.js'

// Snow is coloured in world space. A bough and its cap therefore have
// the same scale of grains as the drift where the tree is planted.
export function powder(tinted = false) {
  return asset('blue-powder/' + tinted, () => {
    const snow = new T.MeshStandardMaterial({ map: tex('kuura'), roughness: 0.846, vertexColors: tinted })
    snow.customProgramCacheKey = () => 'glitter-in-snow'
    snow.onBeforeCompile = (shader) => {
      const vars = 'varying vec3 field;\n'
      shader.vertexShader =
        vars +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          #include <project_vertex>
          #ifdef USE_INSTANCING
            field=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
          #else
            field=(modelMatrix*vec4(transformed,1.)).xyz;
          #endif
       `,
        )
      shader.fragmentShader =
        vars +
        shader.fragmentShader
          .replace(
            '#include <map_pars_fragment>',
            `
             #include <map_pars_fragment>
             vec3 powderAt(vec2 uv){
                vec2 mirror=1.-abs(mod(uv,2.)-1.);
                return texture2D(map,vec2(.012,.512)+.476*mirror).rgb;
             }
             float grainAt(vec3 q){
                q=fract(q*vec3(.1031,.11369,.13787));
                q+=dot(q,q.yzx+19.19);
                return fract((q.x+q.y)*q.z);
             }
          `,
          )
          .replace(
            '#include <map_fragment>',
            `
             vec3 P=field;
             P.x+=.127*sin(1.717*P.z+2.882*P.y)+.039*sin(3.127*P.z-P.x*2.39);
             P.z+=.119*cos(P.x*1.63+P.y*2.641)+.032*sin(P.y*6.79+P.z*4.666);
             vec2 A=mat2(.782,.623,-.623,.782)*(P.xz+.714*vec2(P.y,-P.y));
             vec2 B=mat2(.936,-.352,.352,.936)*(P.xz+.487*vec2(-P.y,P.y));
             vec3 a=powderAt(A*.176+.37);
             vec3 b=powderAt(B*.371+vec2(.027,.816));
             float lum=.743*a.r+.257*b.r;
             vec3 dust=(.627*a+.373*b)*vec3(1.033,.998,.978);
             diffuseColor.rgb*=mix(vec3(.677,.722,.858),dust,.51);
             float weight=1.-smoothstep(8.,27.,length(vViewPosition));
          `,
          )
          .replace(
            '#include <normal_fragment_maps>',
            `
             #include <normal_fragment_maps>
             vec2 dp=vec2(dFdx(lum),dFdy(lum));
             normal=normalize(normal-vec3(clamp(dp*.431,vec2(-.21),vec2(.21))*weight,0.));
          `,
          )
          .replace(
            '#include <opaque_fragment>',
            `
             vec3 w=field*vec3(34.,43.,34.);
             vec3 q=floor(w);
             float fleck=smoothstep(.991,1.,grainAt(q));
             float gloss=.03+.97*pow(.5+.5*sin(dot(cameraPosition-field,vec3(3.127,3.407,2.184))+5.983*grainAt(q+.374)),3.);
             float dotSize=1.-smoothstep(.02,.319,dot(fract(w)-.5,fract(w)-.5));
             float icy=fleck*gloss*dotSize*weight;
             outgoingLight+=icy*vec3(1.567,2.133,3.);
             #include <opaque_fragment>
          `,
          )
    }
    return snow
  })
}

export function pattern(t = 3, flat = false) {
  return asset('Nordic sample/' + t + '/' + flat, () => {
    const m = new T.MeshStandardMaterial({
      map: tex('kuura'),
      roughness: 0.936,
      side: flat ? T.DoubleSide : T.FrontSide,
    })
    m.customProgramCacheKey = () => 'Lapland tile ' + t
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
          #include <uv_vertex>
          vMapUv=uv*.484+vec2(${(t % 2) * 0.5 + 0.008},${t >= 2 ? 0.008 : 0.508});`,
      )
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
          #include <map_fragment>
          float ply=dot(diffuseColor.rgb,vec3(.318,.442,.24));`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
             #include <normal_fragment_maps>
             normal=normalize(normal-vec3(clamp(vec2(dFdx(ply),dFdy(ply))*.087,vec2(-.08),vec2(.08)),0.));`,
        )
    }
    return m
  })
}
