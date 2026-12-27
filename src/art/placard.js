import * as T from 'three'
import { asset } from './craft.js'

// Enamel plaques, painted as part of the world. One shared texture for
// all instances of a route name, shopfront or street sign.
export function plaque(b, text, x, y, z, w, h, angle = 0, style = 'cobalt') {
  const id = ['placard', text, Math.round((10 * w) / h), style].join(':')
  const mat = asset(id, () => {
    const [base, ink, border] = {
      cobalt: ['#173854', '#fff0d6', '#e9dcb6'],
      paper: ['#ffefcc', '#262e37', '#3a2a27'],
      chocolate: ['#4b2324', '#ffdd8f', '#cf955f'],
      green: ['#0d4b44', '#ffdf94', '#e2bb75'],
      red: ['#8c1726', '#fff4cc', '#eee8d7'],
    }[style]
    const c = document.createElement('canvas'),
      s = 128
    const W = (c.width = Math.min(1024, Math.max(96, Math.round((s * w) / h)))),
      H = (c.height = s)
    const g = c.getContext('2d')
    g.fillStyle = base
    g.fillRect(0, 0, W, H)
    g.strokeStyle = border
    g.lineWidth = 4
    g.beginPath()
    g.roundRect(6, 6, W - 12, H - 12, 8)
    g.stroke()
    if (style !== 'paper') {
      g.lineWidth = 1.5
      g.beginPath()
      g.roundRect(13, 13, W - 26, H - 26, 3)
      g.stroke()
    }
    const size = text.length < 3 ? 94 : 84
    g.font = '800 ' + size + 'px Alegreya, Georgia, serif'
    g.fillStyle = ink
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const metric = g.measureText(text)
    const shift = (metric.actualBoundingBoxAscent - metric.actualBoundingBoxDescent) * 0.5
    g.fillText(text, W / 2, H / 2 + shift, W - 39)
    const tex = new T.CanvasTexture(c)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    tex.userData.shared = true
    return new T.MeshStandardMaterial({
      map: tex,
      roughness: 0.394,
      emissiveMap: tex,
      emissive: 0xfff0ce,
      emissiveIntensity: 0.235,
    })
  })
  b.put('paper', 0xffffff, x, y, z, w, h, 1, angle, mat, false)
}
