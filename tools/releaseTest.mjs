import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
import { testBrowser } from './browser.mjs'

const project = fileURLToPath(new URL('../', import.meta.url))
const output = project + '.work/release'
mkdirSync(output, { recursive: true })
const portable = pathToFileURL(project + 'release/Orlandina.html').href
const host = 'http://127.0.0.1:5489/'
const bin = await testBrowser()
let server
const verbose = Boolean(process.env.TRACE)
async function trial(entry, name, full) {
  const file = entry.startsWith('file:')
  const ctx = await bin.newContext({ viewport: { width: 1080, height: 630 }, offline: file })
  const page = await ctx.newPage()
  await page.addInitScript(() => {
    window.audition = []
    const create = AudioContext.prototype.createBufferSource
    AudioContext.prototype.createBufferSource = function (...args) {
      const instance = create.apply(this, args)
      const start = instance.start
      instance.start = function (...args) {
        window.audition.push(instance.buffer?.duration)
        return start.apply(this, args)
      }
      return instance
    }
  })
  const errors = []
  const workers = []
  const loaded = []
  const samples = []
  page.on('request', (req) => {
    const u = req.url()
    if (!u.startsWith('data:') && !u.startsWith('blob:') && !u.startsWith(entry))
      errors.push('external or missing ' + u.slice(0, 142))
    loaded.push(u.slice(0, 34))
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url().slice(0, 121))
  })
  page.on('worker', (worker) => workers.push(worker.url().slice(0, 76)))
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 331)))
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && !/deprecated parameters|ReadPixels/.test(m.text()))
      errors.push(m.text().slice(0, 253))
  })
  const snap = async (key) => {
    await page.screenshot({ path: output + '/' + name + '-' + key + '.png', animations: 'disabled' })
    if (verbose) console.log(name, key)
  }
  const click = async (cmd) => {
    await page
      .locator('[data-action="' + cmd + '"]:visible')
      .last()
      .click()
    await page.waitForSelector('.curtain', { state: 'hidden' })
  }
  const key = async (k) => page.keyboard.press(k)
  page.setDefaultTimeout(15500)
  try {
    await page.goto(entry, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.cover .actions')
    assert.equal(await page.evaluate(() => typeof window.orlandina), 'undefined')
    await snap('cover')
    await click('book')
    await click('stamps')
    assert.equal(await page.locator('.stamp-book .stamp').count(), 12)
    await click('stamp-10')
    assert.match(await page.locator('.letterhead').textContent(), /Северное сияние/)
    await snap('stamps')
    await key('Escape')
    await click('express')
    await click('startRace-0')
    await page.waitForSelector('.watch')
    const clock = page.locator('.watch b')
    await page.waitForFunction(() => document.querySelector('.watch b')?.textContent === '0:00,00')
    await page.keyboard.down('w')
    await page.waitForFunction(() => document.querySelector('.watch b')?.textContent !== '0:00,00')
    await page.keyboard.up('w')
    await key('Escape')
    await page.waitForSelector('[data-action="resume"]')
    const paused = await clock.textContent()
    await page.waitForTimeout(157)
    assert.equal(await clock.textContent(), paused)
    await click('home')
    await page.waitForSelector('.display')
    assert.equal(await page.locator('.watch').isVisible(), false)
    await key('Escape')
    await click('library')
    assert.equal(await page.locator('.volume').count(), 8)
    await click(await page.locator('.volume').first().getAttribute('data-action'))
    await page.waitForSelector('.reading .watch')
    await key('Space')
    await page.waitForFunction(
      () => document.querySelector('.reading .watch small')?.textContent !== '0:00,00',
    )
    await snap('library')
    await key('Escape')
    await click('home')
    await page.waitForSelector('.display')
    assert.equal(await page.locator('.watch').isVisible(), false)
    await page.keyboard.down('w')
    await page.waitForTimeout(434)
    await page.keyboard.up('w')
    await snap('home')
    for (const id of full ? [0, 1, 2, 3] : [1]) {
      await key('Tab')
      await click('details-' + id)
      await click('travel-' + id)
      await page.waitForSelector('.display')
      await key('Space')
      await page.waitForTimeout(211)
      await snap('season' + id)
      await key('Escape')
      await click('home')
      await page.waitForSelector('.display')
    }
    await key('Escape')
    await click('free')
    await click('try-' + (full ? 'all' : '0'))
    await page.waitForSelector('.cue button')
    await key('Escape')
    await click('skip')
    await page.waitForSelector('.playback button[data-cue="speed"]')
    await snap('fall')
    await page.waitForSelector('[data-action="review"]', { timeout: 24500 })
    await snap('end')
    samples.push(...(await page.evaluate(() => window.audition)))
    await click('review')
    await page.waitForSelector('.playback input')
    await key('Space')
    await page.waitForTimeout(217)
    await snap('replay')
    await page.locator('[data-cue="end"]').click()
    await click('back')
    await page.waitForSelector('.display')
    await key('Escape')
    await click('settings')
    await click('tune-motion')
    await click('back')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await click('settings')
    const pressed = await page.locator('[data-action="tune-motion"]').innerText()
    assert.ok(pressed.includes('Нет'))
    assert.ok(workers.length >= 1)
    if (file) assert.ok(workers.some((w) => w.startsWith('blob:')))
    assert.ok(
      samples.some((duration) => duration > 21),
      'music started',
    )
    assert.ok(
      samples.some((duration) => Math.abs(duration - 7.06) < 0.15),
      'clatter played',
    )
    assert.deepEqual(errors, [])
    console.log(name, 'OK', loaded.length, 'requests', workers[0].split(':')[0])
  } catch (e) {
    await snap('error').catch(() => {})
    console.log('errors', errors.slice(0, 6), 'workers', workers.length)
    throw e
  } finally {
    await ctx.close()
  }
}
try {
  if (!process.argv.includes('--served')) await trial(portable, 'offline', true)
  if (!process.argv.includes('--file')) {
    server = spawn(project + 'run.sh', ['--no-open'], {
      cwd: project,
      env: { ...process.env, ORLANDINA_PORT: '5489' },
      stdio: ['ignore', 'pipe', 'inherit'],
    })
    await once(server.stdout, 'data')
    await trial(host, 'local', false)
  }
} finally {
  server?.kill()
  await bin.close()
}
