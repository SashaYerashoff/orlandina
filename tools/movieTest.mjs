import { server, url, attach, testBrowser } from './browser.mjs'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { SAVE_ID } from '../src/core/catalog.js'

const close = await server(),
  browser = await testBrowser()
const dir = '.work/films'
mkdirSync(dir, { recursive: true })
const page = await browser.newPage({ viewport: { width: 1080, height: 662 } })
attach(page)
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.setDefaultTimeout(18000)
async function snap(key) {
  await page.evaluate(() =>
    document.getAnimations().forEach((a) => {
      if (a.effect?.getTiming().iterations !== Infinity) a.finish()
    }),
  )
  await page.screenshot({ path: dir + '/' + key + '.png', animations: 'disabled' })
}
const ready = () => page.waitForFunction(() => window.orlandina.ready && !window.orlandina.busy)
async function act(key) {
  await page
    .locator('[data-action="' + key + '"]:visible')
    .last()
    .click()
  await ready()
  await step(0)
}
const status = () =>
  page.evaluate(() => {
    const { show: s, phase, menu, profile, stage } = window.orlandina
    return {
      phase,
      page: menu.open ? menu.page : null,
      id: stage?.id,
      state: s?.state,
      count: profile.total,
      review: s?.review,
      fall: s?.fall,
      ready: s?.record?.complete,
      step: s?.index,
      stats: s?.record?.stats,
      paused: s?.frozen,
    }
  })
const data = () => page.evaluate(() => JSON.stringify(window.orlandina.profile.data))
async function step(frames = 1) {
  return page.evaluate((n) => {
    const game = window.orlandina
    for (let i = 0; i < n && !game.busy; i++) game.step(1 / 40)
    if (!game.busy) game.draw(0.016)
  }, frames)
}
async function until(state, limit = 1200) {
  const count = await page.evaluate(
    ([state, limit]) => {
      const g = window.orlandina
      let n = 0
      while (!g.busy && g.show?.state !== state && n < limit) {
        g.step(0.025)
        n++
      }
      if (!g.busy) g.draw(0)
      return n
    },
    [state, limit],
  )
  console.log('reached', state, 'in', count / 40, 's')
  await assertState(state)
}
async function key(k, frames = 1) {
  await page.keyboard.press(k)
  await step(frames)
  await ready()
}
const assertPhase = async (expected) => assert.equal((await status()).phase, expected)
const assertState = async (expected) => assert.equal((await status()).state, expected)
const saved = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), SAVE_ID)
const recording = async () => {
  await page.waitForFunction(() => window.orlandina.show?.record.complete)
  const s = await status()
  assert.equal(s.stats.below, 0)
  console.log('contacts', s.stats.contacts, 'sleep', s.stats.asleep, 'impact', s.stats.first)
}
try {
  await page.goto(url + '/?fixed&movie')
  await ready()
  const first = await data()
  await act('free')
  await act('try-0')
  await assertPhase('smash')
  await assertState('idle')
  await step()
  await snap('free')
  await key('Escape')
  assert.equal((await status()).page, 'film')
  await act('continue')
  await recording()
  for (let j = 0; j < 3; j++) {
    if (j === 0) {
      await page.locator('[data-cue="paw"]').click()
      await step(90)
    } else await key(j === 1 ? 'Space' : 'f', 90)
    assert.equal((await status()).step, j + 1)
    await assertState('idle')
  }
  await key('Enter', 57)
  await assertState('fall')
  await snap('fall')
  await step(541)
  await assertPhase('result')
  await snap('repeat')
  assert.equal(await data(), first)
  await act('review')
  await key('Space')
  assert.equal((await status()).paused, true)
  await page.locator('.playback input').evaluate((node) => {
    node.value = 0.25
    node.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await step(10)
  const position = (await status()).fall
  assert.ok(position > 0.65)
  await page.mouse.move(600, 150)
  await page.mouse.down()
  await page.mouse.move(424, 251, { steps: 10 })
  await page.mouse.up()
  await step(10)
  assert.equal((await status()).fall, position)
  await snap('timeline')
  await page.locator('.playback input').evaluate((node) => {
    node.value = 1
    node.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await step(1)
  assert.ok((await status()).paused)
  await page.locator('[data-cue="hold"]').click()
  await step(2)
  assert.ok(!(await status()).paused)
  assert.ok((await status()).fall < 0.1)
  await page.locator('[data-cue="end"]').click()
  await act('back')
  assert.equal(await data(), first)
  await assertPhase('title')
  console.log('unlimited destruction OK')
  await act('home')
  await page.evaluate(() => {
    const { profile, stage } = window.orlandina
    profile.data.worlds.forEach((world, i) => {
      profile.collect(i, Array.from(world.parts.keys()).slice(0, -1))
      profile.win(i)
    })
    stage.p.x = 1.814
  })
  await key('Escape')
  await act('free')
  await act('try-2')
  await step()
  await key('Escape')
  await act('cancel')
  await assertPhase('play')
  assert.equal(await page.evaluate(() => window.orlandina.stage.p.x), 1.814)
  const full = await data()
  await key('Tab')
  await act('details-2')
  await act('risk-2')
  await act('smash-2')
  await step(44)
  await key('Escape')
  await act('cancel')
  await assertPhase('play')
  assert.equal(await data(), full)
  console.log('cancel preserves collection')
  await key('Tab')
  await act('details-0')
  await act('finalCheck')
  await snap('confirm')
  await act('smash-all')
  await assertState('build')
  await recording()
  assert.ok(await page.evaluate(() => window.orlandina.show.record.steps?.taps.length > 0))
  await step(470)
  await snap('assembly')
  await step(420)
  await snap('cued')
  assert.equal(await data(), full)
  await until('fall')
  await step(137)
  await snap('clatter')
  await until('end')
  await assertPhase('result')
  const caption = await page.locator('.finale h2').innerText()
  assert.equal(caption.replace(/\s+/g, ' '), "Everything is better when it's in pieces.")
  await snap('in-pieces')
  const last = await data()
  assert.notEqual(full, last)
  const state = await saved()
  assert.equal(state.stats.smashed, 4)
  assert.equal(state.worlds[0].parts[41], 1)
  assert.ok(state.worlds.every((w) => w.boss && w.finished))
  assert.ok(state.ending)
  await act('review')
  for (const [j, label] of ['tram', 'bastet', 'bridge', 'train', 'deer', ''].entries()) {
    if (j % 2) await key('PageDown')
    else {
      await page.locator('[data-cue="next"]').click()
      await step()
    }
    const aim = await page.evaluate(() => {
      const { chase, fall, record } = window.orlandina.show
      return [chase?.name ?? '', chase ? chase.start < fall && fall < chase.end : true, record.frames.length]
    })
    assert.equal(aim[0], label)
    assert.ok(aim[1] && aim[2] > 22)
    assert.equal((await status()).paused, true)
    if (j === 0) await snap('chase')
    assert.equal(await data(), last)
  }
  await key('Space', 197)
  await key('r')
  await key('Space', 194)
  await key('Escape')
  await act('skip')
  await assertPhase('result')
  assert.equal(await data(), last)
  assert.deepEqual(await saved(), state)
  await act('replayCheck')
  await act('back')
  assert.equal(await data(), last)
  await act('home')
  await assertPhase('play')
  await snap('home')
  console.log('finale and replay persist, pieces on shelf', (await status()).count)
  await page.reload()
  await ready()
  assert.equal(await data(), last)
  await act('home')
  await step()
  assert.equal((await status()).id, -1)
  assert.equal(errors.length, 0, errors.join('\n'))
  console.log('Reload OK')
} catch (err) {
  console.log(await status().catch(() => ({})))
  await snap('error').catch(() => {})
  throw err
} finally {
  await browser.close()
  await close()
}
