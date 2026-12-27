// Offline reference poses for skin_detail.py. Evaluate the live leg
// solver here so the folds also follow changes to the skeleton.
import { BufferGeometry } from 'three'
import { CatRig } from '../src/cat/rig.js'
import { sleeping, nested, washing } from '../src/cat/acting.js'

const cat = new CatRig(new BufferGeometry())
const t = 0.94
for (const pose of [sleeping, nested, washing]) {
  cat.pose({ t, ...pose(1, t, 1) })
  cat.root.updateMatrixWorld(true)
  cat.skeleton.update()
  process.stdout.write(Buffer.from(new Uint8Array(cat.skeleton.boneMatrices.buffer)))
}
