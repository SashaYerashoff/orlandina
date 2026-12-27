import { server, url, attach, testBrowser } from './browser.mjs'
import { mkdirSync } from 'node:fs'
const root = '.work/game'
mkdirSync(root, { recursive: true })
const close = await server()
const browser = await testBrowser()
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 840 } })
  attach(page)
  await page.goto(url + '/loft.html?fixed' + (process.argv.includes('empty') ? '' : '&full'))
  await page.waitForFunction(() => window.loft, undefined, { timeout: 35000 })
  const views = {
    wall: [],
    wide: [[-0.317, 3.068, 11.86], [0, 2.68, -3.831], 38.5],
    play: [[-0.196, 4.01, 10.748], [-0.118, 1.576, 0.239], 47],
    maz: [[-4.89, 2.61, 1.52], [-7.682, 1.997, -1.481], 36],
    shelf: [
      [-3.551, 3.39, 0.345],
      [-2.958, 2.582, -5.719],
      42,
      1.85,
      { x: -3.619, y: 1.442, z: -3.869, yaw: 3.433 },
    ],
    luggage: [[-3.6, 2.203, 5.689], [-5.883, 0.887, 2.314], 39],
    sky: [[-6.9, 3.79, 0.205], [-9.64, 4.26, -6.491], 45],
    portrait: [[2.81, 1.823, 5.727], [0, 0.77, 2.524], 37, 1.73, { yaw: -2.403 }],
  }
  for (const v of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(views)) {
    if (!(v in views)) continue
    const info = await page.evaluate((a) => window.loft.view(...a), views[v])
    await page.screenshot({ path: root + '/loft-' + v + '.png' })
    console.log(v, ...info)
  }
} finally {
  await browser.close()
  await close()
}
