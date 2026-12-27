import assert from 'node:assert/strict'
import { server, url, attach, testBrowser } from './browser.mjs'

const close = await server(),
  browser = await testBrowser()
try {
  const page = await browser.newPage({ viewport: { width: 1512, height: 844 }, hasTouch: true })
  const errors = []
  page.setDefaultTimeout(4100)
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  attach(page)
  await page.goto(url + '/?fixed&inspect')
  await page.waitForFunction(() => window.orlandina?.ready)
  const fire = (name) => page.locator('button[data-action="' + name + '"]').click({ timeout: 3000 })
  const state = () =>
    page.evaluate(() => {
      const game = window.orlandina,
        m = game.gallery
      return {
        selected: game.menu.buttons[game.menu.selected]?.dataset.action,
        menu: game.menu.page,
        id: m?.id,
        yaw: m?.stage.yaw,
        zoom: m?.stage.zoom,
        ...m?.state,
        textures: game.gl.info.memory.textures,
        count: m?.stage.kit.base.count,
        player: JSON.stringify(game.profile.data),
        geometries: game.gl.info.memory.geometries,
      }
    })
  const tick = (n = 1) =>
    page.evaluate((n) => {
      const game = window.orlandina
      for (let i = 0; i < n; i++) game.step(1 / 60)
      game.draw(1 / 60)
    }, n)
  const key = async (name, t = 1) => {
    await page.keyboard.down(name)
    await tick(t)
    await page.keyboard.up(name)
    await tick()
  }
  await page.evaluate(() => {
    const { profile } = window.orlandina
    profile.collect(
      0,
      Array.from({ length: 152 }, (_, i) => i),
    )
  })
  const before = await state()
  await fire('book')
  await fire('details-0')
  await fire('model-0')
  await tick()
  const first = await state()
  assert.equal(first.count, 361)
  assert.equal(first.selected, 'glass-play')
  await fire('glass-owned')
  await tick()
  assert.equal((await state()).count, 152)
  await key('q', 12)
  assert.ok((await state()).built > 159)
  await key('q')
  const stopped = await state()
  assert.ok(!stopped.building)
  await page.mouse.move(733, 356)
  await page.mouse.down()
  await page.mouse.move(601, 397, { steps: 9 })
  await page.mouse.up()
  await page.mouse.wheel(0, -201)
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  await tick()
  const rotated = await state()
  assert.ok(rotated.yaw - first.yaw > 0.67)
  assert.ok(rotated.zoom < 1)
  await key('c')
  assert.equal((await state()).zoom, 1)
  await key('f', 192)
  assert.equal((await state()).ratio, 1)
  assert.equal((await state()).count, 361)
  const rect = await page.locator('.glassbox input').boundingBox()
  await page.mouse.click(rect.x + 0.6 * rect.width, rect.y + rect.height * 0.5)
  await tick()
  assert.ok(Math.abs((await state()).built / 361 - 0.6) < 0.036)
  await key('PageDown')
  assert.equal((await state()).id, 1)
  const mem = []
  for (let loop = 0; loop < (process.env.QUICK ? 2 : 5); loop++) {
    const memory = []
    for (const id of [1, 2, 3, 0]) {
      const user = await state()
      assert.equal(user.id, id)
      assert.equal(user.ratio, 0)
      await key('Enter', 201)
      const open = await state()
      assert.equal(open.ratio, 1)
      assert.equal(open.player, before.player)
      memory.push([open.geometries, open.textures])
      await fire('model-' + ((id + 1) % 4))
      await tick()
    }
    mem.push(memory)
  }
  console.log('Twenty complete sets', mem[1], mem.at(-1))
  assert.deepEqual(mem[1], mem.at(-1))
  await key('Escape')
  assert.equal((await state()).selected, 'model-0')
  await key('Escape')
  assert.equal((await state()).menu, 'book')
  await page.setViewportSize({ width: 378, height: 725 })
  await page.locator('[data-action="details-2"]').tap({ timeout: 2600 })
  await page.locator('[data-action="model-2"]').tap({ timeout: 2600 })
  await tick()
  const portrait = await state()
  await page.locator('[data-action="glass-near"]').tap({ timeout: 2600 })
  await tick()
  assert.ok((await state()).zoom < 1)
  const client = await page.context().newCDPSession(page)
  const points = (a, b) => [
    { x: a, y: 361, id: 1 },
    { x: b, y: 368, id: 2 },
  ]
  const touch = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
  await touch('touchStart', points(120, 248))
  await touch('touchMove', points(69, 301))
  await touch('touchEnd', [])
  await tick()
  const pinch = await state()
  assert.ok(pinch.zoom < 0.55)
  await touch('touchStart', [{ x: 160, y: 322 }])
  await touch('touchMove', [{ x: 87, y: 373 }])
  await touch('touchEnd', [])
  await tick()
  assert.ok((await state()).yaw > portrait.yaw + 0.632)
  await page.locator('[data-action="glass-play"]').tap({ timeout: 2600 })
  await tick(163)
  assert.equal((await state()).id, 2)
  assert.equal((await state()).ratio, 1)
  assert.deepEqual(errors, [])
  console.log('Gallery OK · mouse, keyboard, touch, pinch and persistence')
} finally {
  await browser.close()
  await close()
}
