// Simultaneous events, as on a phone held in both hands.
import assert from 'node:assert/strict'
import { testBrowser, url, server } from './browser.mjs'
import { mkdirSync } from 'node:fs'

const quit = await server()
const bin = await testBrowser()
const errors = []
const page = await bin.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })
const client = await page.context().newCDPSession(page)
page.setDefaultTimeout(15500)
page.on('pageerror', (err) => errors.push(String(err)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 177))
})
const output = '.work/game'
const name = process.env.BENCH ?? 'playtouch'
mkdirSync(output, { recursive: true })
const snap = async (key) => {
  await page.evaluate(() => window.orlandina.draw(1 / 60))
  await page.screenshot({ path: output + '/' + name + '-' + key + '.png', animations: 'disabled' })
  console.log(name, key)
}
const tick = async (frames = 1) =>
  page.evaluate(async (frames) => {
    const g = window.orlandina
    for (let i = 0; i < frames && !g.busy; i++) g.step(1 / 60)
    while (g.busy) await new Promise((r) => requestAnimationFrame(r))
    g.draw(1 / 60)
    const { stage, input, menu, follow } = g,
      p = stage?.p
    return {
      device: input.device,
      yaw: follow.yaw,
      page: menu.open ? menu.page : null,
      id: stage?.id,
      x: p?.x,
      z: p?.z,
      vx: p?.vx,
      jump: p?.remaining,
      attack: p?.spin,
      paw: p?.paw,
      dash: p?.burst,
      walk: input.touchWalking,
      stick: input.stick,
      held: [...input.down],
      prompt: stage?.prompt?.label,
      boss: stage?.boss?.fighting,
    }
  }, frames)
const btn = (id) => '[data-press="' + id + '"]'
const center = async (selector, id = 1) => {
  const { x, y, width, height } = await page.locator(selector).boundingBox()
  return { id, x: x + width * 0.5, y: y + height * 0.5 }
}
const touch = (type, ...touchPoints) =>
  client.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints })
const tap = async (selector) => {
  await page.locator(selector).tap({ timeout: 2200 })
  return tick()
}
const evaluateLayout = async (w, h, label) => {
  await page.setViewportSize({ width: w, height: h })
  await page.waitForTimeout(82)
  await tick()
  const overlaps = await page.evaluate(() => {
    const nodes = Array.from(
      document.querySelectorAll(
        '.vitals,.top-tools,#boss,.notice,.gain,.tip,.prompt,.comfort,.talk,.stick,[data-press]',
      ),
    )
      .map((n) => ({ name: n.dataset.press || n.className || n.id, ...n.getBoundingClientRect().toJSON() }))
      .filter((n) => n.width)
    const problems = []
    for (let j = 0; j < nodes.length; j++) {
      const a = nodes[j]
      if (a.left < 0 || a.right > innerWidth || a.top < 0 || a.bottom > innerHeight)
        problems.push([a.name, 'off screen'])
      for (const b of nodes.slice(j + 1)) {
        const x = Math.min(a.right, b.right) - Math.max(a.left, b.left),
          y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
        if (x > 1 && y > 1) problems.push([a.name, b.name, Math.round(x), Math.round(y)])
      }
    }
    return problems
  })
  if (overlaps.length) console.log(label, w, h, overlaps)
  if (w === 844 || w === 390) await snap(label + w)
  return overlaps
}
try {
  await page.goto(url + '/?fixed&inspect')
  await page.waitForFunction(() => window.orlandina?.ready)
  const start = await tap('[data-action="home"]')
  assert.equal(start.device, 'touch')
  assert.equal(start.id, -1)
  await snap('loft')
  await tap('[data-quick="sense"]')
  assert.equal(await page.locator('.pointer').isVisible(), true)
  await tap('[data-quick="sense"]')
  assert.equal(await page.locator('.pointer').isVisible(), false)
  const walk = await tap(btn('walk'))
  assert.equal(walk.walk, true)
  const stick = await center('.stick')
  await touch('Start', stick)
  const forward = { ...stick, x: stick.x + 48 }
  await touch('Move', forward)
  const sneak = await tick(34)
  assert.ok(sneak.x > start.x + 0.88 && Math.abs(sneak.vx - 2.16) < 0.012, JSON.stringify(sneak))
  const jump = await center(btn('jump'), 2)
  await touch('Start', forward, jump)
  const jump1 = await tick(6)
  assert.ok(jump1.stick.x > 0.94)
  assert.equal(jump1.jump, 1)
  await touch('End')
  await tick()
  const jump2 = await tap(btn('jump'))
  assert.equal(jump2.jump, 0)
  assert.equal(jump2.stick.x, 0)
  assert.deepEqual(jump2.held, [])
  await tick(111)
  assert.equal((await tap(btn('walk'))).walk, false)
  assert.ok((await tap(btn('paw'))).paw > 0)
  await tick(43)
  assert.ok((await tap(btn('spin'))).attack > 0)
  await tick(46)
  assert.ok((await tap(btn('dash'))).dash > 0)
  await tick(51)
  await touch('Start', { x: 420, y: 129, id: 1 })
  await touch('Move', { x: 555, y: 151, id: 1 })
  await touch('End')
  assert.ok(Math.abs((await tick()).yaw) > 0.44)
  for (let j = 0; j < 2; j++) await page.touchscreen.tap(420, 122)
  assert.equal((await tick()).yaw, 0)
  await tap(btn('walk'))
  await touch('Start', forward)
  await tick(4)
  const pause = await center('[data-quick="pause"]', 2)
  await touch('Start', forward, pause)
  await touch('End')
  const paused = await tick()
  assert.equal(paused.page, 'pause')
  assert.equal(paused.walk, false)
  assert.equal(paused.stick.x, 0)
  await snap('pause')
  await tap('[data-action="resume"]')
  await page.evaluate(() => Object.assign(window.orlandina.stage.p, { x: -4.92, z: -3.04, vx: 0, vz: 0 }))
  await tick()
  await snap('portal')
  assert.equal((await tap(btn('use'))).page, 'portal')
  assert.equal((await tap('[data-action="travel-0"]')).id, 0)
  await tick(15)
  await snap('riga')
  await page.evaluate(async () => {
    const g = window.orlandina
    await g.travel(1)
    g.hud.push('Сквозь пески', 'Новое достижение', 'trophy')
    g.hud.say('Выйди из тени, чтобы разбудить хранителя. Тихий шаг поможет пройти мимо.')
  })
  const issues = []
  const sizes = [
    [844, 390],
    [390, 844],
    [375, 667],
    [320, 568],
    [667, 375],
    [568, 320],
    [734, 412],
    [932, 430],
    [1030, 720],
    [1112, 834],
    [1280, 720],
  ]
  for (const [w, h] of sizes) issues.push(...(await evaluateLayout(w, h, 'egypt')))
  await page.evaluate(() => {
    const g = window.orlandina,
      { p, level } = g.stage,
      f = level.last
    Object.assign(p, { x: f.x, z: f.z + 3.1, y: f.y, floor: f, vx: 0, vz: 0 })
    g.hud.nt = 0
    g.follow.reset()
    for (let j = 0; j < 8; j++) g.step(1 / 60)
  })
  assert.equal((await tick()).boss, true)
  for (const [w, h] of sizes) issues.push(...(await evaluateLayout(w, h, 'boss')))
  await page.setViewportSize({ width: 390, height: 844 })
  await tick()
  await tap('[data-quick="book"]')
  await tap('[data-action="controls"]')
  await snap('info')
  assert.match(await page.locator('.keys').textContent(), /Два касания/)
  assert.deepEqual(errors, [])
  assert.deepEqual(issues, [])
  console.log('Touch controls OK · two fingers, camera, menu and screen rotation')
} finally {
  await bin.close()
  await quit()
}
