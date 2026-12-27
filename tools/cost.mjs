import { testBrowser, server, attach, url } from './browser.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'
const root = '.work/perf'
mkdirSync(root, { recursive: true })
const name = process.env.BENCH ?? 'detail'
const width = Number(process.env.W || 1600),
  height = Number(process.env.H || 900)
const close = await server(),
  browser = await testBrowser()
try {
  const page = await browser.newPage({ viewport: { width, height } })
  attach(page)
  await page.goto(url + '/?fixed&inspect')
  await page.waitForFunction(() => window.orlandina?.ready)
  for (const loc of process.argv.slice(2)) {
    const report = await page.evaluate(
      async ({ loc, quality }) => {
        const game = window.orlandina
        const { spawn } = await import('/src/play/avatar.js')
        const { geometry, finish } = await import('/src/art/craft.js')
        const shape = new Map(
          'block cushion inlay ball berry leaf pole pot coin hoop ring sprig slab paper'
            .split(' ')
            .map((s) => [geometry(s), s]),
        )
        const kind = new Map(
          'paint glaze bronze foil bulb text oak stone velvet snow'.split(' ').map((s) => [finish(s), s]),
        )
        const [w, f = 0] = loc.split('/').map(Number)
        game.settings.quality = quality
        game.resize()
        await game.travel(w)
        const stage = game.stage,
          player = stage.p
        if (f) spawn(player, stage.level.route[f])
        const gl = game.gl,
          view = game.view
        gl.info.autoReset = false
        game.step(1 / 60)
        game.draw(1 / 60)
        const groups = new Map()
        const mark = (node, key) => node?.traverse((o) => groups.set(o, key))
        for (const tile of view.world ?? []) {
          const name = tile.f.kind + '-' + tile.f.index
          mark(tile.node, name)
          mark(tile.scenery, name + '-wall')
        }
        for (const tile of view.skyline ?? []) mark(tile.node, 'city-' + tile.index)
        mark(game.cat.root, 'cat')
        for (const actor of view.company?.cast ?? []) mark(actor.root, 'actor')
        const stats = {}
        const record = (obj, pass) => {
          const g = obj.geometry,
            m = obj.material
          const n = (g.index?.count ?? g.attributes.position?.count ?? 0) / 3
          const instances = obj.isInstancedMesh ? obj.count : 1
          function tally(group, k) {
            const bucket = (stats[group] ??= {})
            const o = (bucket[k] ??= { calls: 0, tris: 0, instances: 0 })
            o.calls++
            o.tris += Math.round(n * instances)
            o.instances += instances
          }
          const data = groups.get(obj) ?? 'other'
          tally('zone', data)
          tally('kind', data.split('-')[0])
          tally('type', obj.isInstancedMesh ? 'instanced' : obj.type)
          tally('material', kind.get(m) ?? m.name + '#' + m.id)
          tally('shape', shape.get(g) ?? (g.name || g.type) + ' #' + g.id + ' ' + Math.round(n))
          tally('pass', pass)
        }
        view.scene.traverse((obj) => {
          if (!obj.geometry || !obj.material || obj.isSprite) return
          const old = obj.onBeforeRender
          obj.onBeforeRender = function (...a) {
            record(obj, a[2] === game.follow.camera ? 'main' : 'reflection')
            return old.apply(this, a)
          }
          const prev = obj.onBeforeShadow
          obj.onBeforeShadow = function (...a) {
            record(obj, 'shadow')
            return prev.apply(this, a)
          }
        })
        gl.info.reset()
        game.draw(1 / 60)
        stats.total = { calls: gl.info.render.calls, tris: gl.info.render.triangles }
        for (const [k, v] of Object.entries(stats)) {
          if (k !== 'total')
            stats[k] = Object.fromEntries(Object.entries(v).sort((a, b) => b[1].tris - a[1].tris))
        }
        return stats
      },
      { loc, quality: process.env.Q ?? 'high' },
    )
    console.log(loc, report.total)
    for (const k of ['pass', 'type', 'kind', 'shape'])
      console.log(
        k,
        Object.entries(report[k])
          .slice(0, 12)
          .map(([name, { calls, tris }]) => name + ' ' + calls + '/' + Math.round(tris * 0.001) + 'k')
          .join('   '),
      )
    writeFileSync(
      root + '/' + name + '-cost-' + loc.replace('/', '_') + '.json',
      JSON.stringify(report, null, 2),
    )
  }
} finally {
  await browser.close()
  await close()
}
