import { server, url, attach, testBrowser } from './browser.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const close = await server(),
  browser = await testBrowser()
const dir = '.work/studio'
mkdirSync(dir, { recursive: true })
const shot = process.env.MOVIE || 'clamber'
try {
  const width = Number(process.env.W || 624),
    height = Number(process.env.H || 402)
  const page = await browser.newPage({ viewport: { width, height } })
  attach(page)
  await page.goto(url + '/studio.html?fixed')
  await page.waitForFunction(() => window.studio)
  await page.evaluate(
    async ({ side, double }) => {
      const { cam, gl, cat, frame, view, stage } = window.studio
      const { movePlayer, createPlayer, posePlayer } = await import('/src/play/avatar.js')
      const T = await import('/tools/labThree.js')
      for (const o of stage.children) if (o.isMesh) o.visible = false
      const f = { x: 0, y: 0, z: -3, w: 8, d: 6, dx: 0, dy: 0, dz: 0, tags: [], index: 0 }
      const floor = new T.Mesh(new T.BoxGeometry(8, 3, 6), new T.MeshStandardMaterial({ color: 0x206372 }))
      floor.position.set(0, -1.5, -3)
      floor.receiveShadow = true
      stage.add(floor)
      const trim = new T.Mesh(
        new T.BoxGeometry(8, 0.035, 0.02),
        new T.MeshStandardMaterial({ color: 0xd9a944, metalness: 0.4 }),
      )
      trim.position.set(0, -0.071, 0.003)
      stage.add(trim)
      const p = createPlayer(f),
        level = { surfaces: [f], bounds: { minX: -64, maxX: 64, minZ: -64, maxZ: 64 }, catScale: 0.605 }
      Object.assign(p, {
        z: 0.34,
        y: -0.535,
        vy: -3.67,
        vz: -4.41,
        airAmount: 1,
        moveAmount: 5.511,
        floor: null,
        yaw: 0,
        phase: 0.81,
      })
      cat.root.scale.setScalar(level.catScale)
      frame({})
      window.capture = (until) => {
        while (window.frameNo <= until) {
          window.frameNo++
          movePlayer(p, level, { z: -1 }, 1 / 120)
        }
        posePlayer(p, cat)
        view(side, 4.28, 0.431, 0.071, 0.025)
        gl.render(stage, cam)
        return gl.domElement.toDataURL('image/png').split(',')[1]
      }
      window.frameNo = 0
    },
    { side: Number(process.env.SIDE || 87), double: Number(process.env.DOUBLE || -500) },
  )
  const list =
    process.argv.length > 2
      ? process.argv.slice(2).map(Number)
      : [3, 8, 14, 21, 26, 31, 37, 43, 47, 51, 57, 65]
  for (const [i, n] of list.entries()) {
    const data = await page.evaluate((n) => window.capture(n), n)
    writeFileSync(dir + '/' + shot + '-' + i + '.png', Buffer.from(data, 'base64'))
  }
  const cmd = [
    '-v',
    'error',
    '-y',
    '-i',
    dir + '/' + shot + '-%d.png',
    '-vf',
    'scale=404:-1,tile=3x' + Math.ceil(list.length / 3),
    '-frames:v',
    '1',
    dir + '/' + shot + '.png',
  ]
  execFileSync('ffmpeg', cmd)
} finally {
  await browser.close()
  await close()
}
