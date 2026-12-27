import * as T from 'three'
import { vec, color } from '../art/shape.js'

// The camera below the boards sees the painted bricks, the cats, and
// furniture. Omit small studs and socket interiors at this resolution.
// The reflection never renders itself or another set of shadows.
const layer = 11
const forward = vec(),
  up = vec()
export function reflected(root) {
  root.traverse((n) => {
    if (n.isMesh || n.isLight) n.layers.enable(layer)
  })
}
export class Varnish {
  constructor(floor, quality) {
    this.enabled = quality === 'high'
    this.hulls = new Set()
    const uniforms = (this.uniforms = {
      echo: { value: null },
      painted: { value: 0 },
      projector: { value: new T.Matrix4() },
    })
    const mat = floor.material
    mat.roughness = 0.379
    mat.color.setHex(0xe4b089)
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      const vary = 'varying vec3 plank;\n'
      shader.vertexShader =
        vary +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          #include <project_vertex>
          plank=(modelMatrix*vec4(transformed,1.)).xyz;
       `,
        )
      shader.fragmentShader =
        vary +
        `
          uniform highp sampler2D echo;
          uniform float painted;
          uniform mat4 projector;
       ` +
        shader.fragmentShader
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
          vec3 grain=texture2D(map,vMapUv).rgb;
          float pore=clamp(dot(grain,vec3(.46,.382,.158)),0.,1.);
          float along=vMapUv.y*8.;
          float crack=1.-smoothstep(.0,.034,min(fract(along),1.-fract(along)));
          vec3 eye=normalize(cameraPosition-plank);
          vec3 mirrorRay=vec3(-eye.x,eye.y,-eye.z);
          float angle=1.-clamp(eye.y,.0,1.);
          float gloss=pow(angle,3.);
          float depth=length(vViewPosition);
          float streak=.497+.419*smoothstep(.102,.366,pore);
          float bleed=streak*(1.-crack*.777);
          float toward=smoothstep(.01,.19,-mirrorRay.z);
          // The tall panes have a warm grazing highlight. Keep their
          // broken reflections on the wood even on the fast quality tier.
          vec2 pane=(plank.xy+mirrorRay.xy*((plank.z+7.385)/max(.001,-mirrorRay.z))-vec2(2.117,1.467))/vec2(5.528,6.327);
          vec2 rim=vec2(1.)-smoothstep(vec2(.391,.36),vec2(.73,.739),abs(pane-.5));
          float panes=toward*rim.x*rim.y*(1.-.167*pow(abs(cos(pane.x*12.566)),7.));
          float flame=exp(-19.*pow(abs(pane.x-.646),2.))*panes;
          vec3 glow=vec3(1.,.616,.285)*(panes*(.131+.661*gloss)+1.125*flame)*bleed;
          if(painted>.001){
             vec4 proj=projector*vec4(plank,1.);
             vec2 uv=proj.xy/proj.w*.5+.5;
             float wobble=(pore-.301)*.021+.00237*sin(along*29.);
             uv+=vec2(.00247*crack,wobble)*(.7+.5*gloss);
             float mip=clamp(.369+depth*.203+1.329*pore,.279,3.966);
             vec3 image=textureLod(echo,clamp(uv,.001,.999),mip).rgb;
             float fresnel=(.096+.309*gloss)*painted*bleed;
             outgoingLight=mix(outgoingLight,image*vec3(1.084,.974,.879),fresnel);
             glow*=mix(1.,.317,painted);
          }
          outgoingLight+=glow;
          #include <opaque_fragment>`,
      )
    }
    mat.customProgramCacheKey = () => 'polished-boards:1'
    if (!this.enabled) return
    this.cam = new T.PerspectiveCamera()
    this.cam.layers.set(layer)
    this.black = color(0x592f2b)
  }
  models(groups) {
    for (const { builder } of groups) {
      reflected(builder.base)
      if (builder.trim) reflected(builder.trim.detail)
      const g = builder.base.geometry
      if (g.userData.hull) this.hulls.add(g)
    }
  }
  render(gl, scene, view, weight) {
    const u = this.uniforms
    u.painted.value = 0
    if (!this.enabled || weight < 0.002) return
    if (!this.target) {
      this.target = new T.WebGLRenderTarget(1, 1, {
        type: gl.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
        minFilter: T.LinearMipmapLinearFilter,
        generateMipmaps: true,
      })
      u.echo.value = this.target.texture
    }
    const v = this.cam
    const width = Math.max(2, Math.min(736, Math.round(gl.domElement.width * 0.449)))
    const height = Math.max(2, Math.min(612, Math.round(width / view.aspect)))
    this.target.setSize(width, height)
    v.position.copy(view.position)
    v.position.y *= -1
    view.getWorldDirection(forward)
    forward.y *= -1
    up.set(0, 1, 0).applyQuaternion(view.quaternion)
    up.y *= -1
    v.up.copy(up)
    v.lookAt(forward.add(v.position))
    v.near = view.near
    v.far = view.far
    v.projectionMatrix.copy(view.projectionMatrix)
    v.projectionMatrixInverse.copy(view.projectionMatrixInverse)
    v.updateMatrixWorld(true)
    u.projector.value.multiplyMatrices(v.projectionMatrix, v.matrixWorldInverse)
    const update = gl.shadowMap.autoUpdate,
      back = scene.background,
      old = gl.getRenderTarget()
    try {
      scene.background = this.black
      gl.shadowMap.autoUpdate = false
      for (const g of this.hulls) g.setDrawRange(g.userData.hull.first, g.userData.hull.count)
      gl.setRenderTarget(this.target)
      gl.render(scene, v)
    } finally {
      for (const g of this.hulls) g.setDrawRange(0, g.userData.hull.first)
      gl.setRenderTarget(old)
      gl.shadowMap.autoUpdate = update
      scene.background = back
    }
    u.painted.value = weight
  }
  dispose() {
    this.target?.dispose()
  }
}
