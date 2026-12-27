import { testBrowser, server, attach, url } from './browser.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = '.work/perf'
mkdirSync(dir, { recursive: true })
const name = process.env.BENCH ?? 'cinema',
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
    ...(await page.evaluate(
      async ({ q, mode }) => {
        const game = window.orlandina
        game.settings.quality = q
        game.resize()
        game.gl.info.autoReset = false
        const gl = game.gl.getContext()
        const info = gl.getExtension('WEBGL_debug_renderer_info')
        const video = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'Unknown GPU'
        const t = performance.now()
        await game.crash('all', mode)
        const startup = performance.now() - t
        const show = game.show
        game.draw(1 / 60)
        const first = performance.now() - t
        return { video, startup, first }
      },
      { q: quality, mode: process.env.WHOLE ? 'finale' : 'free' },
    )),
  }
  console.log(summary.video, 'first', summary.first.toFixed(1))
  const file = dir + '/' + name + '-fall.json'
  const times = []
  for (let interval = 0; interval < 16; interval++) {
    const result = await page.evaluate(
      async ({ steps, ticks, full }) => {
        const game = window.orlandina,
          run = game.show
        const batch = []
        const frame = () => new Promise((r) => requestAnimationFrame(r))
        let prev = await frame()
        for (let i = 0; i < steps; i++) {
          if (run.state === 'end') break
          game.gl.info.reset()
          const s = performance.now()
          const dt = ticks / 120
          run.step(dt, { jump: !full && run.state === 'idle' && run.age > 0.23 })
          const render = performance.now()
          game.draw(dt)
          const end = performance.now()
          const at = await frame()
          const { render: details, memory } = game.gl.info
          batch.push([
            Math.round(run.time * 100),
            run.state,
            Math.round((at - prev) * 100) * 0.01,
            +(render - s).toFixed(2),
            +(end - render).toFixed(2),
            details.calls,
            details.triangles,
            memory.geometries,
            memory.textures,
            +run.fall.toFixed(3),
            run.record.frames.length,
          ])
          prev = at
        }
        return {
          batch,
          finish: run.state === 'end',
          duration: +run.time.toFixed(2),
          error: !!run.record.error,
        }
      },
      { steps: 260, ticks: Number(process.env.TICKS ?? 2), full: !!process.env.WHOLE },
    )
    times.push(...result.batch)
    const span = result.batch.map((o) => o[2])
    console.log(result.duration, times.at(-1)?.[1], times.at(-1)?.[10], 'peak', Math.round(Math.max(...span)))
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
    })
    writeFileSync(file, JSON.stringify({ ...summary, samples: times }))
    assert.equal(result.error, false)
    if (result.finish) break
  }
  console.log(JSON.stringify(summary).slice(0, 610))
  assert.equal(times.at(-1)?.[1], 'end')
} finally {
  await browser.close()
  await close()
}
