import * as T from 'three'
import { asset } from './craft.js'
import { patch, standard } from './shape.js'
import { baltic } from './baltic.js'
import { randomSeed } from '../core/catalog.js'

const { sin, cos, PI } = Math

function stamp() {
  const canvas = document.createElement('canvas'),
    g = canvas.getContext('2d')
  canvas.width = 1024
  canvas.height = 144
  g.fillStyle = g.strokeStyle = 'white'
  const gem = (x, y, n = 6, s = 1) => {
    g.save()
    g.translate(x, y)
    g.scale(s, s)
    for (let i = 0; i < n; i++) {
      g.rotate((2 * PI) / n)
      g.beginPath()
      g.moveTo(0, 6)
      g.bezierCurveTo(-3, 19, -9, 21, 0, 34)
      g.bezierCurveTo(10, 21, 3, 14, 0, 6)
      g.fill()
      g.beginPath()
      g.arc(0, 40, 2.4, 0, 2 * PI)
      g.fill()
    }
    g.beginPath()
    g.arc(0, 0, 4, 0, 2 * PI)
    g.fill()
    g.restore()
  }
  gem(512, 72, 8, 1.34)
  for (const s of [-1, 1]) {
    const x = 512 + 102 * s
    gem(x, 72, 4, 0.79)
    g.lineWidth = 2.1
    for (const dir of [-1, 1]) {
      g.beginPath()
      g.moveTo(512 + s * 21, 72 + dir * 6)
      g.bezierCurveTo(512 + 57 * s, 72 + dir * 58, 512 + 82 * s, 72 - dir * 6, x + 6 * s, 72 + 38 * dir)
      g.bezierCurveTo(x + 11 * s, 72 + dir * 15, x + 37 * s, 72 + dir * 39, x + 33 * s, 72 + dir * 21)
      g.stroke()
      g.fillRect(x + 51 * s, 72 + dir * 7, s * 151, 2.3)
      g.fillRect(512 + 317 * s, 72 + dir * 37, s * 68, 2.1)
    }
    gem(x + 241 * s, 72, 6, 0.694)
    gem(x + 297 * s, 72, 6, 0.461)
    for (const [u, w] of [
      [28, 7],
      [37, 2],
      [49, 3],
      [74, 4],
      [84, 9],
      [99, 3],
      [191, 4],
      [201, 4],
      [209, 2],
    ]) {
      g.fillRect(s === 1 ? u : 1024 - u - w, 2, w, 140)
    }
    for (let i = 0; i < 8; i++) {
      g.beginPath()
      g.arc(512 + s * 450, i * 17 + 10, 3.8, 0, 2 * PI)
      g.fill()
    }
  }
  const tex = new T.CanvasTexture(canvas)
  tex.anisotropy = 8
  tex.userData.shared = true
  return tex
}

function cover() {
  const gold = asset('ornament', stamp)
  const m = standard(0xffffff, { roughness: 0.65 })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.foil = { value: gold }
    shader.vertexShader =
      'varying vec2 vCover;\n' +
      shader.vertexShader.replace('#include <project_vertex>', 'vCover=uv;\n#include <project_vertex>')
    shader.fragmentShader = 'uniform sampler2D foil;varying vec2 vCover;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
       #include <color_fragment>
       float gilt=texture2D(foil,vCover).a;
       float noise=fract(52.982 * fract(dot(floor(vCover*vec2(1631.,178.)),vec2(.06711056,.00583715))));
       vec3 giltTint=mix(vec3(.58,.184,.023),vec3(1.,.616,.183),.551+.167*sin(39.*vCover.y)+.261*noise);
       diffuseColor.rgb=mix(diffuseColor.rgb,giltTint,gilt)*(.864+.181*noise);
    `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor-=.36*gilt;',
      )
  }
  return m
}
function spine() {
  return patch(26, 12, (u, v) => {
    const w = 2 * v - 1,
      bulge = 0.274 * Math.sqrt(1 - w * w)
    const rolled = (0.5 - Math.abs(u - 0.5)) / 0.043
    return [(u - 0.5) * 1.01, w * 0.5, bulge + 0.086 * Math.exp(-((rolled - 1) ** 2) * 4)]
  })
}
export function folio(b, x, y, z, w, h, d, c, angle = 0) {
  const inner = b.at(x, y, z, angle)
  inner.bar(0xe4c499, 0, 0, -0.013, w * 0.969, h * 0.86, d * 0.948, 0, 'oak')
  const binding = baltic('cowhide')
  for (const s of [-1, 1]) {
    inner.bar(c, 0, h * 0.454 * s, 0, w * 1.011, h * 0.098, d, 0, binding)
    for (const a of [-0.35, -0.21, 0.05, 0.264])
      inner.put('slab', 0xbb8a57, s * w * 0.485, h * a, 0, 0.0027, 0.012 * h, 0.92 * d)
  }
  inner.put(asset('leather book', spine), c, 0, 0, d * 0.491, w, h, h, 0, asset('leather gilt', cover))
}

export function library(b) {
  const walnut = 0x663124,
    panel = 0x421f20,
    amber = 0xa84c29
  const bookcase = b.at(-8.245, 0, -6.604, 0, [1, 1, 0.717])
  bookcase.bar(0x371918, 0, 2.504, 0, 2.531, 4.982, 0.167)
  for (const s of [-1, 1]) {
    bookcase.bar(walnut, s * 1.217, 2.543, 0.268, 0.116, 5.097, 0.673)
    bookcase.bar(amber, s * 1.217, 2.552, 0.614, 0.087, 5.113, 0.034)
    for (const y of [0.338, 1.776, 3.733, 4.822]) bookcase.bar(panel, s * 1.217, y, 0.598, 0.17, 0.074, 0.117)
  }
  const rnd = randomSeed(16417)
  for (const [j, y] of [1.761, 2.783, 3.772, 4.845, 5.025].entries()) {
    bookcase.bar(walnut, 0, y, 0.251, 2.45, 0.111, 0.641)
    bookcase.bar(amber, 0, y, 0.595, j < 3 ? 2.492 : 2.616, 0.085, 0.097)
    bookcase.bar(0xc07237, 0, y + 0.021, 0.646, 2.413, 0.022, 0.032)
    if (j === 4) continue
    if (j === 3) {
      bookcase.bar(panel, 0, 4.964, 0.296, 2.54, 0.088, 0.684)
      continue
    }
    let at = -1.118
    const covers = [
      0x284741, 0x854433, 0x12435c, 0xa7522a, 0x73321e, 0x334354, 0x943726, 0x4d3021, 0x68917a, 0x94453a,
      0x955523,
    ]
    while (at < 1.002) {
      const wide = 0.122 + rnd() * 0.116
      const height = 0.493 + rnd() * 0.346
      const q = at + wide * 0.519
      const shade = covers[Math.floor(rnd() * covers.length)]
      const row = bookcase.at(q, y + 0.059 + 0.514 * height, 0.298 + 0.072 * rnd()).tilt(0, -PI / 2)
      folio(row, 0, 0, 0, height, wide, 0.469, shade)
      at += wide * 1.042 + 0.011
    }
  }
}
