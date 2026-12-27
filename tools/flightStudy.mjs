import { server, url, attach, testBrowser } from './browser.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const close = await server(),
  browser = await testBrowser()
const dir = '.work/studio'
mkdirSync(dir, { recursive: true })
const shot = process.env.MOVIE || 'spring'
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
      const f = { x: 0, y: 0, z: 0, w: 8, d: 64, dx: 0, dy: 0, dz: 0, tags: [], index: 0 }
      const p = createPlayer(f),
        level = { surfaces: [f], bounds: { minX: -64, maxX: 64, minZ: -64, maxZ: 64 }, catScale: 0.605 }
      frame({})
      window.capture = (until) => {
        while (window.frameNo <= until) {
          const i = window.frameNo++
          movePlayer(p, level, { jump: !i || i === double, z: -1 }, 1 / 120)
        }
        posePlayer(p, cat)
        view(side, 6.42, 1.173, 0.015, 0.384)
        cat.root.position.set(0, 0, 0)
        gl.render(stage, cam)
        return gl.domElement.toDataURL('image/png').split(',')[1]
      }
      window.frameNo = -54
    },
    { side: Number(process.env.SIDE || 87), double: Number(process.env.DOUBLE || -500) },
  )
  const list =
    process.argv.length > 2
      ? process.argv.slice(2).map(Number)
      : [0, 10, 20, 30, 40, 52, 61, 73, 81, 84, 89, 95]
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
