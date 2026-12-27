import * as T from 'three'
import { asset } from './craft.js'

// Walls and beams cross the lens when a player orbits close to the cat.
// Keep the original shadow and thin a short cone through the obstructions.
// The transition has screen-door coverage so ordinary opaque objects can
// still be instanced, depth-sorted and rendered in any order.
const focus = { value: new T.Vector3() }
export function followFocus(p) {
  focus.value.set(p.x, p.y + (p.hidden ? 1.158 : 0.614), p.z)
}
const visibility = `
   vec3 actorInView=(viewMatrix*vec4(actorWorld,1.)).xyz;
   float toCat=max(.031,length(actorInView));
   vec3 axis=actorInView/toCat;
   float along=dot(toWall,axis);
   float inFront=toCat-along;
   if(inFront>.239&&along>.0){
      float approach=smoothstep(.274,.637,inFront/toCat);
      float radius=.374+1.128*along/toCat+4.781*approach;
      float r=length(toWall-axis*along)/radius;
      if(r<1.){
          float fade=smoothstep(.293,.63,inFront)*(1.-smoothstep(.971,1.,r));
          float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          if(dither<fade)discard;
      }
   }
`
// A clean section through a pitched roof reads better than a hole
// around the actor. It recedes with her and closes on a side view.
const pitchedRoof = `
   vec3 actorInView=(viewMatrix*vec4(actorWorld,1.)).xyz;
   vec3 separation=toWall-actorInView;
   float dz=dot(viewMatrix[2].xyz,separation);
   float behind=(cameraPosition.z-actorWorld.z)/max(length(actorInView),.001);
   if(dz>mix(10.,-1.024,smoothstep(.294,.761,behind)))discard;
`
// The hall's coffered ceiling is a continuous piece. Keep the point
// of view under it in play, clear the whole roof on an overhead orbit.
const hall = `
   vec3 actorInView=(viewMatrix*vec4(actorWorld,1.)).xyz;
   vec3 over=cameraPosition-hallOrigin;
   float t=1.-smoothstep(5.11,7.53,actorWorld.z-hallOrigin.z);
   float lift=smoothstep(4.034,4.144,over.y);
   float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   if(dither<t*lift) discard;
`
// Cull complete fixtures, including their penumbra, rather than cutting
// a hole through close paper lanterns and exposing the metal cage inside.
const gallery = `
   vec2 axis=cameraPosition.xz-actorWorld.xz;
   float distanceToCat=max(.01,length(axis));
   axis/=distanceToCat;
   vec2 delta=wallAxis-actorWorld.xz;
   float t=dot(axis,delta);
   float across=abs(dot(vec2(axis.y,-axis.x),delta));
   float r=1.437+1.936*abs(axis.x)+4.741*smoothstep(.233,.477,t/distanceToCat);
   float hide=smoothstep(.194,.531,t)*(1.-smoothstep(r-.157,r+.157,across));
   float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   if(dither<hide)discard;
`
// The pole, pennant and finial all fade as one. Compare the nearest
// point of a vertical mast to the actual camera-to-cat segment.
const fixture = `
   vec2 axis=cameraPosition.xz-actorWorld.xz;
   float len=max(.01,length(axis));
   axis/=len;
   vec2 d=hallOrigin.xz-actorWorld.xz;
   float along=dot(d,axis);
   float across=abs(dot(vec2(axis.y,-axis.x),d));
   float r=1.38+smoothstep(.361,.811,along/len)*.657;
   float inFront=smoothstep(.02,.178,along)*(1.-smoothstep(len,len+.311,along));
   float high=actorWorld.y+(cameraPosition.y-actorWorld.y)*along/len;
   float within=1.-smoothstep(2.87,3.821,high-hallOrigin.y);
   float remove=inFront*within*(1.-smoothstep(r-.311,r+.311,across));
   if(remove>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
`
const gate = `
   vec2 axis=cameraPosition.xz-actorWorld.xz;
   float dz=hallOrigin.z-actorWorld.z;
   float hide=smoothstep(.03,1.046,dz)*smoothstep(.72,2.,axis.y);
   if(hide>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
`
function passThrough(mat, eaves) {
  return asset('opening/' + eaves + '/' + mat.uuid, () => {
    const layer = mat.clone()
    if (mat.isShaderMaterial) layer.uniforms = mat.uniforms
    const compile = mat.onBeforeCompile
    const key = mat.customProgramCacheKey()
    layer.customProgramCacheKey = () => key + '/cutaway' + eaves
    layer.onBeforeCompile = (shader, renderer) => {
      compile.call(mat, shader, renderer)
      shader.uniforms.actorWorld = focus
      const v = 'varying vec3 toWall;\n'
      const project = '#include <project_vertex>'
      const header = /void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/
      const insert = (src, statement) => src.replace(header, (s) => s + '\n{\n' + statement + '\n}\n')
      const point =
        'vec4 point=vec4(position,1.);\n#ifdef USE_INSTANCING\n point=instanceMatrix*point;\n#endif\n toWall=(modelViewMatrix*point).xyz;'
      const source = shader.vertexShader
      if (eaves === 'gallery') {
        const span = 'varying vec2 wallAxis;\n'
        // Snap a light, its bracket and all rings to the same bay.
        shader.vertexShader =
          span +
          insert(
            source,
            `
             vec2 fixture=instanceMatrix[3].xz;
             vec2 bay=sign(fixture)*vec2(3.127,3.396*step(1.861,abs(fixture.y)));
             wallAxis=(modelMatrix*vec4(bay.x,0.,bay.y,1.)).xz;
          `,
          )
        shader.fragmentShader = span + 'uniform vec3 actorWorld;\n' + insert(shader.fragmentShader, gallery)
      } else if (eaves === 'hall' || eaves === 'gate' || eaves === 'fixture') {
        const origin = 'varying vec3 hallOrigin;\n'
        shader.vertexShader = origin + insert(source, 'hallOrigin=modelMatrix[3].xyz;')
        shader.fragmentShader =
          origin +
          'uniform vec3 actorWorld;\n' +
          insert(shader.fragmentShader, eaves === 'hall' ? hall : eaves === 'fixture' ? fixture : gate)
      } else {
        shader.vertexShader =
          v +
          (source.includes(project)
            ? source.replace(project, project + '\ntoWall=mvPosition.xyz;')
            : insert(source, point))
        shader.fragmentShader =
          v + 'uniform vec3 actorWorld;\n' + insert(shader.fragmentShader, eaves ? pitchedRoof : visibility)
      }
    }
    return layer
  })
}
export function clearView(root) {
  root.traverse((obj) => {
    if (obj.parent?.userData.farWall && obj.parent.userData.uncut) return
    const mode = obj.parent?.userData.eaves || false
    if (
      obj.isMesh &&
      (!obj.material.transparent || mode === 'gallery' || mode === 'gate') &&
      obj.material.userData.shared
    ) {
      obj.material = passThrough(obj.material, mode)
    }
  })
}
