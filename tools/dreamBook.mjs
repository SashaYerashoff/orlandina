// Exercise the actual loft prompt, the dream collection, a paper jump,
// the rendered course, album persistence and the journey home.
import { testBrowser, url, server } from './browser.mjs'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'

const quit = await server(),
  browser = await testBrowser()
const dir = '.work/expedition/screens'
mkdirSync(dir, { recursive: true })
const page = await browser.newPage({ viewport: { width: 1080, height: 632 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 320))
})
const snap = (name) =>
  page.screenshot({ path: dir + '/dream-' + name + '.jpg', quality: 94, animations: 'disabled' })
const press = async (key) => {
  await page.keyboard.down(key)
  await page.evaluate(() => window.orlandina.step(1 / 60))
  await page.keyboard.up(key)
}
const ready = () => page.waitForFunction(() => window.orlandina?.ready && !window.orlandina.busy)
const enter = async () => {
  await page.locator('.volume').first().click()
  await ready()
  await page.evaluate(() => {
    const g = window.orlandina
    if (!g.stage?.dream) throw Error('Travel failed: ' + document.body.innerText)
    g.step(1 / 60)
    g.draw(1 / 60)
  })
}
try {
  await page.goto(url + '/?fixed&inspect')
  await ready()
  await page.evaluate(async () => {
    const g = window.orlandina
    await g.travel(-1)
    g.stage.p.x = -2.467
    g.stage.p.z = 1.538
    g.step(1 / 60)
    g.draw(1 / 60)
    if (g.stage.prompt?.m.type !== 'nightBook') throw Error('unreachable book')
  })
  await snap('loft')
  await press('e')
  assert.equal(await page.locator('.volume').count(), 8)
  await snap('shelf')
  await enter()
  await snap('start')
  await press('Space')
  await page.evaluate(() => {
    const g = window.orlandina
    for (let j = 0; j < 20; j++) g.step(1 / 60)
  })
  await press('e')
  const book = await page.evaluate(() => {
    const g = window.orlandina
    g.follow.reset()
    g.draw(1 / 30)
    return g.stage.p.floor?.kind
  })
  assert.equal(book, 'sheet')
  await snap('paper')
  await press('Escape')
  const before = await page.evaluate(() => window.orlandina.stage.ticks)
  await page.evaluate(() => window.orlandina.step(0.1))
  assert.equal(await page.evaluate(() => window.orlandina.stage.ticks), before)
  await page.locator('[data-action^="night-"]').first().click()
  await ready()
  const day = await page.evaluate(async () => {
    const g = window.orlandina,
      s = g.stage
    const { dreamPilot } = await import('/tools/night.mjs')
    const get = dreamPilot(s)
    if (s.ticks || s.running) throw Error('Clock did not reset')
    window.readPages = (limit) => {
      for (let j = 0; j < 11500 && !s.done && s.p.lastFloor !== limit; j++) {
        s.step(1 / 120, get())
        if (j % 180 === 0) g.draw(1 / 30)
      }
      g.follow.reset()
      g.draw(1 / 30)
      return [s.done, s.mask, s.falls, g.menu.page, g.profile.data.lives]
    }
    return s.day
  })
  const fork = await page.evaluate(() => window.readPages(100))
  assert.equal(fork[0], false)
  await snap('fork')
  const result = await page.evaluate(() => window.readPages(-100))
  assert.deepEqual(result, [true, 15, 0, 'dreamDone', 9])
  await snap('last')
  await page.locator('[data-action="library"]').click()
  assert.equal(await page.locator('.volume.read').count(), 1)
  await page.setViewportSize({ width: 390, height: 844 })
  await snap('phone')
  await page.locator('.volume').nth(1).click()
  await ready()
  assert.equal(await page.evaluate(() => window.orlandina.stage.day), day - 1)
  await page.evaluate(() => {
    const g = window.orlandina
    g.resize()
    g.draw(1 / 30)
  })
  await snap('tall')
  await press('Escape')
  await page.locator('[data-action="home"]').click()
  await ready()
  assert.equal(await page.evaluate(() => window.orlandina.stage.id), -1)
  await page.reload()
  await ready()
  assert.deepEqual(await page.evaluate(() => window.orlandina.profile.data.library.log[0].slice(0, 2)), [
    day,
    15,
  ])
  assert.deepEqual(errors, [])
  console.log('Library, extra paper step, pause, branching word route, another day, return and reload OK')
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
  await quit()
}
