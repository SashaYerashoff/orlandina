import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { testBrowser, server, url } from './browser.mjs'
const file = process.argv.includes('--file')
const target = file ? new URL('../release/Orlandina.html', import.meta.url).href : url
const close = file ? async () => {} : await server()
const bin = await testBrowser()
const page = await bin.newPage({
  viewport: { width: 1184, height: 666 },
  acceptDownloads: true,
  offline: file,
})
const output = '.work/game'
const name = file ? 'snapP' : 'snapD'
mkdirSync(output, { recursive: true })
const errors = []
page.setDefaultTimeout(17400)
page.on('pageerror', (err) => errors.push(String(err)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 177))
})
const snap = async (key) => {
  await page.screenshot({ path: output + '/' + name + '-' + key + '.png', animations: 'disabled' })
  console.log(name, key)
}
const choose = (s) => 'button[data-action="' + s + '"]:visible'
const click = async (cmd) => {
  await page.locator(choose(cmd)).last().click()
  await page.waitForSelector('.curtain', { state: 'hidden' })
}
const key = (k) => page.keyboard.press(k)
const download = async (label, device = false) => {
  const [item] = await Promise.all([page.waitForEvent('download'), device ? click('snap-save') : key('f')])
  const path = output + '/' + name + '-' + label + '.png'
  assert.match(item.suggestedFilename(), /^Orlandina-.*\.png$/)
  await item.saveAs(path)
  const png = readFileSync(path)
  assert.ok(png.length > 120000)
  const [w, h] = [16, 20].map((i) => png.readUInt32BE(i))
  const view = page.viewportSize()
  assert.ok(Math.abs(w / h - view.width / view.height) < 0.004)
  assert.ok(Math.max(w, h) >= 1920)
  console.log(label, w, h, png.length)
  return png
}
const world = () =>
  page.evaluate(() => {
    const g = window.orlandina
    if (!g) return localStorage.getItem('orlandina:collection:v1')
    return JSON.stringify([
      g.stage.p.t,
      g.stage.time,
      g.stage.p.x,
      g.stage.p.y,
      g.stage.p.z,
      g.stage.p.vy,
      g.stage.id,
      g.cat.legs.map((l) => [l.solution.flexion, ...l.joints.map((j) => j.center.toArray())]),
      g.follow.camera.position,
      g.follow.camera.quaternion,
      g.follow.focus,
      g.profile.data,
    ])
  })
async function readyPhoto() {
  await page.waitForSelector('.viewfinder')
}
try {
  await page.goto(target, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.cover .actions')
  await click('home')
  await page.waitForSelector('.display')
  await key('p')
  await readyPhoto()
  const frozen = await world()
  await key('PageDown')
  await page.waitForFunction(() => document.querySelector('.subject')?.textContent === 'Орландина')
  await snap('body')
  const first = await download('cat')
  await key('PageDown')
  await page.waitForFunction(() => document.querySelector('.subject')?.textContent === 'Портрет')
  await key('q')
  await page.waitForSelector('.viewfinder.post')
  const second = await download('postcard', true)
  assert.ok(!first.equals(second))
  await click('snap-next')
  await snap('mood')
  await download('maz')
  assert.equal(await world(), frozen)
  await page.mouse.move(531, 267)
  await page.mouse.down()
  await page.mouse.move(672, 351, { steps: 10 })
  await page.mouse.up()
  await page.mouse.wheel(0, -85)
  await key('c')
  await page.waitForFunction(() => document.querySelector('.subject')?.textContent === 'Момент')
  await page.waitForSelector('.viewfinder.clear')
  await snap('empty')
  await page.mouse.move(601, 311)
  await page.waitForSelector('.viewfinder:not(.clear)')
  assert.equal(await world(), frozen)
  await key('p')
  await page.waitForSelector('.viewfinder', { state: 'hidden' })
  await page.waitForSelector('.display')
  await key('Escape')
  await click('photo')
  await readyPhoto()
  await key('Escape')
  await page.waitForSelector(choose('resume'))
  await click('resume')
  if (!file) {
    for (const [id, index, phase] of [
      [0, 2, 47],
      [1, 17, 50],
      [2, 4, 36],
      [3, 12, 39],
    ]) {
      await page.evaluate(
        async ({ id, index, phase }) => {
          const g = window.orlandina
          const { spawn } = await import('/src/play/avatar.js')
          await g.travel(id, true)
          const { stage } = g,
            f = stage.level.route[index]
          spawn(stage.p, f)
          stage.p.z += 1.817
          for (let j = 0; j < phase; j++) stage.step(1 / 120, { jump: j === 0, z: -1 })
          g.follow.reset()
          g.draw(0.01)
          g.action('photo')
        },
        { id, index, phase },
      )
      const still = await world()
      await click('snap-next')
      await click('snap-card')
      await download('location' + id)
      assert.equal(await world(), still)
      await key('Escape')
      await page.waitForSelector('.viewfinder', { state: 'hidden' })
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await key('p')
  await readyPhoto()
  await click('snap-next')
  await click('snap-card')
  await snap('phone')
  await download('tall', true)
  await page.setViewportSize({ width: 844, height: 390 })
  await snap('landscape')
  await key('Escape')
  await page.waitForSelector('.viewfinder', { state: 'hidden' })
  assert.deepEqual(errors, [])
  console.log('Round trip and saved PNGs OK')
} finally {
  if (errors.length) console.error(errors)
  await bin.close()
  await close()
}
