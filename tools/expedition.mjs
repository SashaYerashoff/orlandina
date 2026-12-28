// End-to-end visits in an isolated browser profile. These pilots supply
// movements at physics tick rate. Only the initial approach is positioned.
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
  page.screenshot({ path: dir + '/' + name + '.jpg', quality: 92, animations: 'disabled' })
try {
  await page.goto(url + '/?fixed&inspect')
  await page.waitForFunction(() => window.orlandina?.ready)
  await page.evaluate(async () => {
    const g = window.orlandina
    const { spawn } = await import('/src/play/avatar.js')
    const { chamberPilot } = await import('/tools/inlays.mjs')
    const { pilotMail } = await import('/tools/post.mjs')
    window.playSection = async (id, step) => {
      if (id < 0) {
        await g.travel(-1)
        g.follow.reset()
        g.draw(1 / 60)
        return
      }
      if (g.stage?.id !== id) {
        g.settings.quality = id % 2 ? 'low' : 'high'
        g.resize()
        await g.travel(id, true)
      }
      const s = g.stage
      if (s.id !== id) throw Error('Travel failed: ' + document.body.innerText)
      const l = s.level
      const draw = () => g.draw(1 / 30)
      if (step === 'walk') {
        spawn(s.p, l.door.from)
        window.pilot = chamberPilot(s, true)
        g.follow.reset()
      } else if (step === 'flight') {
        spawn(s.p, l.lanes[2].from)
        window.pilot = pilotMail(s, l.lanes[2], true)
        g.follow.reset()
      } else if (step === 'cancel') {
        spawn(s.p, l.door.f)
        s.step(1 / 120, { use: true })
        draw()
        if (!s.room || !g.view.hall) throw Error('No room')
        g.pause()
        g.action('reset')
        draw()
        if (s.room || g.view.hall || g.view.cat.root.parent !== g.view.scene)
          throw Error('Room did not close')
        return
      }
      let ok = false
      for (let t = 0; t < 3400; t++) {
        s.step(1 / 120, window.pilot())
        if (t % 56 === 0) draw()
        if (step === 'walk') ok = s.room?.star
        if (step === 'gate') ok = !s.room && s.p.floor === l.door.to
        if (step === 'flight') ok = s.flight?.u > 0.423
        if (step === 'land') ok = !s.flight && s.p.floor === l.lanes[2].to
        if (ok) break
      }
      if (!ok) throw Error('Unreachable ' + id + ' ' + step)
      g.follow.reset()
      for (let i = 0; i < 3; i++) draw()
      if (!s.room && g.view.hall) throw Error('Left scene attached')
      if (g.view.cat.root.parent !== g.view.scene) throw Error('Lost cat')
      return s.w.opened
    }
  })
  for (let id = 0; id < 4; id++) {
    for (const action of ['cancel', 'walk', 'gate', 'flight', 'land']) {
      const tokens = await page.evaluate(([i, k]) => window.playSection(i, k), [id, action])
      if (action === 'gate') assert.ok(tokens.includes('inlay-star') && tokens.includes('inlay'))
      if (action === 'land') assert.ok(tokens.includes('mail-2'))
      if (action !== 'cancel') await snap(id + '-' + action)
      assert.deepEqual(errors, [])
    }
    console.log(id, 'room, star, return, air mail OK')
  }
  await page.evaluate(() => window.playSection(-1))
  await snap('attic')
  await page.evaluate(() => window.orlandina.action('stamps'))
  await snap('stamps')
  assert.equal(await page.locator('.stamp.earned').count(), 4)
  assert.deepEqual(errors, [])
  console.log('Gallery and stamp book OK')
  // Try the illustrated map itself, then its small-screen button list.
  await page.evaluate(() => {
    const g = window.orlandina
    g.resume()
    g.pause()
    g.action('atlas-0')
  })
  const select = async (cmd) => {
    await page.locator('[data-action="' + cmd + '"]').click()
    await page.waitForFunction(() => !window.orlandina.busy)
  }
  await select('ways-0')
  await snap('chart')
  await page.locator('label[for="explore-bell"]').click()
  await page.waitForFunction(() => !window.orlandina.busy && window.orlandina.stage.id === 0)
  assert.equal(await page.evaluate(() => window.orlandina.hud.tracker.search.spot.item.index), 200)
  await snap('track')
  await page.keyboard.press('r')
  assert.ok(
    await page.evaluate(() => {
      const g = window.orlandina
      g.step(1 / 60)
      g.draw(1 / 60)
      if (g.hud.tracker.search.spot) return false
      g.pause()
      return true
    }),
  )
  await page.setViewportSize({ width: 390, height: 844 })
  await select('atlas-0')
  // Focusing the final unlocked flag should scroll the stops, while the
  // close control and the other route choices remain available.
  const finalStop = page.locator('.stops .chapter:not(:disabled)').last()
  await finalStop.focus()
  await page.waitForFunction(() => document.querySelector('.atlas .stops')?.scrollTop > 0)
  assert.ok(
    await finalStop.evaluate((btn) => {
      const panel = btn.closest('.atlas')
      const box = panel.getBoundingClientRect()
      return [
        btn,
        panel.querySelector('.close-btn'),
        panel.querySelector('h2'),
        panel.querySelector('.find-secret'),
      ].every((el) => {
        const rect = el.getBoundingClientRect()
        return rect.top >= box.top && rect.bottom <= box.bottom
      })
    }),
  )
  await snap('canal-end')
  await select('ways-0')
  await snap('small-chart')
  await select('seek-0-mail2')
  assert.equal(await page.evaluate(() => window.orlandina.hud.tracker.search.trail.key), 'mail2')
  assert.deepEqual(errors, [])
  console.log('Map pins, track, cancel and compact map OK')
} finally {
  await browser.close()
  await quit()
}
