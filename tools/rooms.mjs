// Count live WebGL resources before and after repeated visits to each room.
// A retained GL name is detectable even if the JS wrapper was collected.
import assert from 'node:assert/strict'
import { testBrowser, url, server } from './browser.mjs'
const close = await server(),
  browser = await testBrowser()
const page = await browser.newPage({ viewport: { width: 938, height: 546 } })
const errors = []
page.on('pageerror', (err) => errors.push(String(err)))
page.on('console', (m) => {
  if (m.type() === 'error') {
    console.error(m.text().slice(0, 1800))
    errors.push(m.text().slice(0, 177))
  }
})
const client = await page.context().newCDPSession(page)
const run = async (id) =>
  page.evaluate(async (id) => {
    const g = window.orlandina
    const start = performance.now()
    if (id === 'cover') {
      g.createCover()
      g.resize()
    } else if (id === 'drop') await g.crash('all', 'free')
    else if (id === 'album') {
      g.open('book')
      for (let s = 0; s < 4; s++) {
        g.action('model-' + s)
        g.draw(0.114)
        g.back()
      }
      g.back()
      g.open('photo')
      g.draw(0.035)
      g.back()
    } else await g.travel(Number(id))
    g.step(1 / 60)
    g.draw(1 / 60)
    if (g.stage?.id >= 0 && g.stage.level.route) {
      const { p, level } = g.stage
      for (let k = 4; k < level.route.length; k += 5) {
        const f = level.route[k]
        Object.assign(p, { x: f.x, z: f.z, y: f.y, floor: f })
        g.follow.reset()
        g.draw(1 / 60)
      }
    }
    const { memory, programs } = g.gl.info
    return [
      id,
      memory.geometries,
      memory.textures,
      programs.length,
      ...Object.values(window.glCounts),
      Math.round(performance.now() - start),
    ]
  }, id)
try {
  await page.addInitScript(() => {
    window.glCounts = {}
    const api = WebGL2RenderingContext.prototype
    for (const key of [
      'Buffer',
      'Texture',
      'Framebuffer',
      'Renderbuffer',
      'VertexArray',
      'Program',
      'Shader',
    ]) {
      const make = 'create' + key,
        release = 'delete' + key,
        create = api[make],
        remove = api[release]
      window.glCounts[key] = 0
      const live = new WeakSet()
      api[make] = function (...args) {
        const value = create.apply(this, args)
        if (value) {
          window.glCounts[key]++
          live.add(value)
        }
        return value
      }
      api[release] = function (value) {
        if (live.delete(value)) window.glCounts[key]--
        return remove.call(this, value)
      }
    }
  })
  await page.goto(url + '/?fixed&inspect')
  await page.waitForFunction(() => window.orlandina?.ready)
  const rooms = process.argv.slice(2)
  if (!rooms.length) rooms.push('-1', 'album', '0', '1', '2', '3', 'drop', 'cover')
  const series = []
  console.log('Round\tRoom\tGeo\tTex\tProg\tBuf\tGLTex\tFbuf\tRbuf\tVAO\tGLProg\tShader\tms\tJS MiB\tRAM MiB')
  for (let cycle = 0; cycle < Number(process.env.LOOPS ?? 3); cycle++) {
    const round = []
    for (const id of rooms) {
      const data = await run(id)
      if (process.env.GC || id === rooms.at(-1)) await client.send('HeapProfiler.collectGarbage')
      const { usedSize, backingStorageSize } = await client.send('Runtime.getHeapUsage')
      console.log(
        [cycle, ...data, (usedSize / 1048576).toFixed(1), Math.round(backingStorageSize / 1048576)].join(
          '\t',
        ),
      )
      round.push(data.slice(0, -1))
    }
    series.push(round)
  }
  assert.deepEqual(errors, [])
  if (series.length > 1) {
    assert.deepEqual(series.at(-1), series.at(-2))
    console.log('Resources stable')
  }
} finally {
  await browser.close()
  await close()
}
