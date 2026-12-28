import { attach, testBrowser, url, server } from './browser.mjs'
import { mkdirSync } from 'node:fs'
const root = '.work/studio'
mkdirSync(root, { recursive: true })
const close = await server()
const browser = await testBrowser()
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 820 } })
  attach(page)
  await page.goto(url + '/studio.html?fixed')
  await page.waitForFunction(() => window.studio, undefined, { timeout: 10000 })
  const act = (acting, args, view, t = 1.04) => [view, { acting, args, look: 0, t }]
  const views = {
    doze: act('sleeping', [1, 1.04], [41, 5.08, 0.61, 0.201, -0.311]),
    dozeSide: act('sleeping', [1, 1.04], [90, 5.84, 0.77, 0.03, -0.21]),
    dozeFace: act('sleeping', [1, 1.04], [9, 4.17, 0.77, 0.217, -0.364]),
    dozeTop: act('sleeping', [1, 1.72], [101, 6.12, 0.42, 1.38, -0.24], 1.72),
    groom: act('washing', [1, 1.04, 1], [37, 5.404, 1.03, 0.044, -0.1]),
    groomSide: act('washing', [1, 1.04, 1], [90, 5.794, 0.934, 0.04, -0.146]),
    groomFace: act('washing', [1, 1.04, 0], [1, 4.641, 0.846, 0.22, -0.244]),
    shiver: act('cold', [1.04, 1], [51, 5.979, 0.994, 0.186, 0.05]),
    spit: act('offended', [1.04, 1], [44, 6.039, 0.966, 0.072, 0.054]),
    stretch: act('stretching', [1, 1.04], [77, 6.374, 1.1, 0.131, -0.029]),
    chase: act('tailHunt', [14.4, 1], [96, 5.724, 0.971, 0.161, -0.003]),

    maz: [[39, 5.48, 1.04, 0.18, 0], { maz: true, look: -0.48, t: 1.41 }],
    silk: [[39, 5.48, 1.04, 0.18, 0], { maz: true, look: -0.48, t: 1.41 }],
    mazWalk: [[61, 6.42, 1.08, 0.14, 0.12], { mazMove: true, speed: 2.33, phase: 0.2, t: 1.04, look: -0.56 }],
    silkWalk: [
      [61, 6.42, 1.08, 0.14, 0.12],
      { mazMove: true, speed: 2.33, phase: 0.2, t: 1.04, look: -0.56 },
    ],
    mazBack: [
      [146, 6.38, 1.07, 0.21, 0.091],
      { mazMove: true, speed: 2.17, phase: 0.456, t: 1.864, look: 0.231 },
    ],
    mazHead: [[15, 2.77, 1.65, 0.018, -0.22], { maz: true, look: -0.185, t: 2 }],
    silkHead: [[15, 2.77, 1.65, 0.018, -0.22], { maz: true, look: -0.185, t: 2 }],
    side: [[90, 6.46, 1.2, 0.02, 0.17], { look: 0.16, t: 1.9 }],
    full: [[44, 6.16, 1.18, 0.14, 0.08], { look: -0.42, t: 0.65 }],
    front: [[0, 6.02, 1.17, 0.02, 0], { look: 0 }],
    back: [[177, 5.9, 0.94, 0.33, -0.1], { look: 0.02 }],
    head: [[13, 3.08, 1.841, 0.13, -0.787], { look: 0.03, alert: 0.3, t: 1.8 }],
    walk: [[89, 5.7, 0.98, 0.08, 0.23], { look: 0.12, t: 2.12, phase: 0.83, speed: 2.5 }],
    jump: [[72, 6.1, 1.126, 0.04, 0.05], { air: 1, vY: 6, t: 1.2, look: 0.01, alert: 0.82 }],
    swat: [[59, 6.11, 1.05, 0.15, 0], { paw: 1, swing: 1, look: -0.27, t: 1 }],
    cheer: [[29, 3.5, 1.61, 0.1, -0.75], { alert: 1, look: -0.38, t: 0.3, call: 0.98 }],
    grin: [
      [13, 3.05, 1.73, 0.09, -0.787],
      { alert: 0.17, look: -0.35, t: 0.78, pleasure: 0.94, blink: 1, curl: 0.34 },
    ],
    yowl: [
      [23, 2.77, 1.698, 0.04, -0.77],
      { alert: -0.142, earBack: 0.837, look: -0.213, t: 1.482, call: 0.81, hiss: 1 },
    ],
    profile: [[90, 2.77, 1.58, 0.025, -0.787], { alert: 0.56, look: 0.029, t: 1.04, call: 1, hiss: 1 }],
    lips: [[56, 2.64, 1.67, 0.031, -0.724], { alert: 0.55, look: -0.214, t: 1.07, call: 0.888, hiss: 1 }],
    yawn: [
      [22, 3.55, 1.693, 0.211, -0.789],
      { alert: 1, look: -0.377, t: 1.88, call: 1, blink: 0.98, hiss: 0.58, pitch: 0.27 },
    ],
  }
  for (const outfit of [
    'sweater',
    'hat',
    'festive',
    'blanket',
    'towel',
    'panama',
    'cosmic',
    'sailor',
    'sun',
  ]) {
    views[outfit] = [[58, 6.17, 1.121, 0.167, 0.07], { outfit, t: 1.04, look: -0.56 }]
    views[outfit + 'Run'] = [
      [101, 5.51, 1.043, 0.18, 0.146],
      { outfit, t: 1.97, phase: 0.831, speed: 5.48, look: 0.123 },
    ]
    views[outfit + 'Back'] = [
      [142, 5.631, 1.086, 0.375, 0.026],
      { outfit, t: 1.73, phase: 0.4, speed: 1.337, look: 0.557 },
    ]
  }
  const names = process.argv.slice(2)
  for (const name of names.length ? names : Object.keys(views)) {
    const meta = name.startsWith('sets')
      ? await page.evaluate((name) => window.studio.showSets(...name.split('-').slice(1).map(Number)), name)
      : await page.evaluate(([v, q]) => {
          window.studio.view(...v)
          return window.studio.frame(q)
        }, views[name])
    console.log(name, ...meta)
    await page.screenshot({ path: root + '/' + name + '.png' })
  }
} finally {
  await browser.close()
  await close()
}
