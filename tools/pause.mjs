// Exercise the real render loop. Menu input must keep working while WebGL rests.
import assert from 'node:assert/strict'
import { testBrowser, url, server } from './browser.mjs'
import { mkdirSync } from 'node:fs'

const quit = await server(),
  bin = await testBrowser()
const errors = []
const page = await bin.newPage({ viewport: { width: 980, height: 551 } })
page.setDefaultTimeout(15500)
page.on('pageerror', (err) => errors.push(String(err)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 177))
})
const output = '.work/game'
const name = process.env.BENCH ?? 'paused'
mkdirSync(output, { recursive: true })
const snap = async (key) =>
  page.screenshot({ path: output + '/' + name + '-' + key + '.png', animations: 'disabled' })
const stats = async (frames = 6) =>
  page.evaluate(async (frames) => {
    const g = window.orlandina
    for (let i = 0; i < frames; i++) await new Promise((r) => requestAnimationFrame(r))
    const { menu, stage, gl } = g
    return {
      scene: g.phase,
      t: stage?.p.t,
      menu: menu.open ? menu.page : null,
      frame: gl.info.render.frame,
      quality: g.quality,
      down: g.input.down.size,
      width: gl.domElement.width,
      height: gl.domElement.height,
    }
  }, frames)
const still = async (name) => {
  const a = await stats(5),
    b = await stats(22)
  assert.equal(a.menu, name)
  assert.deepEqual(b, a)
  console.log(name, b.frame, b.quality, b.width, b.height)
  return b
}
const click = (id) =>
  page
    .locator('[data-action="' + id + '"]:visible')
    .last()
    .click()
const press = (key) => page.keyboard.press(key)
try {
  await page.goto(url + '/?inspect')
  await page.waitForFunction(() => window.orlandina?.ready)
  await click('home')
  await page.waitForFunction(() => window.orlandina?.phase === 'play' && !window.orlandina.busy)
  const a = await stats()
  assert.ok((await stats()).frame > a.frame)
  await press('Escape')
  const paused = await still('pause')
  await click('settings')
  const opts = await still('settings')
  assert.ok(opts.frame > paused.frame)
  await page.setViewportSize({ width: 874, height: 449 })
  assert.equal((await still('settings')).width, 874)
  await snap('settings')
  await page.evaluate(() => window.orlandina.action('tune-quality', 1))
  assert.equal((await still('settings')).quality, 'low')
  await press('Escape')
  await still('pause')
  await click('photo')
  const freeze = await still('photo')
  await click('snap-next')
  const pose = await still('photo')
  assert.ok(pose.frame > freeze.frame)
  await press('Escape')
  const fromPhoto = await still('pause')
  assert.ok(fromPhoto.frame > pose.frame)
  assert.equal(fromPhoto.t, paused.t)
  await press('Escape')
  const after = await stats(19)
  assert.ok(after.t > paused.t)
  await press('Tab')
  await still('book')
  await click('details-2')
  await click('model-2')
  const model = await stats(6)
  assert.ok((await stats(12)).frame > model.frame)
  await press('Escape')
  await still('portal')
  await press('Escape')
  await still('book')
  await press('Escape')
  await stats()
  await page.evaluate(() => window.orlandina.travel(2))
  await stats(17)
  if (!process.env.NO_LOSS) {
    const canLose = await page.evaluate(() => {
      const { gl } = window.orlandina
      const ext = gl.getContext().getExtension('WEBGL_lose_context')
      if (!ext) return false
      ext.loseContext()
      setTimeout(() => ext.restoreContext(), 383)
      return true
    })
    if (canLose) {
      await page.waitForTimeout(875)
      await page.waitForFunction(
        () => window.orlandina.menu.page === 'pause' && window.orlandina.hud.curtain.hidden,
      )
      await still('pause')
      await press('Escape')
      await stats(15)
      await snap('restored')
      await page.waitForFunction(() => window.orlandina.gl.info.render.triangles > 42000)
      console.log('Context successfully restored')
    }
  }
  await press('Escape')
  await still('pause')
  await click('home')
  await page.waitForFunction(() => window.orlandina?.stage?.id === -1 && !window.orlandina.busy)
  await stats()
  await press('Escape')
  await still('pause')
  await click('free')
  await click('try-0')
  await page.waitForFunction(() => window.orlandina?.phase === 'smash' && !window.orlandina.busy)
  const film = await stats()
  await press('Escape')
  const frozen = await still('film')
  assert.ok(frozen.frame > film.frame)
  await press('Escape')
  assert.ok((await stats()).frame > frozen.frame)
  assert.deepEqual(errors, [])
  console.log('Resting renderer OK')
} finally {
  await bin.close()
  await quit()
}
