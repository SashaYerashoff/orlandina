import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { asset, TAU, turned } from './craft.js'
import { sculpture } from './sculpture.js'
const { sin, cos, PI } = Math
const glint = 0xffe399,
  gold = 0xf0ac34,
  copper = 0xac5417

export function gear(teeth) {
  return asset('gear/' + teeth, () => {
    const r = teeth * 0.0119
    const outside = r + 0.014,
      inside = r - 0.016
    const gear = new T.Shape()
    const side = TAU / teeth
    const polar = (t, r) => [sin(t * side) * r, cos(t * side) * r]
    gear.moveTo(...polar(-0.5, inside))
    for (let j = 0; j < teeth; j++) {
      gear.lineTo(...polar(j - 0.296, inside))
      gear.lineTo(...polar(j - 0.191, outside))
      gear.lineTo(...polar(j + 0.191, outside))
      gear.lineTo(...polar(j + 0.296, inside))
      gear.lineTo(...polar(j + 0.5, inside))
    }
    gear.closePath()
    if (teeth > 8) {
      for (let j = 0; j < 5; j++) {
        const a = (j * TAU) / 5
        const hole = new T.Path()
        hole.absarc(sin(a) * r * 0.517, cos(a) * r * 0.517, 0.167 * r, 0, TAU, false)
        gear.holes.push(hole)
      }
    }
    const s = sculpture()
    const blank = new T.ExtrudeGeometry(gear, {
      steps: 1,
      depth: 0.031,
      curveSegments: 5,
      bevelSegments: 1,
      bevelSize: 0.0039,
      bevelThickness: 0.004,
    })
    s.coat(mergeVertices(blank), gold)
    blank.dispose()
    const edge = new T.TorusGeometry(r * 0.812, 0.006, 5, 26)
    s.coat(edge.translate(0, 0, 0.033), glint)
    s.coat(
      turned(
        [
          [0, -0.017],
          [r * 0.332, -0.017],
          [r * 0.347, 0.046],
          [r * 0.294, 0.06],
          [0, 0.06],
        ],
        15,
      ).rotateX(PI / 2),
      copper,
    )
    s.coat(
      turned(
        [
          [0, 0.057],
          [r * 0.239, 0.057],
          [r * 0.233, 0.069],
          [r * 0.18, 0.079],
          [0, 0.078],
        ],
        13,
      ).rotateX(PI / 2),
      0xffbd4a,
    )
    s.coat(new T.BoxGeometry(r * 0.257, 0.009, 0.006).translate(0, 0, 0.079), 0x6a2c25)
    return s.combine()
  })
}
