import { testBrowser, server, attach, url } from './browser.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'
const root = '.work/perf'
mkdirSync(root, { recursive: true })
const name = process.env.BENCH ?? 'test',
  quality = process.env.Q ?? 'high'
const width = Number(process.env.W || 1600),
  height = Number(process.env.H || 900)
const close = await server(),
  browser = await testBrowser()
const scenes = process.argv.slice(2)
try {
  const page = await browser.newPage({ viewport: { width, height } })
  attach(page)
  await page.goto(url + '/?fixed&inspect')
  await page.waitForFunction(() => window.orlandina?.ready)
  const summary = {
    width,
    height,
    name,
    quality,
    video: await page.evaluate((q) => {
      const game = window.orlandina
      game.settings.quality = q
      game.resize()
      game.gl.info.autoReset = false
      const gl = game.gl.getContext()
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'Unknown GPU'
    }, quality),
    scenes: {},
  }
  console.log(summary.video)
  for (const loc of scenes.length ? scenes : ['-1', '0', '0/16', '1/12', '2', '2/5', '3/13']) {
    const record = await page.evaluate(
      async ({ loc, duration }) => {
        const game = window.orlandina
        const { spawn } = await import('/src/play/avatar.js')
        const [w, f = 0] = loc.split('/').map(Number)
        const now = () => performance.now()
        const frame = () => new Promise((r) => requestAnimationFrame(r))
        const start = now()
        await game.travel(w)
        const stage = game.stage,
          player = stage.p
        if (f) spawn(player, stage.level.route[f])
        const init = now() - start
        const gl = game.gl
        const draw = [],
          times = [],
          calls = [],
          areas = []
        const begin = now()
        let last = await frame(),
          first = 0
        for (let i = 0; i < duration + 20; i++) {
          const s = now()
          player.lean = 0.6 * Math.sin((i / duration) * 3.141)
          player.viewer = 0.57 * player.lean
          player.phase += 0.034
          gl.info.reset()
          game.step(1 / 60)
          game.draw(1 / 60)
          const submit = now() - s
          const at = await frame()
          if (!i) first = now() - begin
          if (i >= 20) {
            draw.push(submit)
            calls.push(gl.info.render.calls)
            areas.push(gl.info.render.triangles)
            times.push(at - last)
          }
          last = at
        }
        function quantile(arr, p) {
          return arr.slice().sort((a, b) => a - b)[Math.floor((arr.length - 1) * p)]
        }
        const average = (arr) => arr.reduce((a, b) => a + b) / arr.length
        const fix = (n) => +n.toFixed(2)
        return {
          fps: fix(1000 / average(times)),
          p50: fix(quantile(times, 0.5)),
          p95: fix(quantile(times, 0.95)),
          worst: fix(Math.max(...times)),
          jsMedian: fix(quantile(draw, 0.5)),
          js95: fix(quantile(draw, 0.95)),
          calls: Math.round(average(calls)),
          triangles: Math.round(average(areas)),
          init: fix(init),
          first: fix(first),
          ...gl.info.memory,
          programs: gl.info.programs.length,
        }
      },
      { loc, duration: Number(process.env.N ?? 66) },
    )
    summary.scenes[loc] = record
    console.log(loc, JSON.stringify(record))
    if (process.env.SHOTS)
      await page.screenshot({ path: root + '/' + name + '-' + loc.replace('/', '_') + '.png' })
    writeFileSync(root + '/' + name + '.json', JSON.stringify(summary, null, 2))
  }
} finally {
  await browser.close()
  await close()
}
