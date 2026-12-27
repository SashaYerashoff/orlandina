// Browser integration of the Gamepad API using a synthetic standard controller.
import assert from 'node:assert/strict'
import { testBrowser, url, server } from './browser.mjs'
import { mkdirSync } from 'node:fs'

const quit = await server()
const bin = await testBrowser()
const errors = []
const page = await bin.newPage({ viewport: { width: 1080, height: 634 } })
page.setDefaultTimeout(17500)
page.on('pageerror', (err) => errors.push(String(err)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 177))
})
const output = '.work/game'
const name = process.env.BENCH ?? 'controls'
mkdirSync(output, { recursive: true })
const snap = async (key) => {
  await page.evaluate(() => window.orlandina.draw(1 / 60))
  await page.screenshot({ path: output + '/' + name + '-' + key + '.png', animations: 'disabled' })
  console.log(name, key)
}
const commands = [
  'A',
  'B',
  'X',
  'Y',
  'LB',
  'RB',
  'LT',
  'RT',
  'View',
  'Menu',
  'LS',
  'RS',
  'up',
  'down',
  'left',
  'right',
]
const pad = (names = '', frames = 1, axes = [0, 0, 0, 0], draw = false) =>
  page.evaluate(
    async ({ btns, frames, axes, draw }) => {
      const g = window.orlandina,
        u = window.controller
      u.axes = axes
      for (let i = 0; i < 16; i++) {
        const v = btns.includes(i)
        u.buttons[i] = { value: v ? 1 : 0, pressed: v, touched: v }
      }
      const dt = 1 / 60
      for (let j = 0; j < frames; j++) {
        g.step(dt)
        if (draw && !g.busy) g.draw(dt)
        if (g.busy) break
      }
      while (g.busy) await new Promise((r) => requestAnimationFrame(r))
      const { phase, stage, input, menu, follow } = g
      const p = stage?.p
      return {
        phase,
        page: menu.open ? menu.page : null,
        selected: menu.buttons[menu.selected]?.dataset.action,
        device: input.device,
        yaw: follow.yaw,
        zoom: follow.zoom,
        id: stage?.id,
        x: p?.x,
        z: p?.z,
        y: p?.y,
        vy: p?.vy,
        jump: p?.remaining,
        attack: p?.spin,
        paw: p?.paw,
        dash: p?.burst,
        on: p?.floor?.index,
        t: p?.t,
        prompt: stage?.prompt?.label,
        quantity: g.profile.total,
        volume: g.settings.volume,
      }
    },
    { btns: names.split(' ').map((s) => commands.indexOf(s)), frames, axes, draw },
  )
const tap = async (key) => {
  await pad(key)
  const r = await pad()
  if (process.env.TRACE) console.log(key, r.page, r.selected)
  return r
}
const key = async (code) => {
  await page.keyboard.press(code)
  return pad()
}
const check = async (k) => assert.equal((await pad()).selected, k)
const disconnected = async () =>
  page.evaluate(() => {
    window.controller.connected = false
  })
const place = async (x, z) =>
  page.evaluate(
    ([x, z]) => {
      const p = window.orlandina.stage.p
      p.x = x
      p.z = z
      p.vx = p.vz = 0
    },
    [x, z],
  )

try {
  await page.addInitScript(() => {
    window.controller = {
      id: 'standard-test-pad',
      index: 0,
      connected: true,
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0, touched: false })),
    }
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [window.controller] })
  })
  await page.goto(url + '/?fixed&inspect')
  await page.waitForFunction(() => window.orlandina?.ready)
  await check('home')
  await tap('down')
  await check('express')
  await tap('A')
  await check('startRace-0')
  await tap('right')
  await check('startRace-1')
  await tap('down')
  await check('startRace-3')
  await tap('B')
  await check('express')
  await tap('down')
  await check('free')
  await tap('down')
  await check('book')
  await tap('down')
  await check('settings')
  await tap('A')
  await check('tune-volume')
  await tap('left')
  assert.equal((await pad()).volume, 0.6)
  await tap('right')
  assert.equal((await pad()).volume, 0.7)
  await page.setViewportSize({ width: 820, height: 375 })
  await page.waitForTimeout(153)
  for (const setting of ['music', 'quality', 'motion', 'invert']) {
    await tap('down')
    await check('tune-' + setting)
  }
  await tap('down')
  await check('saves')
  await tap('A')
  await check('export')
  await tap('B')
  await check('saves')
  await tap('down')
  await check('controls')
  await tap('A')
  await check('controls')
  await tap('LB')
  await check('wear-none')
  await tap('LB')
  await check('awards')
  await page.waitForTimeout(241)
  const scroll = async () => page.locator('.panel').evaluate((e) => e.scrollTop)
  await tap('down')
  assert.ok((await scroll()) > 25)
  await snap('awards')
  await pad('', 32, [0, 0, 0, -0.96])
  assert.equal(await scroll(), 0)
  await tap('B')
  await check('controls')
  await tap('down')
  await check('back')
  await tap('up')
  await check('controls')
  await page.setViewportSize({ width: 1080, height: 634 })
  await tap('B')
  await check('settings')
  await tap('up')
  await tap('A')
  await check('details-0')
  await tap('right')
  await check('details-1')
  await tap('RB')
  await check('stamp-0')
  await tap('right')
  await check('stamp-1')
  await tap('A')
  await check('stamp-1')
  assert.match(await page.locator('.letterhead').textContent(), /Канальный трамвайчик/)
  await tap('RB')
  await check('awards')
  await tap('RB')
  await check('wear-none')
  await tap('RB')
  await check('controls')
  await snap('pad')
  const keys = () => page.locator('.keys').textContent()
  assert.match(await keys(), /LS/)
  await disconnected()
  await pad()
  assert.match(await keys(), /WASD/)
  await page.evaluate(() => {
    window.controller.connected = true
  })
  await tap('right')
  assert.match(await keys(), /LS/)
  await tap('B')
  await tap('up')
  await tap('up')
  await check('express')
  await tap('up')
  await check('home')
  const loft = await tap('A')
  assert.equal(loft.id, -1)
  assert.equal(loft.device, 'pad')
  await snap('loft')
  await tap('RB')
  await snap('sense')
  assert.ok(await page.locator('.pointer').isVisible())
  await tap('RB')
  await page.evaluate(() => window.orlandina.draw(1 / 60))
  assert.equal(await page.locator('.pointer').isVisible(), false)
  const moved = await pad('', 12, [0.73, 0, 0, 0])
  assert.ok(moved.x - loft.x > 0.42)
  const a = await tap('A')
  assert.equal(a.jump, 1)
  assert.ok(a.vy > 0)
  const b = await tap('A')
  assert.equal(b.jump, 0)
  assert.ok(b.vy > 0)
  await pad('', 94)
  assert.equal((await tap('X')).paw > 0, true)
  await pad('', 31)
  assert.equal((await tap('Y')).attack > 0, true)
  await pad('', 48)
  assert.ok((await tap('B')).dash > 0)
  await pad('', 38)
  const spin = await pad('', 14, [0, 0, 0.91, 0.257], true)
  assert.ok(spin.yaw > 0.24)
  await tap('RS')
  assert.equal((await pad()).yaw, 0)
  await place(-4.92, -3.04)
  const before = await pad()
  assert.ok(before.prompt)
  await tap('RT')
  await check('travel-0')
  const away = await tap('A')
  assert.equal(away.id, 0)
  await pad('', 10)
  const s = await tap('Menu')
  assert.equal(s.page, 'pause')
  await check('resume')
  for (let j = 0; j < 4; j++) await tap('down')
  await check('photo')
  await tap('A')
  await tap('RB')
  await tap('Y')
  await pad('RT', 17, [0.5, 0, 0.3, 0], true)
  await snap('photo')
  assert.equal((await pad()).t, s.t)
  await tap('B')
  await check('photo')
  await tap('Menu')
  assert.equal((await pad()).page, null)
  await tap('View')
  await check('details-0')
  await tap('A')
  await check('model-0')
  await tap('A')
  assert.equal((await pad()).page, 'model')
  await tap('X')
  await pad('', 12, [0, 0, 0.69, 0], true)
  await tap('RB')
  assert.equal(await page.evaluate(() => window.orlandina.chosen), 1)
  await tap('Y')
  await tap('B')
  await check('model-0')
  await tap('B')
  await tap('B')
  assert.equal((await pad()).page, null)
  await disconnected()
  assert.equal((await pad()).device, 'keys')
  assert.equal((await key('Tab')).page, 'book')
  await key('Escape')
  assert.equal((await key('p')).page, 'photo')
  await key('Escape')
  await page.keyboard.down('w')
  const movedAgain = await pad('', 25)
  await page.keyboard.up('w')
  assert.ok(movedAgain.z < away.z - 0.966)
  assert.ok((await key('Space')).vy > 0)
  assert.deepEqual(errors, [])
  console.log('Gamepad, keyboard and change of input device OK')
} finally {
  if (errors.length) console.error(errors)
  await bin.close()
  await quit()
}
