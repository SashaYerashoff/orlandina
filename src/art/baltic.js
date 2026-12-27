import * as T from 'three'
import { asset, tex } from './craft.js'

// Each square contains one continuous material. Sample at building scale
// and blend projections across the rounded edges, preserving the local
// grain when an object moves.
const swatches = {
  damask: [1, 1.746, [43.634, 14.971, 11.67], 0.846, 0.946, 0.01, 0.097, 'rigas'],
  cowhide: [3, 1.587, [3.17, 10.22, 18.79], 0.754, 0.566, 0.059, 0.166, 'rigas'],
  pine: [2, 2.77, [1.923, 5.637, 17.69], 0.716, 0.72, 0, 0.146, 'kuura'],
  sap: [2, 1.836, [1.447, 3.951, 8.941], 0.871, 0.863, 0, 0.129, 'kuura'],
  basalt: [0, 1.685, [2.911, 3.257, 2.973], 0.819, 0.632, 0.036, 0.145, 'hikari', true],
  screen: [2, 2.967, [1.559, 5.411, 13.417], 0.659, 0.474, 0.092, 0.073, 'hikari'],
  lacquer: [2, 2.07, [1.747, 5.183, 9.467], 0.44, 0.318, 0.142, 0.019, 'hikari'],
  cushion: [1, 0.986, [1.957, 1.832, 12.32], 0.913, 0.871, 0.01, 0.183, 'hikari', true],
  ochre: [0, 1.763, [1.153, 2.513, 6.936], 0.796, 0.847, 0.051, 0.182, 'faience'],
  fossil: [0, 1.296, [1.206, 2.56, 6.637], 0.819, 0.724, 0.054, 0.21, 'faience'],
  goldstone: [0, 1.498, [1.204, 2.653, 6.572], 0.584, 0.387, 0.435, 0.194, 'faience'],
  dune: [1, 6.48, [1.204, 2.836, 7.53], 0.739, 0.979, 0.019, 0.182, 'faience'],
  sand: [1, 4.369, [1.226, 2.651, 7.882], 0.692, 0.871, 0.029, 0.21, 'faience'],
  setts: [0, 5.067, [3.32, 3.98, 4.24], 0.91, 0.56, 0.11, 0.203, 'grounds', true],
  grit: [3, 2.973, [1.227, 1.687, 2.357], 0.691, 0.844, 0.017, 0.155, 'grounds', true],
  grass: [1, 2.092, [3.02, 2.384, 7.357], 0.855, 0.914, 0.007, 0.191, 'grounds', true],
  bark: [2, 1.286, [5.339, 10.122, 19.71], 0.916, 0.873, 0, 0.224, 'grounds'],
  granite: [0, 6.42, [3.39, 4.151, 4.39], 0.743, 0.54, 0.127, 0.121, 'grounds'],
  chips: [3, 1.262, [1.38, 1.853, 2.931], 0.473, 0.457, 0.109, 0.063, 'grounds'],
  sunroof: [0, 1.763, [1.78, 5.51, 13.89], 0.93, 0.648, 0.047, 0.128],
  terracotta: [0, 1.31, [1.78, 5.51, 13.89], 0.93, 0.498, 0.087, 0.181],
  patina: [1, 2.77, [5.93, 2.337, 2.998], 0.912, 0.482, 0.263, 0.173],
  lime: [2, 2.771, [1.084, 1.326, 1.551], 0.815, 0.861, 0, 0.112],
  brick: [3, 1.608, [3.86, 14.4, 21.32], 0.766, 0.883, 0, 0.14],
}
export function baltic(name) {
  return asset('material/baltic/' + name, () => {
    const [tile, repeat, gamma, mix, roughness, metalness, bump, book = 'baltic', world = false] =
      swatches[name]
    const mat = new T.MeshStandardMaterial({
      roughness,
      metalness,
      vertexColors: ['terracotta', 'fossil', 'goldstone', 'sand'].includes(name),
      map: tex(book),
    })
    mat.onBeforeCompile = (shader) => {
      const u = shader.uniforms
      u.swatch = { value: new T.Vector4((tile % 2) * 0.5, tile < 2 ? 0.5 : 0, 1 / repeat, mix) }
      u.grade = { value: new T.Vector4(...gamma, bump) }
      const vary = 'varying vec3 surfacePoint; varying vec3 surfaceAxis;\n'
      shader.vertexShader =
        vary +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          #include <project_vertex>
          surfaceAxis=abs(normal);
          #ifdef USE_INSTANCING
             vec3 dim=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
             vec3 origin=instanceMatrix[3].xyz;
             vec3 seed=fract(origin.zxy*1.371+origin.yzx*.464);
             surfacePoint=${world ? '(modelMatrix*instanceMatrix*vec4(position,1.)).xyz' : 'position*dim+seed*3.788'};
          #else
             surfacePoint=position;
          #endif
       `,
        )
      shader.fragmentShader =
        vary +
        `
          uniform vec4 swatch;
          uniform vec4 grade;
       ` +
        shader.fragmentShader
      const fn = `
          vec3 tileAt(vec2 uv){
             vec2 point=1.-abs(mod(uv,2.)-1.);
             return texture2D(map,swatch.xy+point*.476+.012).rgb;
          }
       `
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_pars_fragment>',
        '#include <map_pars_fragment>\n' + fn,
      )
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
         vec3 blend=pow(max(surfaceAxis,vec3(0.001)),vec3(5.2));
         blend/=max(.001,blend.x+blend.y+blend.z);
         vec3 local=surfacePoint*swatch.z;
         vec3 earth=tileAt(local.zy)*blend.x+tileAt(local.xz)*blend.y+tileAt(local.xy)*blend.z;
         vec3 clay=earth*grade.rgb;
         float relief=dot(clay,vec3(.39,.447,.163));
         diffuseColor.rgb*=mix(vec3(1.),clamp(clay,vec3(.186),vec3(2.84)),swatch.w);
       `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
          #include <normal_fragment_maps>
          vec2 ripple=vec2(dFdx(relief),dFdy(relief));
          float amplitude=grade.a*(1.-smoothstep(5.,33.,vViewPosition.z));
          normal=normalize(normal-vec3(clamp(ripple,vec2(-.419),vec2(.419))*amplitude,0.));
       `,
        )
    }
    mat.customProgramCacheKey = () => 'tiles/' + world
    return mat
  })
}
