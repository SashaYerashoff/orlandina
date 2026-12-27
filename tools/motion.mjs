import { testBrowser, server, attach, url } from './browser.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = '.work/perf'
mkdirSync(dir, { recursive: true })
const name = process.env.BENCH ?? 'walk',
  quality = process.env.Q ?? 'high'
const width = Number(process.env.W || 1600),
  height = Number(process.env.H || 900)
const close = await server(),
  browser = await testBrowser()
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
  }
  console.log(summary.video)
  const id = Number(process.argv[2] ?? 0),
    file = dir + '/' + name + '-' + id + '.json'
  await page.evaluate(
    async ({ id, fast }) => {
      const game = window.orlandina
      const { Collector } = await import('/tools/collect.mjs')
      const { Pilot } = await import('/tools/traverse.mjs')
      await game.travel(id, true)
      const run = (window.testJourney = game.stage)
      const pilot = new (fast ? Pilot : Collector)(run)
      game.input.player = () => pilot.getInput()
      game.draw(1 / 60)
    },
    { id, fast: !!process.env.FAST },
  )
  const times = []
  for (let interval = 0; interval < 26; interval++) {
    const result = await page.evaluate(
      async ({ steps, ticks, budget }) => {
        const game = window.orlandina,
          run = window.testJourney
        const batch = []
        const frame = () => new Promise((r) => requestAnimationFrame(r))
        let prev = await frame()
        for (let i = 0; i < steps; i++) {
          if (run.ended || run.time > budget) break
          game.gl.info.reset()
          const s = performance.now()
          const dt = ticks / 120
          game.step(dt)
          const render = performance.now()
          if (!run.ended) game.draw(dt)
          const end = performance.now()
          const at = await frame()
          const { render: details, memory } = game.gl.info
          batch.push([
            Math.round(run.time * 100),
            run.p.lastGround.index,
            Math.round((at - prev) * 100) * 0.01,
            +(render - s).toFixed(2),
            +(end - render).toFixed(2),
            details.calls,
            details.triangles,
            memory.geometries,
            memory.textures,
          ])
          prev = at
        }
        return {
          batch,
          finish: run.ended || run.time >= budget,
          total: game.profile.total,
          duration: +run.time.toFixed(2),
          falls: game.profile.data.stats.falls,
        }
      },
      { steps: 298, ticks: Number(process.env.TICKS ?? 2), budget: Number(process.env.SECONDS ?? 124) },
    )
    times.push(...result.batch)
    const span = result.batch.map((o) => o[2])
    console.log(result.duration, times.at(-1)?.[1], result.total, 'peak', Math.round(Math.max(...span)))
    const avg = (arr) => arr.reduce((s, v) => s + v, 0) / arr.length
    const column = (i) =>
      times
        .slice(4)
        .map((o) => o[i])
        .sort((a, b) => a - b)
    const report = (i) => {
      const a = column(i)
      return [0, 0.5, 0.95, 0.99, 1].map((n) => a[Math.floor(n * (a.length - 1))])
    }
    const stalls = times
      .slice(4)
      .filter((t) => t[2] > 24)
      .sort((a, b) => b[2] - a[2])
    Object.assign(summary, {
      fps: +(1000 / avg(column(2))).toFixed(2),
      samples: times.length,
      cadence: report(2),
      sim: report(3),
      submit: report(4),
      calls: report(5),
      triangles: report(6),
      long: stalls.length,
      slow: stalls.slice(0, 12),
      id,
      total: result.total,
      falls: result.falls,
    })
    writeFileSync(file, JSON.stringify({ ...summary, times }))
    if (result.finish) break
  }
  console.log(JSON.stringify(summary))
  assert.ok(times.length > 20)
} finally {
  await browser.close()
  await close()
}
